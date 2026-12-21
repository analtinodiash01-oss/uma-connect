import {
  Shift,
  SnackCategory,
  UserWallpaperPreference,
  WallpaperPresetId,
} from '../types';

export interface FaculdadeUMA {
  faculdade: string;
  cursos: string[];
}

export const FACULDADES_UMA: FaculdadeUMA[] = [
  {
    faculdade: 'Faculdade de Ciências da Saúde',
    cursos: [
      'Análises Clínicas e Saúde Pública',
      'Biologia',
      'Cardiopneumologia',
      'Educação Física e Desporto (Ciências do Desporto e Educação Física)',
      'Enfermagem',
      'Fisioterapia',
      'Psicologia',
    ],
  },
  {
    faculdade: 'Faculdade de Engenharia e Arquitetura',
    cursos: [
      'Arquitetura e Urbanismo',
      'Engenharia Agro-Pecuária',
      'Engenharia Civil',
      'Engenharia do Ambiente',
      'Engenharia Industrial e Sistemas Elétricos',
      'Engenharia Informática',
      'Engenharia Mecatrónica',
    ],
  },
  {
    faculdade: 'Faculdade de Ciências Jurídicas e Sociais',
    cursos: [
      'Ambiente e Gestão do Território',
      'Direito',
      'Economia',
      'Gestão e Administração de Empresas',
      'Língua Portuguesa e Comunicação',
      'Turismo, Gestão Hoteleira e Animação',
    ],
  },
  {
    faculdade: 'Faculdade de Teologia',
    cursos: ['Teologia'],
  },
];

export const CURSOS_UMA = FACULDADES_UMA.flatMap((f) => f.cursos);

export const ANOS_UMA = ['1.º Ano', '2.º Ano', '3.º Ano', '4.º Ano', '5.º Ano'];

export const TURNOS_UMA: Shift[] = ['Manhã', 'Tarde', 'Noite'];

export const EDIFICIOS_UMA = [
  'Edifício M',
  'Edifício I',
  'Edifício U',
  'Edifício T',
];

export const CAMPUS_HERO_IMAGE = '/src/assets/images/uma_campus_hero_1796993321058.jpg';

export const CATEGORY_FALLBACK_IMAGE: Record<SnackCategory, string> = {
  Gelados: '/src/assets/images/snack_gelado_mucua_1796993319389.jpg',
  Rissóis: '/src/assets/images/snack_rissois_camarao_1796993319660.jpg',
  Bolinhos: '/src/assets/images/snack_bolinhos_caseiros_1796993319640.jpg',
  Doces: '/src/assets/images/snack_doces_cocada_1796993319953.jpg',
};

export interface WallpaperPresetOption {
  id: Exclude<WallpaperPresetId, 'custom'>;
  name: string;
  subtitle: string;
  previewStyle: string;
  imageUrl?: string;
  isDark?: boolean;
}

export const CAMPUS_WALLPAPERS: WallpaperPresetOption[] = [
  {
    id: 'campus-luanda',
    name: 'Campus UMA Luanda',
    subtitle: 'Fotografia arquitetónica do pátio',
    previewStyle: 'linear-gradient(135deg, #DBEAFE 0%, #EFF6FF 50%, #E2E8F0 100%)',
    imageUrl: CAMPUS_HERO_IMAGE,
  },
  {
    id: 'oceano-atlantico',
    name: 'Baía de Luanda',
    subtitle: 'Degradê azul-celeste suave',
    previewStyle:
      'radial-gradient(circle at 15% 20%, rgba(14, 165, 233, 0.22), transparent 45%), radial-gradient(circle at 85% 75%, rgba(30, 58, 138, 0.16), transparent 50%), linear-gradient(135deg, #E0F2FE 0%, #F8FAFC 55%, #DBEAFE 100%)',
  },
  {
    id: 'biblioteca-serena',
    name: 'Biblioteca Central',
    subtitle: 'Tons académicos neutros e índigo',
    previewStyle:
      'radial-gradient(circle at 80% 15%, rgba(99, 102, 241, 0.16), transparent 45%), linear-gradient(160deg, #EEF2FF 0%, #F8FAFC 52%, #E2E8F0 100%)',
  },
  {
    id: 'jardim-campus',
    name: 'Pátio das Palmeiras',
    subtitle: 'Verde-esmeralda e luz matinal',
    previewStyle:
      'radial-gradient(circle at 20% 80%, rgba(16, 185, 129, 0.18), transparent 48%), radial-gradient(circle at 85% 20%, rgba(2, 132, 199, 0.15), transparent 45%), linear-gradient(135deg, #ECFDF5 0%, #F0F9FF 55%, #F8FAFC 100%)',
  },
  {
    id: 'noite-metodista',
    name: 'Turno da Noite',
    subtitle: 'Azul-marinho profundo institucional',
    previewStyle:
      'radial-gradient(circle at 20% 20%, rgba(2, 132, 199, 0.28), transparent 48%), linear-gradient(135deg, #0F172A 0%, #1E3A8A 58%, #0C4A6E 100%)',
    isDark: true,
  },
];

export const DEFAULT_WALLPAPER_PREF: UserWallpaperPreference = {
  presetId: 'campus-luanda',
};

export function formatKz(amount: number): string {
  return `${amount.toLocaleString('pt-PT')} Kz`;
}

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 0) return 'UM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function generateStudentInviteCode(studentNumber: string): string {
  const clean = studentNumber.replace(/\D/g, '');
  const suffix = clean.slice(-4).padStart(4, '0');
  return `UMA-${suffix}`;
}
