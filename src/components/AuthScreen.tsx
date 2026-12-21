import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Clock,
  FileCheck,
  GraduationCap,
  KeyRound,
  Moon,
  Sun,
  Upload,
} from 'lucide-react';
import {
  ANOS_UMA,
  CAMPUS_HERO_IMAGE,
  CURSOS_UMA,
  EDIFICIOS_UMA,
  FACULDADES_UMA,
  generateStudentInviteCode,
  TURNOS_UMA,
} from '../data/campusData';
import { RegisteredAccount, Shift, StudentUser, ThemeMode } from '../types';
import { FullscreenButton } from './FullscreenButton';
import { PWAInstallButton } from './InstallAppWidgetButton';
import { OfflineIndicator } from './OfflineIndicator';

interface AuthScreenProps {
  themeMode: ThemeMode;
  onToggleTheme: () => void;
  registeredAccounts: RegisteredAccount[];
  onAttemptLogin: (studentNumber: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  onRegisterAccount: (params: {
    user: StudentUser;
    password: string;
    pendingDocumentName: string;
    pendingDocumentPreviewUrl?: string;
  }) => Promise<{ ok: boolean; error?: string }>;
}

const AVATAR_PALETTE = ['#1E3A8A', '#0284C7', '#0F766E', '#0369A1', '#1E40AF', '#334155'];

function compressReceiptImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Erro ao ler ficheiro'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Imagem inválida'));
      img.onload = () => {
        const maxDim = 1200;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(reader.result as string);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', 0.78));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  themeMode,
  onToggleTheme,
  registeredAccounts,
  onAttemptLogin,
  onRegisterAccount,
}) => {
  const [mode, setMode] = useState<'login' | 'register'>('login');

  // Login state (starts empty, no demo credentials)
  const [loginStudentNumber, setLoginStudentNumber] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  // Registration 2-step state
  const [regStep, setRegStep] = useState<1 | 2>(1);
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [studentNumber, setStudentNumber] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPasswordConfirm, setRegPasswordConfirm] = useState('');
  const [course, setCourse] = useState(CURSOS_UMA[0]);
  const [year, setYear] = useState(ANOS_UMA[0]);
  const [turma, setTurma] = useState('');
  const [room, setRoom] = useState('');
  const [shift, setShift] = useState<Shift>('Manhã');
  const [building, setBuilding] = useState(EDIFICIOS_UMA[0]);
  const [step1Error, setStep1Error] = useState('');

  // Step 2 verification state
  const [verificationType, setVerificationType] = useState<'comprovativo' | 'convite'>('comprovativo');
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [uploadedPreviewUrl, setUploadedPreviewUrl] = useState<string | undefined>(undefined);
  const [inviteCode, setInviteCode] = useState('');
  const [step2Error, setStep2Error] = useState('');
  const [isSubmittingReg, setIsSubmittingReg] = useState(false);

  const verifiedInviteCodes = useMemo(
    () =>
      registeredAccounts
        .filter((acc) => acc.user.verificationStatus === 'Verificado UMA' && acc.user.personalInviteCode)
        .map((acc) => ({
          code: acc.user.personalInviteCode!.toUpperCase(),
          ownerName: `${acc.user.firstName} ${acc.user.lastName}`,
        })),
    [registeredAccounts],
  );

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = loginStudentNumber.trim();
    if (!/^\d{6,10}$/.test(cleaned)) {
      setLoginError('Introduz um Número de Estudante válido (6 a 10 dígitos numéricos).');
      return;
    }
    if (loginPassword.trim().length < 6) {
      setLoginError('Introduz a tua palavra-passe (mínimo 6 caracteres).');
      return;
    }

    setIsLoggingIn(true);
    setLoginError('');
    try {
      const result = await onAttemptLogin(cleaned, loginPassword);
      if (!result.ok) {
        setLoginError(result.error || 'Número de estudante ou palavra-passe incorretos.');
      }
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleStudentNumberChange = (value: string, setter: (v: string) => void) => {
    const numericOnly = value.replace(/\D/g, '');
    setter(numericOnly);
  };

  const handleStep1Next = (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      setStep1Error('Preenche o teu Primeiro e Último Nome.');
      return;
    }
    if (!/^\d{6,10}$/.test(studentNumber)) {
      setStep1Error('O Número de Estudante deve conter apenas dígitos (6 a 10 números).');
      return;
    }
    if (registeredAccounts.some((acc) => acc.user.studentNumber === studentNumber)) {
      setStep1Error('Este Número de Estudante já possui uma conta registada. Faz login na aba Entrar.');
      return;
    }
    if (regPassword.length < 6) {
      setStep1Error('Cria uma palavra-passe com pelo menos 6 caracteres.');
      return;
    }
    if (regPassword !== regPasswordConfirm) {
      setStep1Error('As palavras-passe não coincidem.');
      return;
    }
    if (!turma.trim() || !room.trim()) {
      setStep1Error('Indica a tua Turma e Sala para conectar colegas do mesmo bloco.');
      return;
    }
    setStep1Error('');
    setRegStep(2);
  };

  const handleRealFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 5 * 1024 * 1024) {
      setStep2Error('O ficheiro excede 5 MB. Seleciona um documento ou imagem menor.');
      return;
    }

    const allowed = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type)) {
      setStep2Error('Formato não suportado. Envia um ficheiro PDF, JPG, PNG ou WebP.');
      return;
    }

    setUploadedFileName(file.name);
    setStep2Error('');

    if (file.type.startsWith('image/')) {
      try {
        const preview = await compressReceiptImage(file);
        setUploadedPreviewUrl(preview);
      } catch {
        setUploadedPreviewUrl(undefined);
      }
    } else {
      setUploadedPreviewUrl(undefined);
    }
  };

  const normalizedInvite = inviteCode.trim().toUpperCase();
  const matchedColleagueInvite = verifiedInviteCodes.find((item) => item.code === normalizedInvite);

  const handleRegisterComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (verificationType === 'comprovativo' && !uploadedFileName) {
      setStep2Error('Anexa o teu comprovativo de matrícula ou cartão de estudante da UMA.');
      return;
    }
    if (verificationType === 'convite' && !normalizedInvite) {
      setStep2Error('Introduz o código de convite fornecido por um colega já verificado na UMA.');
      return;
    }
    if (verificationType === 'convite' && !matchedColleagueInvite) {
      setStep2Error(
        verifiedInviteCodes.length === 0
          ? 'Ainda não existem colegas verificados com códigos ativos. Carrega o teu Comprovativo / Cartão para validação administrativa.'
          : 'Código de colega não encontrado ou o colega ainda não foi verificado pela administração.',
      );
      return;
    }

    setStep2Error('');
    setIsSubmittingReg(true);

    try {
      const pendingDocumentLabel =
        verificationType === 'comprovativo'
          ? uploadedFileName
          : `Código de Colega (${normalizedInvite} · ${matchedColleagueInvite?.ownerName})`;

      const colorIndex = parseInt(studentNumber.slice(-2), 10) % AVATAR_PALETTE.length;

      // Both receipt upload and colleague invite code stay pending until administrator approval
      const newUser: StudentUser = {
        id: `stu-${studentNumber}`,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        studentNumber,
        course,
        year,
        turma: turma.trim().toUpperCase(),
        room: room.trim().toUpperCase(),
        shift,
        building,
        verificationStatus: 'Aguardando Verificação',
        verificationMethod: verificationType,
        documentName: verificationType === 'comprovativo' ? uploadedFileName : undefined,
        inviteCode: verificationType === 'convite' ? normalizedInvite : undefined,
        personalInviteCode: generateStudentInviteCode(studentNumber),
        avatarColor: AVATAR_PALETTE[Number.isNaN(colorIndex) ? 0 : colorIndex],
      };

      const res = await onRegisterAccount({
        user: newUser,
        password: regPassword,
        pendingDocumentName: pendingDocumentLabel,
        pendingDocumentPreviewUrl:
          verificationType === 'comprovativo' ? uploadedPreviewUrl : undefined,
      });

      if (!res.ok) {
        setStep2Error(res.error || 'Não foi possível concluir o registo.');
      }
    } finally {
      setIsSubmittingReg(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col lg:flex-row">
      {/* Left Institutional Visual Column */}
      <div className="relative lg:w-5/12 xl:w-1/2 bg-slate-900 text-white overflow-hidden flex flex-col justify-between p-6 sm:p-10 lg:p-12 min-h-[260px] lg:min-h-screen">
        <img
          src={CAMPUS_HERO_IMAGE}
          alt="Campus da Universidade Metodista de Angola em Luanda"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover opacity-45"
        />
        <div
          className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-900/75 to-blue-950/60"
          aria-hidden="true"
        />

        <div className="relative z-10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-sky-600 flex items-center justify-center shadow-sm">
              <GraduationCap className="w-6 h-6 text-white" />
            </div>
            <span className="font-display text-xl font-bold tracking-tight text-white">
              UMA Connect
            </span>
          </div>

          <div className="flex lg:hidden items-center gap-1.5">
            <PWAInstallButton variant="topbar" />
            <FullscreenButton variant="auth-mobile" />
            <button
              type="button"
              onClick={onToggleTheme}
              className="min-h-[38px] px-2.5 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
            >
              {themeMode === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-amber-300" />
                  Claro
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-sky-300" />
                  Escuro
                </>
              )}
            </button>
          </div>
        </div>

        <div className="relative z-10 my-6 lg:my-auto max-w-lg">
          <p className="text-xs font-medium text-sky-300 mb-3 tracking-wide">
            Universidade Metodista de Angola · Campus Luanda
          </p>
          <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight text-balance mb-4">
            A rede académica e lanchonete exclusiva dos estudantes da UMA.
          </h1>
          <p className="text-sm sm:text-base text-slate-200 leading-relaxed max-w-md">
            Recebe avisos de sala do teu curso e turno em tempo real, encontra colegas do teu
            edifício e encomenda lanches feitos por estudantes sem sair do bloco.
          </p>
        </div>

        <div className="relative z-10 hidden sm:flex items-center gap-6 text-xs text-slate-300 border-t border-white/15 pt-5">
          <span>Acesso verificado por N.º de Estudante</span>
          <span aria-hidden="true">·</span>
          <span>Manhã, Tarde e Noite</span>
          <span aria-hidden="true">·</span>
          <span>Edifícios M, I, U e T</span>
        </div>
      </div>

      {/* Right Authentication / Onboarding Column */}
      <div
        className="relative flex-1 flex items-center justify-center p-5 sm:p-8 lg:p-12 overflow-hidden"
        style={{
          background:
            themeMode === 'dark'
              ? 'radial-gradient(circle at 85% 15%, rgba(2, 132, 199, 0.16), transparent 45%), radial-gradient(circle at 15% 85%, rgba(30, 58, 138, 0.22), transparent 50%), linear-gradient(150deg, #020617 0%, #0F172A 55%, #0C1B3A 100%)'
              : 'radial-gradient(circle at 85% 15%, rgba(2, 132, 199, 0.14), transparent 45%), radial-gradient(circle at 15% 85%, rgba(30, 58, 138, 0.12), transparent 50%), linear-gradient(150deg, #F0F9FF 0%, #F8FAFC 52%, #E0F2FE 100%)',
        }}
      >
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              themeMode === 'dark'
                ? 'linear-gradient(to right, rgba(255, 255, 255, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.04) 1px, transparent 1px)'
                : 'linear-gradient(to right, rgba(30, 58, 138, 0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(30, 58, 138, 0.04) 1px, transparent 1px)',
            backgroundSize: '36px 36px',
          }}
          aria-hidden="true"
        />

        {/* Desktop Quick Controls: Install App / Fullscreen / Light-Dark */}
        <div className="hidden lg:flex absolute top-6 right-6 z-20 items-center gap-2">
          <PWAInstallButton variant="auth" />
          <FullscreenButton variant="auth" />
          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[40px] px-3.5 py-2 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 flex items-center gap-2 shadow-xs cursor-pointer"
          >
            {themeMode === 'dark' ? (
              <>
                <Sun className="w-4 h-4 text-amber-400" />
                <span>Fundo Claro</span>
              </>
            ) : (
              <>
                <Moon className="w-4 h-4 text-blue-900" />
                <span>Fundo Escuro</span>
              </>
            )}
          </button>
        </div>

        <div className="relative z-10 w-full max-w-lg">
          {/* Auth Card */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-8 shadow-sm">
            {/* Mode Switcher */}
            <div
              className="grid grid-cols-2 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl mb-6"
              role="tablist"
              aria-label="Modo de autenticação"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'login'}
                onClick={() => {
                  setMode('login');
                  setLoginError('');
                }}
                className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Entrar
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'register'}
                onClick={() => {
                  setMode('register');
                  setStep1Error('');
                  setStep2Error('');
                }}
                className={`min-h-[42px] rounded-lg text-sm font-semibold transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Cadastrar como Estudante UMA
              </button>
            </div>

            {mode === 'login' ? (
              <form onSubmit={handleLoginSubmit} className="space-y-4">
                <div>
                  <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
                    Bem-vindo de volta à UMA
                  </h2>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Entra com o teu Número de Estudante e palavra-passe registados.
                  </p>
                </div>

                <div>
                  <label
                    htmlFor="login-student-number"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Número de Estudante UMA
                  </label>
                  <input
                    id="login-student-number"
                    type="text"
                    inputMode="numeric"
                    value={loginStudentNumber}
                    onChange={(e) => handleStudentNumberChange(e.target.value, setLoginStudentNumber)}
                    placeholder="Ex: 20260418"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono tabular-nums text-sm focus:outline-none focus:ring-2 focus:ring-sky-600 focus:border-sky-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5"
                  >
                    Palavra-passe
                  </label>
                  <input
                    id="login-password"
                    type="password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    placeholder="Introduz a tua palavra-passe"
                    className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600 focus:border-sky-600"
                  />
                </div>

                {loginError && (
                  <p className="text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl px-3.5 py-2.5">
                    {loginError}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={isLoggingIn}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-slate-900 dark:bg-sky-600 dark:hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  {isLoggingIn ? 'A verificar...' : 'Entrar no UMA Connect'}
                </button>
              </form>
            ) : (
              <div>
                {/* Visual 2-Step Indicator */}
                <div className="mb-6">
                  <div className="flex items-center justify-between text-xs font-medium text-slate-600 dark:text-slate-400 mb-2">
                    <span
                      className={
                        regStep === 1
                          ? 'text-blue-900 dark:text-sky-400 font-semibold'
                          : 'text-emerald-700 dark:text-emerald-400'
                      }
                    >
                      Passo 1 · Dados Académicos
                    </span>
                    <span
                      className={
                        regStep === 2
                          ? 'text-blue-900 dark:text-sky-400 font-semibold'
                          : 'text-slate-400 dark:text-slate-500'
                      }
                    >
                      Passo 2 · Verificação UMA
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div
                      className={`h-1.5 rounded-full transition-colors ${
                        regStep >= 1 ? 'bg-blue-900 dark:bg-sky-500' : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                    <div
                      className={`h-1.5 rounded-full transition-colors ${
                        regStep === 2 ? 'bg-sky-600' : 'bg-slate-200 dark:bg-slate-700'
                      }`}
                    />
                  </div>
                </div>

                {regStep === 1 ? (
                  <form onSubmit={handleStep1Next} className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="reg-first-name"
                          className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Primeiro Nome
                        </label>
                        <input
                          id="reg-first-name"
                          type="text"
                          value={firstName}
                          onChange={(e) => setFirstName(e.target.value)}
                          placeholder="Ex: Ana"
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="reg-last-name"
                          className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Último Nome
                        </label>
                        <input
                          id="reg-last-name"
                          type="text"
                          value={lastName}
                          onChange={(e) => setLastName(e.target.value)}
                          placeholder="Ex: Fernandes"
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-student-number"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Número de Estudante (apenas números)
                      </label>
                      <input
                        id="reg-student-number"
                        type="text"
                        inputMode="numeric"
                        value={studentNumber}
                        onChange={(e) => handleStudentNumberChange(e.target.value, setStudentNumber)}
                        placeholder="Ex: 20261204"
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono tabular-nums text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="reg-password"
                          className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Palavra-passe
                        </label>
                        <input
                          id="reg-password"
                          type="password"
                          value={regPassword}
                          onChange={(e) => setRegPassword(e.target.value)}
                          placeholder="Mínimo 6 caracteres"
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="reg-password-confirm"
                          className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Confirmar Palavra-passe
                        </label>
                        <input
                          id="reg-password-confirm"
                          type="password"
                          value={regPasswordConfirm}
                          onChange={(e) => setRegPasswordConfirm(e.target.value)}
                          placeholder="Repete a palavra-passe"
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                        />
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="reg-course"
                        className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                      >
                        Curso
                      </label>
                      <select
                        id="reg-course"
                        value={course}
                        onChange={(e) => setCourse(e.target.value)}
                        className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        {FACULDADES_UMA.map((grupo) => (
                          <optgroup key={grupo.faculdade} label={grupo.faculdade}>
                            {grupo.cursos.map((c) => (
                              <option key={c} value={c}>
                                {c}
                              </option>
                            ))}
                          </optgroup>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-3 gap-3">
                      <div>
                        <label
                          htmlFor="reg-year"
                          className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Ano
                        </label>
                        <select
                          id="reg-year"
                          value={year}
                          onChange={(e) => setYear(e.target.value)}
                          className="w-full min-h-[44px] px-2.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                        >
                          {ANOS_UMA.map((y) => (
                            <option key={y} value={y}>
                              {y}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="reg-turma"
                          className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Turma
                        </label>
                        <input
                          id="reg-turma"
                          type="text"
                          value={turma}
                          onChange={(e) => setTurma(e.target.value)}
                          placeholder="Ex: EISE-2A"
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-sky-600"
                        />
                      </div>
                      <div>
                        <label
                          htmlFor="reg-room"
                          className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Sala
                        </label>
                        <input
                          id="reg-room"
                          type="text"
                          value={room}
                          onChange={(e) => setRoom(e.target.value)}
                          placeholder="Ex: T-204"
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm uppercase focus:outline-none focus:ring-2 focus:ring-sky-600"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div>
                        <label
                          htmlFor="reg-shift"
                          className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Turno
                        </label>
                        <select
                          id="reg-shift"
                          value={shift}
                          onChange={(e) => setShift(e.target.value as Shift)}
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                        >
                          {TURNOS_UMA.map((t) => (
                            <option key={t} value={t}>
                              {t}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label
                          htmlFor="reg-building"
                          className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                        >
                          Edifício
                        </label>
                        <select
                          id="reg-building"
                          value={building}
                          onChange={(e) => setBuilding(e.target.value)}
                          className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                        >
                          {EDIFICIOS_UMA.map((b) => (
                            <option key={b} value={b}>
                              {b}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    {step1Error && (
                      <p className="text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl px-3.5 py-2.5">
                        {step1Error}
                      </p>
                    )}

                    <button
                      type="submit"
                      className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-slate-900 dark:bg-sky-600 dark:hover:bg-sky-700 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                    >
                      Continuar para Verificação
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleRegisterComplete} className="space-y-4">
                    <div>
                      <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                        Comprova o teu vínculo com a UMA
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                        Estudante: {firstName} {lastName} · N.º {studentNumber}
                      </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setVerificationType('comprovativo');
                          setStep2Error('');
                        }}
                        className={`min-h-[54px] p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          verificationType === 'comprovativo'
                            ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/50 text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-semibold text-sm">
                          <Upload className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                          <span>Comprovativo / Cartão</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Anexa cartão ou recibo para análise
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setVerificationType('convite');
                          setStep2Error('');
                        }}
                        className={`min-h-[54px] p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                          verificationType === 'convite'
                            ? 'border-amber-500 bg-amber-50/70 dark:bg-amber-950/40 text-slate-900 dark:text-white'
                            : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-2 font-semibold text-sm">
                          <KeyRound className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                          <span>Código de Colega</span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                          Fica pendente para aprovação admin
                        </p>
                      </button>
                    </div>

                    {verificationType === 'comprovativo' ? (
                      <div className="space-y-3">
                        <label className="block border border-dashed border-slate-300 dark:border-slate-700 hover:border-sky-500 rounded-xl p-5 text-center cursor-pointer bg-slate-50 dark:bg-slate-800/70 transition-colors">
                          <input
                            type="file"
                            accept=".pdf,.jpg,.jpeg,.png,.webp"
                            onChange={handleRealFileSelect}
                            className="sr-only"
                          />
                          <FileCheck className="w-7 h-7 text-sky-600 dark:text-sky-400 mx-auto mb-2" />
                          <p className="text-sm font-medium text-slate-800 dark:text-slate-100">
                            {uploadedFileName
                              ? uploadedFileName
                              : 'Toca para carregar o cartão UMA ou recibo'}
                          </p>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                            Formatos aceites: PDF, JPG, PNG ou WebP (máx. 5 MB)
                          </p>
                        </label>

                        {uploadedPreviewUrl && (
                          <div className="rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800">
                            <img
                              src={uploadedPreviewUrl}
                              alt="Pré-visualização do comprovativo"
                              className="w-full max-h-40 object-contain"
                            />
                          </div>
                        )}

                        {uploadedFileName && (
                          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs">
                            <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                            <span>
                              Estado inicial: <strong>Aguardando Verificação</strong> até aprovação
                              de um administrador.
                            </span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div>
                          <label
                            htmlFor="reg-invite-code"
                            className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                          >
                            Código de Convite de Colega Verificado UMA
                          </label>
                          <input
                            id="reg-invite-code"
                            type="text"
                            value={inviteCode}
                            onChange={(e) => {
                              setInviteCode(e.target.value);
                              setStep2Error('');
                            }}
                            placeholder="Ex: UMA-0418"
                            className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono uppercase text-sm focus:outline-none focus:ring-2 focus:ring-amber-500"
                          />
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1.5">
                            Cada estudante verificado na UMA possui um código pessoal no seu Cartão
                            Digital.
                          </p>
                        </div>

                        {matchedColleagueInvite && (
                          <div className="flex items-center gap-2.5 p-3 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 text-xs">
                            <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                            <span>
                              Código associado a <strong>{matchedColleagueInvite.ownerName}</strong>.
                              A tua conta ficará em <strong>Aguardando Verificação</strong> até
                              aprovação administrativa.
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    {step2Error && (
                      <p className="text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl px-3.5 py-2.5">
                        {step2Error}
                      </p>
                    )}

                    <div className="flex items-center gap-3 pt-1">
                      <button
                        type="button"
                        onClick={() => setRegStep(1)}
                        className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium flex items-center gap-1.5 cursor-pointer"
                      >
                        <ArrowLeft className="w-4 h-4" />
                        Voltar
                      </button>
                      <button
                        type="submit"
                        disabled={isSubmittingReg}
                        className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-slate-900 dark:bg-sky-600 dark:hover:bg-sky-700 disabled:opacity-60 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <CheckCircle2 className="w-4 h-4" />
                        {isSubmittingReg ? 'A concluir...' : 'Concluir Cadastro'}
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
      <OfflineIndicator />
    </div>
  );
};
