import type { IncomingMessage, ServerResponse } from 'node:http';
import {
  claimInitialPasscode,
  extractBearerToken,
  getModerationStatus,
  verifyAdminToken,
  verifyModerationPasscode,
} from '../src/server/moderationAuth.ts';

function sendJson(res: ServerResponse, statusCode: number, body: unknown) {
  res.statusCode = statusCode;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

async function readJsonBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const maybeExpressReq = req as IncomingMessage & { body?: unknown };
  if (maybeExpressReq.body && typeof maybeExpressReq.body === 'object') {
    return maybeExpressReq.body as Record<string, unknown>;
  }

  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 16 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw) as Record<string, unknown>);
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url || '/api/moderation', 'http://localhost');
  const action =
    url.searchParams.get('action') ||
    url.pathname.split('/').filter(Boolean).pop() ||
    'status';

  const authHeader = req.headers.authorization;

  if (req.method === 'GET' && action === 'status') {
    sendJson(res, 200, getModerationStatus(authHeader));
    return;
  }

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Método não permitido.' });
    return;
  }

  if (action === 'authorize') {
    const token = extractBearerToken(authHeader);
    if (!verifyAdminToken(token)) {
      sendJson(res, 401, { authorized: false, error: 'Sessão de administrador inválida ou expirada.' });
      return;
    }
    sendJson(res, 200, { authorized: true });
    return;
  }

  let body: Record<string, unknown>;
  try {
    body = await readJsonBody(req);
  } catch {
    sendJson(res, 400, { error: 'Corpo do pedido inválido.' });
    return;
  }

  const passcode = typeof body.passcode === 'string' ? body.passcode : '';

  if (action === 'claim') {
    const result = claimInitialPasscode(passcode);
    if (!result.ok) {
      sendJson(res, result.status, { error: result.error });
      return;
    }
    sendJson(res, 201, { token: result.token });
    return;
  }

  if (action === 'verify') {
    const result = verifyModerationPasscode(passcode);
    if (!result.ok) {
      sendJson(res, result.status, { error: result.error });
      return;
    }
    sendJson(res, 200, { token: result.token });
    return;
  }

  sendJson(res, 404, { error: 'Rota de moderação não encontrada.' });
}
