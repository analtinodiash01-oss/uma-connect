import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Compass,
  Download,
  Globe,
  Laptop,
  Maximize2,
  MoreVertical,
  PlusSquare,
  Share,
  Smartphone,
  X,
} from 'lucide-react';
import { BrowserPlatform, usePWAInstall } from '../hooks/usePWAInstall';

type GuideTab = 'android' | 'ios' | 'desktop';

function defaultTabForPlatform(platform: BrowserPlatform): GuideTab {
  if (platform === 'ios') return 'ios';
  if (platform === 'android') return 'android';
  return 'desktop';
}

interface PWAInstallButtonProps {
  variant?: 'sidebar' | 'topbar' | 'auth' | 'card';
  onRequestFullscreen?: () => void;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  variant = 'sidebar',
  onRequestFullscreen,
}) => {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [guideOpen, setGuideOpen] = useState(false);
  const [activeGuideTab, setActiveGuideTab] = useState<GuideTab>(() =>
    defaultTabForPlatform(platform),
  );

  useEffect(() => {
    setActiveGuideTab(defaultTabForPlatform(platform));
  }, [platform]);

  if (isInstalled) {
    return null;
  }

  const handleInstallClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setActiveGuideTab(defaultTabForPlatform(platform));
    setGuideOpen(true);
  };

  const buttonNode = (() => {
    if (variant === 'topbar') {
      return (
        <button
          type="button"
          onClick={handleInstallClick}
          title="Adicionar App / Widget ao Ecrã"
          aria-label="Adicionar App ao Ecrã Principal"
          className="min-w-[38px] min-h-[38px] px-2.5 rounded-xl bg-sky-50 dark:bg-sky-950/70 border border-sky-200 dark:border-sky-800 text-sky-700 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900 flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer"
        >
          <Download className="w-4 h-4 shrink-0" />
          <span className="hidden xs:inline">App</span>
        </button>
      );
    }

    if (variant === 'auth') {
      return (
        <button
          type="button"
          onClick={handleInstallClick}
          className="min-h-[40px] px-3 py-2 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 flex items-center gap-1.5 shadow-xs cursor-pointer"
        >
          <Download className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
          <span>Adicionar como App</span>
        </button>
      );
    }

    if (variant === 'card') {
      return (
        <button
          type="button"
          onClick={handleInstallClick}
          className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-blue-900 dark:bg-sky-600 hover:bg-blue-800 dark:hover:bg-sky-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>
            {isInstallable ? 'Instalar Widget / App Agora' : 'Adicionar ao Ecrã (PC ou Telemóvel)'}
          </span>
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={handleInstallClick}
        className="w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-semibold text-emerald-300 hover:text-white bg-emerald-500/10 hover:bg-emerald-500/20 border border-emerald-400/20 flex items-center gap-2 transition-colors cursor-pointer"
      >
        <Download className="w-4 h-4 shrink-0" />
        <span className="truncate">
          {isInstallable ? 'Instalar Widget / App' : 'Adicionar ao Ecrã / PC'}
        </span>
      </button>
    );
  })();

  return (
    <>
      {buttonNode}

      {guideOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-900 dark:bg-sky-600 flex items-center justify-center shrink-0">
                  <PlusSquare className="w-5 h-5 text-white" />
                </div>
                <div>
                  <h3
                    id="pwa-guide-title"
                    className="font-display text-base font-bold text-slate-900 dark:text-white"
                  >
                    Adicionar UMA Connect como App / Widget
                  </h3>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Funciona em qualquer navegador no telemóvel ou computador
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setGuideOpen(false)}
                aria-label="Fechar janela de instalação"
                className="w-9 h-9 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 dark:text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              {isInstallable && (
                <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    <p className="text-xs font-medium text-emerald-900 dark:text-emerald-200">
                      O teu navegador permite instalação direta num clique!
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      const ok = await install();
                      if (ok) setGuideOpen(false);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shrink-0 cursor-pointer"
                  >
                    Instalar
                  </button>
                </div>
              )}

              {/* Platform Tabs */}
              <div className="grid grid-cols-3 gap-1.5 p-1 rounded-xl bg-slate-100 dark:bg-slate-800">
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('android')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    activeGuideTab === 'android'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Android</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('ios')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    activeGuideTab === 'ios'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>iPhone / iPad</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveGuideTab('desktop')}
                  className={`min-h-[38px] rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                    activeGuideTab === 'desktop'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <Laptop className="w-3.5 h-3.5" />
                  <span>PC / Mac</span>
                </button>
              </div>

              {activeGuideTab === 'android' && (
                <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wide text-blue-900 dark:text-sky-400">
                      Chrome, Edge, Brave ou Samsung Internet
                    </p>
                    <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed">
                      <li>
                        Toca no menu do navegador{' '}
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-semibold">
                          <MoreVertical className="w-3 h-3 mr-0.5" /> 3 pontos
                        </span>{' '}
                        no canto superior direito.
                      </li>
                      <li>
                        Seleciona <strong>&ldquo;Instalar aplicação&rdquo;</strong> ou{' '}
                        <strong>&ldquo;Adicionar ao ecrã inicial&rdquo;</strong>.
                      </li>
                      <li>
                        Confirma para criar o ícone/widget direto no teu ecrã principal (mantém atalhos
                        rápidos para Feed, Lanchonete e Mensagens ao pressionar o ícone).
                      </li>
                    </ol>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs leading-relaxed">
                    <strong>Firefox / Opera / outros navegadores:</strong> abre o menu do navegador
                    e toca em <strong>&ldquo;Instalar&rdquo;</strong> ou{' '}
                    <strong>&ldquo;Adicionar ao ecrã principal&rdquo;</strong>.
                  </div>
                </div>
              )}

              {activeGuideTab === 'ios' && (
                <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wide text-blue-900 dark:text-sky-400">
                      Safari (iPhone e iPad)
                    </p>
                    <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed">
                      <li>
                        Toca no botão{' '}
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-semibold">
                          <Share className="w-3 h-3 mr-1" /> Partilhar
                        </span>{' '}
                        na barra inferior (ou superior no iPad).
                      </li>
                      <li>
                        Desliza para baixo e toca em{' '}
                        <strong>&ldquo;Adicionar ao Ecrã Principal&rdquo;</strong>.
                      </li>
                      <li>
                        Toca em <strong>&ldquo;Adicionar&rdquo;</strong>. O UMA Connect abrirá em
                        ecrã completo como app nativo!
                      </li>
                    </ol>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs leading-relaxed">
                    <strong>Chrome ou Edge no iPhone:</strong> toca no ícone{' '}
                    <strong>Partilhar</strong> junto à barra de endereço e escolhe{' '}
                    <strong>&ldquo;Adicionar ao Ecrã Principal&rdquo;</strong>.
                  </div>
                </div>
              )}

              {activeGuideTab === 'desktop' && (
                <div className="space-y-3 text-sm text-slate-700 dark:text-slate-300">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2">
                    <p className="text-xs font-bold uppercase tracking-wide text-blue-900 dark:text-sky-400">
                      Windows, Linux ou Mac (Chrome, Edge, Brave, Opera)
                    </p>
                    <ol className="list-decimal list-inside space-y-1.5 text-xs leading-relaxed">
                      <li>
                        Clica no ícone de instalação{' '}
                        <span className="inline-flex items-center px-1.5 py-0.5 rounded bg-slate-200 dark:bg-slate-700 font-semibold">
                          <Download className="w-3 h-3 mr-1" /> Instalar
                        </span>{' '}
                        no lado direito da barra de endereços.
                      </li>
                      <li>
                        Ou abre o menu do navegador →{' '}
                        <strong>&ldquo;Guardar e partilhar&rdquo; / &ldquo;Apps&rdquo;</strong> →{' '}
                        <strong>&ldquo;Instalar UMA Connect&rdquo;</strong> (ou{' '}
                        <strong>&ldquo;Criar atalho / fixar na barra de tarefas&rdquo;</strong>).
                      </li>
                    </ol>
                  </div>
                  <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 text-xs leading-relaxed space-y-1">
                    <p>
                      <strong>Safari no Mac:</strong> no menu superior, clica em{' '}
                      <strong>Ficheiro → Adicionar à Dock</strong>.
                    </p>
                    <p className="flex items-center gap-1 text-slate-500 dark:text-slate-400">
                      <Globe className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        <strong>Firefox no PC:</strong> instala a extensão PWA ou arrasta o cadeado
                        da barra de endereços para o Ambiente de Trabalho para criar um atalho
                        direto.
                      </span>
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between gap-2 pt-2">
                {onRequestFullscreen ? (
                  <button
                    type="button"
                    onClick={() => {
                      setGuideOpen(false);
                      onRequestFullscreen();
                    }}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Maximize2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    <span>Abrir em Tela Cheia</span>
                  </button>
                ) : (
                  <span />
                )}

                <button
                  type="button"
                  onClick={() => setGuideOpen(false)}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-500 text-white text-xs font-semibold cursor-pointer"
                >
                  Entendido
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
