import React, { useRef, useState } from 'react';
import { Check, ImagePlus, Moon, RotateCcw, Sparkles, Sun, X } from 'lucide-react';
import { CAMPUS_WALLPAPERS, DEFAULT_WALLPAPER_PREF } from '../data/campusData';
import { ThemeMode, UserWallpaperPreference, WallpaperPresetId } from '../types';

interface WallpaperControlsProps {
  preference: UserWallpaperPreference;
  themeMode: ThemeMode;
  studentName: string;
  onUpdatePreference: (next: UserWallpaperPreference) => void;
  onChangeThemeMode: (mode: ThemeMode) => void;
}

function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Erro ao ler imagem'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato de imagem inválido'));
      img.onload = () => {
        const maxDim = 1440;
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
        resolve(canvas.toDataURL('image/jpeg', 0.8));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const WallpaperControls: React.FC<WallpaperControlsProps> = ({
  preference,
  themeMode,
  studentName,
  onUpdatePreference,
  onChangeThemeMode,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadError, setUploadError] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSelectPreset = (presetId: Exclude<WallpaperPresetId, 'custom'>) => {
    setUploadError('');
    onUpdatePreference({
      ...preference,
      presetId,
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setUploadError('Seleciona um ficheiro de imagem (JPG, PNG ou WebP).');
      return;
    }

    setIsProcessing(true);
    setUploadError('');
    try {
      const compressedUrl = await compressImageToDataUrl(file);
      onUpdatePreference({
        presetId: 'custom',
        customImageUrl: compressedUrl,
        customImageName: file.name,
      });
    } catch {
      setUploadError('Não foi possível carregar essa imagem. Tenta outro ficheiro.');
    } finally {
      setIsProcessing(false);
      e.target.value = '';
    }
  };

  const handleSelectExistingCustom = () => {
    if (!preference.customImageUrl) return;
    onUpdatePreference({
      ...preference,
      presetId: 'custom',
    });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Personalização exclusiva da conta de{' '}
            <strong className="text-slate-800 dark:text-slate-200">{studentName}</strong>.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            onUpdatePreference(DEFAULT_WALLPAPER_PREF);
            onChangeThemeMode('light');
          }}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white self-start sm:self-auto cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          Repor padrão
        </button>
      </div>

      {/* Light / Dark Mode Switcher */}
      <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            Modo de Fundo (Claro ou Escuro)
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
            Alterna os cartões e o ambiente do campus entre modo claro e modo escuro.
          </p>
        </div>

        <div
          className="grid grid-cols-2 gap-1 p-1 bg-slate-200/80 dark:bg-slate-900 rounded-xl shrink-0"
          role="group"
          aria-label="Escolher fundo claro ou escuro"
        >
          <button
            type="button"
            onClick={() => onChangeThemeMode('light')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              themeMode === 'light'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sun className="w-3.5 h-3.5 text-amber-500" />
            Fundo Claro
          </button>
          <button
            type="button"
            onClick={() => onChangeThemeMode('dark')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
              themeMode === 'dark'
                ? 'bg-blue-900 text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Moon className="w-3.5 h-3.5 text-sky-400" />
            Fundo Escuro
          </button>
        </div>
      </div>

      {/* Upload Custom Static Background */}
      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileChange}
          className="sr-only"
          aria-label="Carregar imagem de fundo personalizada"
        />
        <button
          type="button"
          disabled={isProcessing}
          onClick={() => fileInputRef.current?.click()}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-blue-900 hover:bg-slate-900 dark:bg-sky-600 dark:hover:bg-sky-700 disabled:bg-slate-300 text-white text-xs sm:text-sm font-semibold flex items-center gap-2 transition-colors cursor-pointer"
        >
          <ImagePlus className="w-4 h-4" />
          {isProcessing ? 'A processar imagem...' : 'Carregar minha foto de fundo'}
        </button>

        {preference.customImageUrl && (
          <button
            type="button"
            onClick={handleSelectExistingCustom}
            className={`min-h-[44px] px-3.5 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer ${
              preference.presetId === 'custom'
                ? 'border-sky-600 bg-sky-50 dark:bg-sky-950/60 text-sky-900 dark:text-sky-200'
                : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-slate-300'
            }`}
          >
            <img
              src={preference.customImageUrl}
              alt="Fundo carregado"
              className="w-6 h-6 rounded-md object-cover border border-slate-200 dark:border-slate-700"
            />
            <span className="max-w-[140px] truncate">
              {preference.customImageName || 'Minha imagem'}
            </span>
            {preference.presetId === 'custom' && (
              <Check className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
            )}
          </button>
        )}
      </div>

      {uploadError && (
        <p className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl px-3 py-2">
          {uploadError}
        </p>
      )}

      {/* Curated Static Presets */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {CAMPUS_WALLPAPERS.map((wp) => {
          const isSelected = preference.presetId === wp.id;
          return (
            <button
              key={wp.id}
              type="button"
              onClick={() => handleSelectPreset(wp.id)}
              className={`group rounded-2xl border text-left overflow-hidden transition-all cursor-pointer ${
                isSelected
                  ? 'border-sky-600 ring-2 ring-sky-600/20'
                  : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <div
                className="h-20 relative overflow-hidden"
                style={{ background: wp.previewStyle }}
              >
                {wp.imageUrl && (
                  <img
                    src={wp.imageUrl}
                    alt={wp.name}
                    referrerPolicy="no-referrer"
                    className="absolute inset-0 w-full h-full object-cover opacity-65"
                  />
                )}
                {isSelected && (
                  <span className="absolute top-2 right-2 w-6 h-6 rounded-full bg-sky-600 text-white flex items-center justify-center shadow-xs">
                    <Check className="w-3.5 h-3.5" />
                  </span>
                )}
              </div>
              <div className="p-2.5 bg-white dark:bg-slate-800">
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {wp.name}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                  {wp.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

interface WallpaperModalProps {
  isOpen: boolean;
  onClose: () => void;
  preference: UserWallpaperPreference;
  themeMode: ThemeMode;
  studentName: string;
  onUpdatePreference: (next: UserWallpaperPreference) => void;
  onChangeThemeMode: (mode: ThemeMode) => void;
}

export const WallpaperModal: React.FC<WallpaperModalProps> = ({
  isOpen,
  onClose,
  preference,
  themeMode,
  studentName,
  onUpdatePreference,
  onChangeThemeMode,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-wallpaper-title"
    >
      <div className="w-full sm:max-w-xl bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl">
        <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

        <div className="flex items-center justify-between gap-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-sky-50 dark:bg-sky-950 text-sky-700 dark:text-sky-400 flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2
                id="modal-wallpaper-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
              >
                Aparência e Fundo do Campus
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Escolhe entre fundo claro ou escuro, imagem do campus ou foto própria.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <WallpaperControls
          preference={preference}
          themeMode={themeMode}
          studentName={studentName}
          onUpdatePreference={onUpdatePreference}
          onChangeThemeMode={onChangeThemeMode}
        />

        <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 dark:bg-sky-600 dark:hover:bg-sky-700 text-white text-sm font-semibold cursor-pointer"
          >
            Concluir
          </button>
        </div>
      </div>
    </div>
  );
};
