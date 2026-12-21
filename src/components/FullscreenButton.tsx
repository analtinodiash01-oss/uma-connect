import React, { useState } from 'react';
import { Maximize2, Minimize2, X } from 'lucide-react';
import { useFullscreen } from '../hooks/useFullscreen';

interface FullscreenButtonProps {
  variant?: 'sidebar' | 'topbar' | 'auth' | 'auth-mobile' | 'card';
}

export const FullscreenButton: React.FC<FullscreenButtonProps> = ({ variant = 'sidebar' }) => {
  const { isFullscreen, toggleFullscreen } = useFullscreen();
  const [fallbackMessage, setFallbackMessage] = useState<string | null>(null);

  const handleClick = async () => {
    const res = await toggleFullscreen();
    if (!res.ok && res.error) {
      setFallbackMessage(res.error);
    }
  };

  const buttonNode = (() => {
    if (variant === 'auth-mobile') {
      return (
        <button
          type="button"
          onClick={handleClick}
          aria-label={isFullscreen ? 'Sair da tela cheia' : 'Ativar tela cheia'}
          title={isFullscreen ? 'Sair da Tela Cheia' : 'Tela Cheia'}
          className="min-w-[38px] min-h-[38px] rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white flex items-center justify-center cursor-pointer"
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4 text-sky-300" />
          ) : (
            <Maximize2 className="w-4 h-4 text-white" />
          )}
        </button>
      );
    }

    if (variant === 'topbar') {
      return (
        <button
          type="button"
          onClick={handleClick}
          aria-label={isFullscreen ? 'Sair da tela cheia' : 'Ativar tela cheia'}
          title={isFullscreen ? 'Sair da Tela Cheia' : 'Tela Cheia'}
          className="min-w-[38px] min-h-[38px] rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
        >
          {isFullscreen ? (
            <Minimize2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          ) : (
            <Maximize2 className="w-4 h-4" />
          )}
        </button>
      );
    }

    if (variant === 'auth') {
      return (
        <button
          type="button"
          onClick={handleClick}
          aria-label={isFullscreen ? 'Sair da tela cheia' : 'Ativar tela cheia'}
          className="min-h-[40px] px-3 py-2 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800 flex items-center gap-1.5 shadow-xs cursor-pointer"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Sair Tela Cheia</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
              <span>Tela Cheia</span>
            </>
          )}
        </button>
      );
    }

    if (variant === 'card') {
      return (
        <button
          type="button"
          onClick={handleClick}
          className="w-full min-h-[42px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
        >
          {isFullscreen ? (
            <>
              <Minimize2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Sair da Tela Cheia</span>
            </>
          ) : (
            <>
              <Maximize2 className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <span>Ativar Modo Tela Cheia</span>
            </>
          )}
        </button>
      );
    }

    return (
      <button
        type="button"
        onClick={handleClick}
        className="w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer"
      >
        {isFullscreen ? (
          <>
            <Minimize2 className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Sair da Tela Cheia</span>
          </>
        ) : (
          <>
            <Maximize2 className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Ativar Tela Cheia</span>
          </>
        )}
      </button>
    );
  })();

  return (
    <>
      {buttonNode}

      {fallbackMessage && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                Modo Tela Cheia
              </h3>
              <button
                type="button"
                onClick={() => setFallbackMessage(null)}
                className="w-8 h-8 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center text-slate-500 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {fallbackMessage}
            </p>
            <button
              type="button"
              onClick={() => setFallbackMessage(null)}
              className="w-full min-h-[38px] rounded-xl bg-blue-900 dark:bg-sky-600 text-white text-xs font-semibold cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      )}
    </>
  );
};
