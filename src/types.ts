export type Shift = 'Manhã' | 'Tarde' | 'Noite';

export type VerificationStatus = 'Verificado UMA' | 'Aguardando Verificação' | 'Rejeitado';

export type NavTab = 'feed' | 'marketplace' | 'messages' | 'profile';

export type PostCategory = 'Geral' | 'Aviso de Aula' | 'Achados & Perdidos' | 'Evento';

export type SnackCategory = 'Gelados' | 'Rissóis' | 'Bolinhos' | 'Doces';

export type SnackAvailability = 'Disponível agora' | 'Poucas unidades' | 'Esgotado';

export interface StudentUser {
  id: string;
  firstName: string;
  lastName: string;
  studentNumber: string;
  course: string;
  year: string;
  turma: string;
  room: string;
  shift: Shift;
  building: string;
  verificationStatus: VerificationStatus;
  verificationMethod?: 'comprovativo' | 'convite';
  documentName?: string;
  inviteCode?: string;
  personalInviteCode?: string;
  avatarColor: string;
  avatarUrl?: string;
}

export interface RegisteredAccount {
  user: StudentUser;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
}

export interface PostComment {
  id: string;
  authorId: string;
  authorName: string;
  authorCourse: string;
  authorVerified: boolean;
  authorAvatarColor: string;
  content: string;
  createdAt: string;
}

export interface CampusPost {
  id: string;
  authorId: string;
  authorName: string;
  authorCourse: string;
  authorYear: string;
  authorShift: Shift;
  authorBuilding: string;
  authorVerified: boolean;
  authorAvatarColor: string;
  category: PostCategory;
  content: string;
  createdAt: string;
  likes: number;
  likedByMe: boolean;
  comments: PostComment[];
}

export interface SnackItem {
  id: string;
  sellerId: string;
  sellerName: string;
  sellerCourse: string;
  sellerVerified: boolean;
  sellerAvatarColor: string;
  name: string;
  priceKz: number;
  category: SnackCategory;
  deliveryLocation: string;
  shift: Shift;
  availability: SnackAvailability;
  imageUrl?: string;
  description: string;
}

export type GroupType = 'Estudo' | 'Turma' | 'Projeto' | 'Comunidade';

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName?: string;
  text: string;
  timestamp: string;
}

export interface ChatConversation {
  id: string;
  peerId: string;
  peerName: string;
  peerCourse: string;
  peerShift: Shift;
  peerBuilding: string;
  peerVerified: boolean;
  peerAvatarColor: string;
  isOnline: boolean;
  unreadCount: number;
  messages: ChatMessage[];
  isGroup?: boolean;
  groupType?: GroupType;
  groupDescription?: string;
  memberNames?: string[];
  memberIds?: string[];
}

export interface CreateGroupInput {
  name: string;
  groupType: GroupType;
  course: string;
  shift: Shift;
  building: string;
  description: string;
  selectedMembers: StudentUser[];
}

export interface VerificationRequest {
  id: string;
  studentId: string;
  fullName: string;
  studentNumber: string;
  course: string;
  year: string;
  turma: string;
  room: string;
  shift: Shift;
  building: string;
  documentName: string;
  documentPreviewUrl?: string;
  submittedAt: string;
  status: 'Pendente' | 'Aprovado' | 'Rejeitado';
}

export type WallpaperPresetId =
  | 'campus-luanda'
  | 'oceano-atlantico'
  | 'biblioteca-serena'
  | 'jardim-campus'
  | 'noite-metodista'
  | 'custom';

export type ThemeMode = 'light' | 'dark';

export interface UserWallpaperPreference {
  presetId: WallpaperPresetId;
  customImageUrl?: string;
  customImageName?: string;
}
