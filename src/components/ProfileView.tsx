import React, { useEffect, useState } from 'react';
import {
  BadgeCheck,
  Building2,
  Check,
  Clock,
  Copy,
  Eye,
  FileText,
  GraduationCap,
  Image as ImageIcon,
  KeyRound,
  Lock,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Unlock,
  X,
  XCircle,
} from 'lucide-react';
import { getInitials } from '../data/campusData';
import { supabase } from '../lib/supabase';
import { uploadStudentAvatar } from '../services/avatarUpload';
import {
  StudentUser,
  ThemeMode,
  UserWallpaperPreference,
  VerificationRequest,
} from '../types';
import { FullscreenButton } from './FullscreenButton';
import { PWAInstallButton } from './InstallAppWidgetButton';
import { WallpaperControls } from './WallpaperSelector';

const CENTRAL_MODERATOR_STUDENT_NUMBER = '287175';
const MODERATION_SESSION_KEY = 'uma_connect_moderation_unlocked';

interface ModerationStatusResponse {
  configured: boolean;
  source: 'env' | 'claimed' | 'none';
  authenticated: boolean;
}

interface ProfileViewProps {
  currentUser: StudentUser;
  themeMode: ThemeMode;
  onChangeThemeMode: (mode: ThemeMode) => void;
  wallpaperPreference: UserWallpaperPreference;
  onUpdateWallpaper: (next: UserWallpaperPreference) => void;
  verificationRequests: VerificationRequest[];
  adminToken: string | null;
  onSetAdminToken: (token: string | null) => void;
  onApproveRequest: (requestId: string) => Promise<{ ok: boolean; error?: string }>;
  onRejectRequest: (requestId: string) => Promise<{ ok: boolean; error?: string }>;
  onLogout: () => void;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  currentUser,
  themeMode,
  onChangeThemeMode,
  wallpaperPreference,
  onUpdateWallpaper,
  verificationRequests,
  adminToken,
  onSetAdminToken,
  onApproveRequest,
  onRejectRequest,
  onLogout,
}) => {
  const isCentralModerator =
    currentUser.studentNumber === CENTRAL_MODERATOR_STUDENT_NUMBER;

  const [activeTab, setActiveTab] = useState<'card' | 'moderation'>('card');
  const [inviteCopied, setInviteCopied] = useState(false);

  // Avatar upload state
  const initialAvatar =
    (currentUser as any).avatarUrl || (currentUser as any).avatar_url || '';
  const [avatarUrl, setAvatarUrl] = useState<string>(initialAvatar);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [avatarError, setAvatarError] = useState<string | null>(null);

  // Admin moderation authentication state
  const [modStatus, setModStatus] = useState<ModerationStatusResponse | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);
  const [passcodeInput, setPasscodeInput] = useState('');
  const [confirmPasscodeInput, setConfirmPasscodeInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [isVerifyingPasscode, setIsVerifyingPasscode] = useState(false);
  const [actionError, setActionError] = useState('');
  const [previewDoc, setPreviewDoc] = useState<{ name: string; url: string } | null>(null);

  const visibleRequests = isCentralModerator ? verificationRequests : [];
  const pendingCount = visibleRequests.filter((r) => r.status === 'Pendente').length;
  const fullName = `${currentUser.firstName} ${currentUser.lastName}`;
  const isVerified = currentUser.verificationStatus === 'Verificado UMA';
  const isRejected = currentUser.verificationStatus === 'Rejeitado';

  useEffect(() => {
    if (!isCentralModerator && activeTab === 'moderation') {
      setActiveTab('card');
    }
  }, [isCentralModerator, activeTab]);

  useEffect(() => {
    const nextAvatar =
      (currentUser as any).avatarUrl || (currentUser as any).avatar_url || '';
    setAvatarUrl(nextAvatar);
  }, [currentUser]);

  const handleAvatarUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const userId =
      (currentUser as any).authUserId ||
      (currentUser as any).auth_user_id ||
      (currentUser as any).id;

    if (!userId) {
      setAvatarError('Não foi possível identificar a conta do estudante.');
      return;
    }

    setAvatarError(null);
    setUploadingAvatar(true);

    try {
      const uploadedUrl = await uploadStudentAvatar(
        file,
        userId,
        currentUser.studentNumber,
      );
      setAvatarUrl(uploadedUrl);
    } catch (err: any) {
      setAvatarError(err?.message || 'Erro ao carregar a foto de perfil.');
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const syncModerationStatus = () => {
    if (!isCentralModerator) return;
    setStatusLoading(true);
    try {
      const unlockedInSession =
        typeof window !== 'undefined' &&
        window.sessionStorage.getItem(MODERATION_SESSION_KEY) === 'true';
      const isAuth = Boolean(adminToken) || unlockedInSession;

      if (unlockedInSession && !adminToken) {
        onSetAdminToken('supabase-rpc-session');
      }

      setModStatus({
        configured: true,
        source: 'env',
        authenticated: isAuth,
      });
    } finally {
      setStatusLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'moderation' && isCentralModerator) {
      syncModerationStatus();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab, isCentralModerator]);

  const handleCopyInviteCode = () => {
    if (!currentUser.personalInviteCode) return;
    navigator.clipboard?.writeText(currentUser.personalInviteCode).catch(() => {});
    setInviteCopied(true);
    window.setTimeout(() => setInviteCopied(false), 2000);
  };

  const handleClaimAdminPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCentralModerator) {
      setAuthError('Acesso reservado à conta central do moderador.');
      return;
    }
    if (passcodeInput.trim().length < 6) {
      setAuthError('A senha de administrador deve ter pelo menos 6 caracteres.');
      return;
    }
    if (passcodeInput.trim() !== confirmPasscodeInput.trim()) {
      setAuthError('As senhas introduzidas não coincidem.');
      return;
    }

    setIsVerifyingPasscode(true);
    setAuthError('');
    try {
      const { data, error } = await supabase.rpc('verify_moderation_code', {
        input_code: passcodeInput.trim(),
      });

      if (error) {
        setAuthError('Erro de ligação ao validar o código de administrador.');
        return;
      }

      if (data !== true) {
        setAuthError('Código de administrador incorreto.');
        return;
      }

      window.sessionStorage.setItem(MODERATION_SESSION_KEY, 'true');
      onSetAdminToken('supabase-rpc-session');
      setPasscodeInput('');
      setConfirmPasscodeInput('');
      setModStatus({ configured: true, source: 'claimed', authenticated: true });
    } catch {
      setAuthError('Erro de ligação ao validar o código de administrador.');
    } finally {
      setIsVerifyingPasscode(false);
    }
  };

  const handleVerifyAdminPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isCentralModerator) {
      setAuthError('Acesso reservado à conta central do moderador.');
      return;
    }
    const cleaned = passcodeInput.trim();
    if (!cleaned) {
      setAuthError('Introduz a senha de administrador para aceder à moderação.');
      return;
    }

    setIsVerifyingPasscode(true);
    setAuthError('');
    try {
      const { data, error } = await supabase.rpc('verify_moderation_code', {
        input_code: cleaned,
      });

      if (error) {
        setAuthError('Erro de ligação ao validar o código de administrador.');
        return;
      }

      if (data !== true) {
        setAuthError('Código de administrador incorreto.');
        return;
      }

      window.sessionStorage.setItem(MODERATION_SESSION_KEY, 'true');
      onSetAdminToken('supabase-rpc-session');
      setPasscodeInput('');
      setActionError('');
      setModStatus({
        configured: true,
        source: 'env',
        authenticated: true,
      });
    } catch {
      setAuthError('Erro de ligação ao validar o código de administrador.');
    } finally {
      setIsVerifyingPasscode(false);
    }
  };

  const handleLockModeration = () => {
    window.sessionStorage.removeItem(MODERATION_SESSION_KEY);
    onSetAdminToken(null);
    setPasscodeInput('');
    setAuthError('');
    setActionError('');
    setModStatus((prev) => (prev ? { ...prev, authenticated: false } : prev));
  };

  const handleApproveClick = async (requestId: string) => {
    setActionError('');
    const result = await onApproveRequest(requestId);
    if (!result.ok && result.error) {
      setActionError(result.error);
    }
  };

  const handleRejectClick = async (requestId: string) => {
    setActionError('');
    const result = await onRejectRequest(requestId);
    if (!result.ok && result.error) {
      setActionError(result.error);
    }
  };

  const isModerationUnlocked =
    isCentralModerator &&
    (Boolean(adminToken) ||
      (typeof window !== 'undefined' &&
        window.sessionStorage.getItem(MODERATION_SESSION_KEY) === 'true'));

  return (
    <div className="space-y-6">
      {/* Sub-navigation Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div
          className="inline-flex items-center gap-1 p-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl self-start"
          role="tablist"
          aria-label="Secções do perfil"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'card'}
            onClick={() => setActiveTab('card')}
            className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              activeTab === 'card'
                ? 'bg-slate-900 dark:bg-sky-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Cartão Digital UMA
          </button>

          {isCentralModerator && (
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'moderation'}
              onClick={() => setActiveTab('moderation')}
              className={`min-h-[42px] px-4 py-2 rounded-lg text-sm font-semibold transition-colors flex items-center gap-2 whitespace-nowrap cursor-pointer ${
                activeTab === 'moderation'
                  ? 'bg-slate-900 dark:bg-sky-600 text-white'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Moderação</span>
              {pendingCount > 0 && (
                <span
                  className={`min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold flex items-center justify-center tabular-nums ${
                    activeTab === 'moderation'
                      ? 'bg-sky-500 text-white'
                      : 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {pendingCount}
                </span>
              )}
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-sm font-medium flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <LogOut className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          Terminar Sessão
        </button>
      </div>

      {activeTab === 'card' || !isCentralModerator ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Official Digital Student Card */}
          <div className="lg:col-span-7">
            <div className="rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-blue-900 text-white p-6 sm:p-8 shadow-lg border border-blue-900/60 relative overflow-hidden">
              <div
                className="absolute -right-14 -top-14 w-56 h-56 rounded-full border border-white/10 pointer-events-none"
                aria-hidden="true"
              />
              <div
                className="absolute -right-6 -top-6 w-40 h-40 rounded-full border border-sky-400/15 pointer-events-none"
                aria-hidden="true"
              />

              {/* Card Top Header */}
              <div className="relative flex items-start justify-between gap-4 pb-6 border-b border-white/15">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
                    <GraduationCap className="w-5 h-5 text-sky-300" />
                  </div>
                  <div>
                    <p className="text-[11px] font-semibold tracking-wider text-sky-300 uppercase">
                      Universidade Metodista de Angola
                    </p>
                    <p className="font-display text-sm sm:text-base font-bold text-white">
                      Cartão Digital do Estudante UMA
                    </p>
                  </div>
                </div>

                {/* Verification Status */}
                <div
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg shrink-0 ${
                    isVerified
                      ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30'
                      : isRejected
                        ? 'bg-rose-500/20 text-rose-200 border border-rose-400/30'
                        : 'bg-amber-500/20 text-amber-200 border border-amber-400/30'
                  }`}
                >
                  {isVerified ? (
                    <BadgeCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  ) : isRejected ? (
                    <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                  ) : (
                    <Clock className="w-4 h-4 text-amber-300 shrink-0" />
                  )}
                  <span>{currentUser.verificationStatus}</span>
                </div>
              </div>

              {/* Student Identity */}
              <div className="relative py-6 flex flex-col sm:flex-row sm:items-center gap-4">
                <div className="flex flex-col items-start gap-2 shrink-0">
                  {avatarUrl ? (
                    <img
                      src={avatarUrl}
                      alt={`Foto de perfil de ${fullName}`}
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-white/25 object-cover shadow-inner"
                    />
                  ) : (
                    <div
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl border-2 border-white/25 text-white font-display font-bold text-xl sm:text-2xl flex items-center justify-center shadow-inner"
                      style={{ backgroundColor: currentUser.avatarColor }}
                    >
                      {getInitials(fullName)}
                    </div>
                  )}

                  <label className="cursor-pointer inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 border border-white/20 text-[11px] font-semibold text-white transition-colors">
                    {uploadingAvatar
                      ? 'A enviar...'
                      : avatarUrl
                        ? 'Alterar foto'
                        : 'Adicionar foto'}
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarUpload}
                      disabled={uploadingAvatar}
                      className="hidden"
                    />
                  </label>

                  {avatarError && (
                    <p className="text-[11px] text-rose-200 max-w-[180px] leading-snug">
                      {avatarError}
                    </p>
                  )}
                </div>

                <div className="min-w-0">
                  <p className="text-xs text-slate-300">Nome Completo</p>
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-white truncate">
                    {fullName}
                  </h2>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className="text-xs text-slate-300">N.º de Estudante:</span>
                    <span className="font-mono tabular-nums text-sm font-semibold text-sky-300">
                      {currentUser.studentNumber}
                    </span>
                  </div>
                </div>
              </div>

              {/* Academic Grid */}
              <div className="relative grid grid-cols-2 sm:grid-cols-3 gap-4 pt-5 border-t border-white/15">
                <div className="col-span-2 sm:col-span-3">
                  <p className="text-[11px] text-slate-300">Curso</p>
                  <p className="text-sm sm:text-base font-semibold text-white mt-0.5">
                    {currentUser.course}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-300">Ano</p>
                  <p className="text-sm font-semibold text-white mt-0.5">{currentUser.year}</p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-300">Turma</p>
                  <p className="text-sm font-mono font-semibold text-white mt-0.5">
                    {currentUser.turma}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-300">Sala</p>
                  <p className="text-sm font-mono font-semibold text-white mt-0.5">
                    {currentUser.room}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-slate-300">Turno</p>
                  <p className="text-sm font-semibold text-white mt-0.5">{currentUser.shift}</p>
                </div>
                <div className="col-span-1 sm:col-span-2">
                  <p className="text-[11px] text-slate-300">Edifício</p>
                  <p className="text-sm font-semibold text-white mt-0.5">
                    {currentUser.building}
                  </p>
                </div>
              </div>

              {/* Institutional Verification Barcode Footer */}
              <div className="relative mt-6 pt-4 border-t border-white/15 flex items-center justify-between gap-4">
                <div className="text-[11px] text-slate-300 font-mono tabular-nums">
                  ID: UMA-{currentUser.studentNumber}-{currentUser.turma}
                </div>
                <svg
                  width="96"
                  height="24"
                  viewBox="0 0 96 24"
                  className="text-white/75 shrink-0"
                  aria-hidden="true"
                >
                  <rect x="0" y="2" width="3" height="20" fill="currentColor" />
                  <rect x="5" y="2" width="1" height="20" fill="currentColor" />
                  <rect x="9" y="2" width="4" height="20" fill="currentColor" />
                  <rect x="16" y="2" width="2" height="20" fill="currentColor" />
                  <rect x="21" y="2" width="1" height="20" fill="currentColor" />
                  <rect x="25" y="2" width="3" height="20" fill="currentColor" />
                  <rect x="31" y="2" width="4" height="20" fill="currentColor" />
                  <rect x="38" y="2" width="2" height="20" fill="currentColor" />
                  <rect x="43" y="2" width="1" height="20" fill="currentColor" />
                  <rect x="47" y="2" width="3" height="20" fill="currentColor" />
                  <rect x="53" y="2" width="2" height="20" fill="currentColor" />
                  <rect x="58" y="2" width="4" height="20" fill="currentColor" />
                  <rect x="65" y="2" width="1" height="20" fill="currentColor" />
                  <rect x="69" y="2" width="3" height="20" fill="currentColor" />
                  <rect x="75" y="2" width="2" height="20" fill="currentColor" />
                  <rect x="80" y="2" width="4" height="20" fill="currentColor" />
                  <rect x="87" y="2" width="2" height="20" fill="currentColor" />
                  <rect x="92" y="2" width="4" height="20" fill="currentColor" />
                </svg>
              </div>
            </div>
          </div>

          {/* Right Info & Verification Details */}
          <div className="lg:col-span-5 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <div className="flex items-center gap-2.5 mb-3">
                <ShieldCheck className="w-5 h-5 text-sky-600 dark:text-sky-400" />
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Estado da Verificação Institucional
                </h3>
              </div>

              {isVerified ? (
                <div className="space-y-3">
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    A tua conta possui o selo <strong>Verificado UMA</strong>. Os teus colegas
                    veem a confirmação académica nas tuas publicações e nos lanches que anunciares.
                  </p>
                  {currentUser.personalInviteCode && (
                    <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                          O teu código de convite para colegas
                        </p>
                        <p className="font-mono text-sm font-bold text-blue-900 dark:text-sky-400">
                          {currentUser.personalInviteCode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={handleCopyInviteCode}
                        className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 cursor-pointer"
                      >
                        <Copy className="w-3.5 h-3.5" />
                        {inviteCopied ? 'Copiado' : 'Copiar'}
                      </button>
                    </div>
                  )}
                </div>
              ) : isRejected ? (
                <p className="text-sm text-rose-700 dark:text-rose-400 leading-relaxed">
                  O teu pedido de verificação não foi aprovado pela administração. Verifica o teu
                  comprovativo junto da moderação académica.
                </p>
              ) : (
                <p className="text-sm text-amber-800 dark:text-amber-300 leading-relaxed">
                  O teu registo está em fila de análise com o estado{' '}
                  <strong>Aguardando Verificação</strong>. A verificação é analisada pela conta
                  central de moderação da UMA.
                </p>
              )}

              {isCentralModerator && (
                <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('moderation')}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-700 text-white text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    Área de Moderação (Admin)
                  </button>
                </div>
              )}
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
              <div className="flex items-center gap-2.5 mb-2">
                <Building2 className="w-5 h-5 text-blue-900 dark:text-sky-400" />
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Bloco e Turma Ligados
                </h3>
              </div>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                O feed usa automaticamente o teu curso (<strong>{currentUser.course}</strong>),
                turno (<strong>{currentUser.shift}</strong>) e edifício (
                <strong>{currentUser.building}</strong>) para filtrar avisos relevantes para o teu
                horário.
              </p>
            </div>

            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 space-y-3">
              <div className="flex items-center gap-2.5">
                <Smartphone className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  App no Ecrã &amp; Tela Cheia
                </h3>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                Adiciona o UMA Connect como widget/atalho no ambiente de trabalho do PC ou no ecrã
                principal do telemóvel a partir de qualquer navegador, ou ativa o modo tela cheia.
              </p>
              <div className="space-y-2 pt-1">
                <PWAInstallButton variant="card" />
                <FullscreenButton variant="card" />
              </div>
            </div>
          </div>

          {/* Personal Static Wallpaper & Theme Selector Card */}
          <div className="lg:col-span-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-6">
            <div className="flex items-center gap-2.5 mb-3">
              <ImageIcon className="w-5 h-5 text-sky-600 dark:text-sky-400" />
              <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Fundo Pessoal do Campus
              </h3>
            </div>
            <WallpaperControls
              preference={wallpaperPreference}
              studentName={fullName}
              themeMode={themeMode}
              onChangeThemeMode={onChangeThemeMode}
              onUpdatePreference={onUpdateWallpaper}
            />
          </div>
        </div>
      ) : (
        /* Protected Administrator Moderation Tab (Only N.º 287175) */
        <section
          aria-label="Painel de moderação de estudantes"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden"
        >
          {statusLoading && !modStatus ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              A verificar permissões de administrador...
            </div>
          ) : !isModerationUnlocked ? (
            <div className="p-6 sm:p-10 max-w-md mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-blue-900/10 dark:bg-sky-500/15 text-blue-900 dark:text-sky-400 flex items-center justify-center mx-auto mb-4">
                <KeyRound className="w-6 h-6" />
              </div>

              {modStatus && !modStatus.configured ? (
                <form onSubmit={handleClaimAdminPasscode} className="space-y-4">
                  <div className="text-center">
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                      Configurar Senha de Administrador
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                      Define o código de segurança do administrador para proteger as aprovações
                      académicas.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-claim-passcode"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Código / Senha de Administrador
                    </label>
                    <input
                      id="admin-claim-passcode"
                      type="password"
                      value={passcodeInput}
                      onChange={(e) => {
                        setPasscodeInput(e.target.value);
                        setAuthError('');
                      }}
                      placeholder="Introduz a senha de administrador"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="admin-claim-confirm"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Confirmar Senha
                    </label>
                    <input
                      id="admin-claim-confirm"
                      type="password"
                      value={confirmPasscodeInput}
                      onChange={(e) => {
                        setConfirmPasscodeInput(e.target.value);
                        setAuthError('');
                      }}
                      placeholder="Repete a senha de administrador"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>

                  {authError && (
                    <p className="text-xs sm:text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl px-3.5 py-2.5">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isVerifyingPasscode}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-slate-900 dark:bg-sky-600 dark:hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {isVerifyingPasscode ? 'A guardar...' : 'Guardar Senha e Entrar'}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleVerifyAdminPasscode} className="space-y-4">
                  <div className="text-center">
                    <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                      Acesso Restrito à Moderação
                    </h2>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
                      Introduz a palavra-passe do moderador central para aprovar ou rejeitar pedidos
                      de estudantes na UMA.
                    </p>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-verify-passcode"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                    >
                      Código de Administrador
                    </label>
                    <input
                      id="admin-verify-passcode"
                      type="password"
                      value={passcodeInput}
                      onChange={(e) => {
                        setPasscodeInput(e.target.value);
                        setAuthError('');
                      }}
                      placeholder="Introduz o código de administrador"
                      className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                    />
                  </div>

                  {authError && (
                    <p className="text-xs sm:text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl px-3.5 py-2.5">
                      {authError}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={isVerifyingPasscode}
                    className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-slate-900 dark:bg-sky-600 dark:hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                  >
                    {isVerifyingPasscode ? 'A verificar...' : 'Desbloquear Moderação'}
                  </button>
                </form>
              )}
            </div>
          ) : (
            <div>
              <div className="px-6 py-4 bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 flex items-center gap-2">
                    <Unlock className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                    Moderação de Verificações UMA
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Sessão de administrador autenticada. Aprova ou rejeita pedidos submetidos por
                    estudantes.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleLockModeration}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5" />
                  Bloquear
                </button>
              </div>

              {actionError && (
                <div className="mx-6 mt-4 flex items-center gap-2 text-xs sm:text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl px-4 py-3">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>{actionError}</span>
                </div>
              )}

              {visibleRequests.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  Não existem pedidos de verificação neste momento.
                </div>
              ) : (
                <div className="divide-y divide-slate-200 dark:divide-slate-800">
                  {visibleRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-5 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-slate-900 dark:text-slate-100">
                            {req.fullName}
                          </span>
                          <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                            ({req.studentNumber})
                          </span>
                          <span
                            className={`text-[11px] font-semibold px-2.5 py-0.5 rounded-full ${
                              req.status === 'Verificado UMA'
                                ? 'bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300'
                                : req.status === 'Rejeitado'
                                  ? 'bg-rose-100 dark:bg-rose-950/80 text-rose-800 dark:text-rose-300'
                                  : 'bg-amber-100 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300'
                            }`}
                          >
                            {req.status}
                          </span>
                        </div>

                        <p className="text-xs text-slate-600 dark:text-slate-300">
                          {req.course} • {req.year} • Turma {req.turma} • Sala {req.room} •{' '}
                          {req.shift} • {req.building}
                        </p>

                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500 dark:text-slate-400">
                          <span>Submetido: {req.submittedAt}</span>
                          {req.documentName && (
                            <span className="inline-flex items-center gap-1">
                              <FileText className="w-3.5 h-3.5" />
                              {req.documentName}
                            </span>
                          )}
                          {req.documentPreviewUrl && (
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewDoc({
                                  name: req.documentName || 'Comprovativo',
                                  url: req.documentPreviewUrl!,
                                })
                              }
                              className="inline-flex items-center gap-1 text-sky-600 dark:text-sky-400 hover:underline font-medium cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Ver comprovativo
                            </button>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {req.status !== 'Verificado UMA' && (
                          <button
                            type="button"
                            onClick={() => handleApproveClick(req.id)}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Aprovar
                          </button>
                        )}
                        {req.status !== 'Rejeitado' && (
                          <button
                            type="button"
                            onClick={() => handleRejectClick(req.id)}
                            className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                            Rejeitar
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Document Preview Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-lg w-full overflow-hidden shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                {previewDoc.name}
              </h3>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 max-h-[70vh] overflow-auto flex items-center justify-center">
              <img
                src={previewDoc.url}
                alt={previewDoc.name}
                className="max-w-full h-auto rounded-xl object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};