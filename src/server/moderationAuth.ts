import crypto from 'node:crypto';

interface ClaimedPasscodeRecord {
  salt: string;
  hashHex: string;
}

interface TokenPayload {
  role: 'admin_moderator';
  iat: number;
  exp: number;
}

const TOKEN_TTL_MS = 1000 * 60 * 60 * 8; // 8 hours

// Ephemeral HMAC key generated once per server process if MODERATION_TOKEN_SECRET is unset
const EPHEMERAL_SECRET = crypto.randomBytes(32).toString('hex');

// In-memory claimed admin passcode hash used only when ADMIN_MODERATION_PASSCODE env var is unset
let claimedRecord: ClaimedPasscodeRecord | null = null;

function getTokenSecret(): string {
  const envSecret = process.env.MODERATION_TOKEN_SECRET?.trim();
  if (envSecret) return envSecret;
  return EPHEMERAL_SECRET;
}

function getEnvPasscode(): string {
  return process.env.ADMIN_MODERATION_PASSCODE?.trim() || '';
}

function sha256Digest(value: string): Buffer {
  return crypto.createHash('sha256').update(value, 'utf8').digest();
}

function constantTimeMatch(a: string, b: string): boolean {
  const digestA = sha256Digest(a);
  const digestB = sha256Digest(b);
  return crypto.timingSafeEqual(digestA, digestB);
}

function signToken(payload: TokenPayload): string {
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(encodedPayload)
    .digest('base64url');
  return `${encodedPayload}.${sig}`;
}

export function issueAdminToken(): string {
  const now = Date.now();
  return signToken({
    role: 'admin_moderator',
    iat: now,
    exp: now + TOKEN_TTL_MS,
  });
}

export function verifyAdminToken(token: string | undefined | null): boolean {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 2) return false;
  const [encodedPayload, sig] = parts;
  if (!encodedPayload || !sig) return false;

  const expectedSig = crypto
    .createHmac('sha256', getTokenSecret())
    .update(encodedPayload)
    .digest('base64url');

  const sigBuf = Buffer.from(sig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');
  if (sigBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(sigBuf, expectedBuf)) {
    return false;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as TokenPayload;
    return parsed.role === 'admin_moderator' && typeof parsed.exp === 'number' && parsed.exp > Date.now();
  } catch {
    return false;
  }
}

export function extractBearerToken(authorizationHeader: string | undefined): string | null {
  if (!authorizationHeader || typeof authorizationHeader !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(authorizationHeader.trim());
  return match ? match[1].trim() : null;
}

export function getModerationStatus(authHeader?: string) {
  const envPasscode = getEnvPasscode();
  const source: 'env' | 'claimed' | 'none' = envPasscode
    ? 'env'
    : claimedRecord
      ? 'claimed'
      : 'none';
  const token = extractBearerToken(authHeader);
  return {
    configured: source !== 'none',
    source,
    authenticated: verifyAdminToken(token),
  };
}

export function claimInitialPasscode(passcode: string): { ok: true; token: string } | { ok: false; status: number; error: string } {
  if (getEnvPasscode()) {
    return {
      ok: false,
      status: 409,
      error: 'A senha de administrador já está configurada nas variáveis de ambiente.',
    };
  }
  if (claimedRecord) {
    return {
      ok: false,
      status: 409,
      error: 'A senha de administrador já foi definida anteriormente.',
    };
  }
  const trimmed = passcode.trim();
  if (trimmed.length < 6) {
    return {
      ok: false,
      status: 400,
      error: 'A senha de administrador deve ter pelo menos 6 caracteres.',
    };
  }

  const salt = crypto.randomBytes(16).toString('hex');
  const hashHex = crypto.scryptSync(trimmed, salt, 64).toString('hex');
  claimedRecord = { salt, hashHex };
  return { ok: true, token: issueAdminToken() };
}

export function verifyModerationPasscode(
  passcode: string,
): { ok: true; token: string } | { ok: false; status: number; error: string } {
  const trimmed = passcode.trim();
  if (!trimmed) {
    return { ok: false, status: 400, error: 'Introduz o código de administrador.' };
  }

  const envPasscode = getEnvPasscode();
  if (envPasscode) {
    if (!constantTimeMatch(trimmed, envPasscode)) {
      return { ok: false, status: 401, error: 'Código de administrador incorreto.' };
    }
    return { ok: true, token: issueAdminToken() };
  }

  if (!claimedRecord) {
    return {
      ok: false,
      status: 409,
      error: 'Nenhuma senha de administrador foi definida ainda. Configura a senha inicial primeiro.',
    };
  }

  const derivedHex = crypto.scryptSync(trimmed, claimedRecord.salt, 64).toString('hex');
  const a = Buffer.from(derivedHex, 'hex');
  const b = Buffer.from(claimedRecord.hashHex, 'hex');
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, status: 401, error: 'Código de administrador incorreto.' };
  }

  return { ok: true, token: issueAdminToken() };
}
