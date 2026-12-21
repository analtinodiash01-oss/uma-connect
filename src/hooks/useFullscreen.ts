import { useCallback, useEffect, useState } from 'react';

interface WebkitDocument extends Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void> | void;
  webkitFullscreenEnabled?: boolean;
}

interface WebkitHTMLElement extends HTMLElement {
  webkitRequestFullscreen?: () => Promise<void> | void;
}

function getFullscreenElement(): Element | null {
  if (typeof document === 'undefined') return null;
  const doc = document as WebkitDocument;
  return document.fullscreenElement || doc.webkitFullscreenElement || null;
}

export function useFullscreen() {
  const [isFullscreen, setIsFullscreen] = useState<boolean>(() => Boolean(getFullscreenElement()));

  const isSupported =
    typeof document !== 'undefined' &&
    Boolean(
      document.documentElement.requestFullscreen ||
        (document.documentElement as WebkitHTMLElement).webkitRequestFullscreen,
    );

  useEffect(() => {
    const handleChange = () => {
      setIsFullscreen(Boolean(getFullscreenElement()));
    };

    document.addEventListener('fullscreenchange', handleChange);
    document.addEventListener('webkitfullscreenchange', handleChange);

    return () => {
      document.removeEventListener('fullscreenchange', handleChange);
      document.removeEventListener('webkitfullscreenchange', handleChange);
    };
  }, []);

  const toggleFullscreen = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    if (typeof document === 'undefined') return { ok: false };

    const doc = document as WebkitDocument;
    const root = document.documentElement as WebkitHTMLElement;

    try {
      if (getFullscreenElement()) {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        } else if (doc.webkitExitFullscreen) {
          await doc.webkitExitFullscreen();
        }
        return { ok: true };
      }

      if (root.requestFullscreen) {
        await root.requestFullscreen();
        return { ok: true };
      }

      if (root.webkitRequestFullscreen) {
        await root.webkitRequestFullscreen();
        return { ok: true };
      }

      return {
        ok: false,
        error:
          'Este navegador não permite Tela Cheia diretamente no separador. Podes adicionar o UMA Connect ao ecrã inicial ou usar F11 no computador.',
      };
    } catch {
      return {
        ok: false,
        error:
          'Não foi possível ativar a Tela Cheia automática neste contexto. No PC usa F11 (ou Cmd+Ctrl+F no Mac), e no telemóvel adiciona o app ao Ecrã Principal.',
      };
    }
  }, []);

  return {
    isFullscreen,
    isSupported,
    toggleFullscreen,
  };
}
