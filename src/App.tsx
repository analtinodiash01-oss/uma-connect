import { avatarStyle, registerAvatars } from './utils/avatar';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BadgeCheck,
  Clock,
  GraduationCap,
  Home,
  Image as ImageIcon,
  LogOut,
  MessageCircle,
  Moon,
  ShoppingBag,
  Sun,
  User,
} from 'lucide-react';
import { AuthScreen } from './components/AuthScreen';
import { CampusFeed } from './components/CampusFeed';
import { ChatView } from './components/ChatView';
import { FullscreenButton } from './components/FullscreenButton';
import { PWAInstallButton } from './components/InstallAppWidgetButton';
import { Marketplace } from './components/Marketplace';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProfileView } from './components/ProfileView';
import { WallpaperModal } from './components/WallpaperSelector';
import {
  CAMPUS_WALLPAPERS,
  DEFAULT_WALLPAPER_PREF,
  formatKz,
  getInitials,
} from './data/campusData';
import { supabase } from './lib/supabase';
import {
  CampusPost,
  ChatConversation,
  ChatMessage,
  CreateGroupInput,
  NavTab,
  PostCategory,
  RegisteredAccount,
  SnackAvailability,
  SnackItem,
  StudentUser,
  ThemeMode,
  UserWallpaperPreference,
  VerificationRequest,
  VerificationStatus,
} from './types';

const STORAGE_KEY = 'uma_connect_db_v1';
const MODERATION_SESSION_KEY = 'uma_connect_moderation_unlocked';
const CENTRAL_MODERATOR_STUDENT_NUMBER = '287175';

function ensureUuid(value?: string): string {
  const uuidRegex =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  if (value && uuidRegex.test(value)) return value;
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === 'x' ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

interface SupabaseAccountRow {
  student_number: string;
  user_id: string;
  user_data: StudentUser;
  password_salt?: string;
  password_hash?: string;
  created_at: string;
}

interface SupabaseVerificationRow {
  id: string;
  student_id: string;
  request_data: VerificationRequest;
  status: VerificationRequest['status'];
  created_at: string;
}

interface SupabaseConversationRow {
  id: string;
  is_group: boolean;
  participant_ids: string[];
  conversation_data: Omit<ChatConversation, 'messages'>;
  updated_at: string;
}

interface SupabaseMessageRow {
  id: string;
  conversation_id: string;
  sender_id: string;
  sender_name: string;
  text: string;
  timestamp_label: string;
  created_at: string;
}

interface PersistedState {
  currentUserId: string | null;
  accounts: RegisteredAccount[];
  posts: CampusPost[];
  snacks: SnackItem[];
  conversations: ChatConversation[];
  verificationRequests: VerificationRequest[];
  wallpapersByUser?: Record<string, UserWallpaperPreference>;
  themeByUser?: Record<string, ThemeMode>;
  authThemeMode?: ThemeMode;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (parsed && Array.isArray(parsed.accounts)) {
        return {
          currentUserId: parsed.currentUserId || null,
          accounts: parsed.accounts.map((a) => ({ ...a, passwordSalt: '', passwordHash: '' })),
          posts: Array.isArray(parsed.posts) ? parsed.posts : [],
          snacks: Array.isArray(parsed.snacks) ? parsed.snacks : [],
          conversations: Array.isArray(parsed.conversations) ? parsed.conversations : [],
          verificationRequests: Array.isArray(parsed.verificationRequests)
            ? parsed.verificationRequests.map((r) => ({ ...r, id: ensureUuid(r.id) }))
            : [],
          wallpapersByUser: parsed.wallpapersByUser || {},
          themeByUser: parsed.themeByUser || {},
          authThemeMode: parsed.authThemeMode || 'light',
        };
      }
    }
  } catch {
    // Fallback to clean empty production state
  }
  return {
    currentUserId: null,
    accounts: [],
    posts: [],
    snacks: [],
    conversations: [],
    verificationRequests: [],
    wallpapersByUser: {},
    themeByUser: {},
    authThemeMode: 'light',
  };
}

export default function App() {
  const [initial] = useState<PersistedState>(() => loadInitialState());
  const [accounts, setAccounts] = useState<RegisteredAccount[]>(initial.accounts);
  const [currentUserId, setCurrentUserId] = useState<string | null>(initial.currentUserId);
  const [activeTab, setActiveTab] = useState<NavTab>(() => {
    if (typeof window === 'undefined') return 'feed';
    const tabParam = new URLSearchParams(window.location.search).get('tab');
    if (
      tabParam === 'feed' ||
      tabParam === 'marketplace' ||
      tabParam === 'messages' ||
      tabParam === 'profile'
    ) {
      return tabParam;
    }
    return 'feed';
  });

  const [posts, setPosts] = useState<CampusPost[]>(initial.posts);
  const [snacks, setSnacks] = useState<SnackItem[]>(initial.snacks);
  const [conversations, setConversations] = useState<ChatConversation[]>(initial.conversations);
  const [verificationRequests, setVerificationRequests] = useState<VerificationRequest[]>(
    initial.verificationRequests,
  );
  const [wallpapersByUser, setWallpapersByUser] = useState<Record<string, UserWallpaperPreference>>(
    initial.wallpapersByUser || {},
  );
  const [themeByUser, setThemeByUser] = useState<Record<string, ThemeMode>>(
    initial.themeByUser || {},
  );
  const [authThemeMode, setAuthThemeMode] = useState<ThemeMode>(
    initial.authThemeMode || 'light',
  );

  const [adminToken, setAdminToken] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    return window.sessionStorage.getItem(MODERATION_SESSION_KEY) === 'true'
      ? 'supabase-rpc-session'
      : null;
  });

  const [activeConversationId, setActiveConversationId] = useState<string | null>(
    initial.conversations[0]?.id || null,
  );
  const [chatDraft, setChatDraft] = useState('');
  const [createGroupModalOpen, setCreateGroupModalOpen] = useState(false);
  const [wallpaperModalOpen, setWallpaperModalOpen] = useState(false);

  const currentUser = useMemo(
    () => accounts.find((acc) => acc.user.id === currentUserId)?.user || null,
    [accounts, currentUserId],
  );

  const isCentralModerator =
    currentUser?.studentNumber === CENTRAL_MODERATOR_STUDENT_NUMBER;

  const visibleVerificationRequests = useMemo(
    () => (isCentralModerator ? verificationRequests : []),
    [isCentralModerator, verificationRequests],
  );

  registerAvatars(accounts.map((acc) => acc.user));

  const registeredPeers = useMemo(
    () =>
      accounts
        .map((acc) => acc.user)
        .filter((u) => u.id !== currentUser?.id),
    [accounts, currentUser?.id],
  );

  const activeThemeMode: ThemeMode = currentUser
    ? themeByUser[currentUser.id] || 'light'
    : authThemeMode;

  useEffect(() => {
    document.documentElement.classList.toggle('dark', activeThemeMode === 'dark');
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', activeThemeMode === 'dark' ? '#020617' : '#0F172A');
    }
  }, [activeThemeMode]);

  useEffect(() => {
    try {
      const stateToSave: PersistedState = {
        currentUserId,
        accounts,
        posts,
        snacks,
        conversations,
        verificationRequests,
        wallpapersByUser,
        themeByUser,
        authThemeMode,
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stateToSave));
    } catch {
      // Ignore storage quota issues
    }
  }, [
    currentUserId,
    accounts,
    posts,
    snacks,
    conversations,
    verificationRequests,
    wallpapersByUser,
    themeByUser,
    authThemeMode,
  ]);

  const applyRemoteAccountsList = useCallback((remoteAccounts: RegisteredAccount[]) => {
    const verificationByStudent = new Map<string, VerificationStatus>();

    setAccounts((prev) => {
      const byStudent = new Map<string, RegisteredAccount>();
      for (const remote of remoteAccounts) {
        byStudent.set(remote.user.studentNumber, remote);
      }
      for (const local of prev) {
        if (!byStudent.has(local.user.studentNumber)) {
          byStudent.set(local.user.studentNumber, local);
        }
      }

      const merged = Array.from(byStudent.values());
      for (const acc of merged) {
        verificationByStudent.set(acc.user.id, acc.user.verificationStatus);
      }
      return merged;
    });

    setPosts((prev) =>
      prev.map((p) => {
        const status = verificationByStudent.get(p.authorId);
        return status ? { ...p, authorVerified: status === 'Verificado UMA' } : p;
      }),
    );

    setSnacks((prev) =>
      prev.map((s) => {
        const status = verificationByStudent.get(s.sellerId);
        return status ? { ...s, sellerVerified: status === 'Verificado UMA' } : s;
      }),
    );

    setConversations((prev) =>
      prev.map((c) => {
        if (c.isGroup) return c;
        const status = verificationByStudent.get(c.peerId);
        return status ? { ...c, peerVerified: status === 'Verificado UMA' } : c;
      }),
    );
  }, []);

  // Publicações, gostos, comentários e lanches partilhados entre todos os utilizadores
  const fetchRemoteFeed = useCallback(async () => {
    const timeAgo = (iso: string) => {
      const minutes = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
      if (minutes < 1) return 'agora mesmo';
      if (minutes < 60) return `há ${minutes} min`;
      const hours = Math.floor(minutes / 60);
      if (hours < 24) return `há ${hours} h`;
      return `há ${Math.floor(hours / 24)} d`;
    };
    const isVerified = (id: string, fallback: boolean) => {
      const acc = accountsRef.current.find((a) => a.user.id === id);
      return acc ? acc.user.verificationStatus === 'Verificado UMA' : fallback;
    };

    try {
      const [postsRes, likesRes, commentsRes, snacksRes] = await Promise.all([
        supabase.from('uma_feed_posts').select('id, data, created_at').order('created_at', { ascending: false }),
        supabase.from('uma_feed_likes').select('post_id, user_id'),
        supabase.from('uma_feed_comments').select('id, post_id, data, created_at').order('created_at', { ascending: true }),
        supabase.from('uma_feed_snacks').select('id, data, created_at').order('created_at', { ascending: false }),
      ]);

      if (!postsRes.error && !likesRes.error && !commentsRes.error) {
        const likes = likesRes.data ?? [];
        const comments = commentsRes.data ?? [];
        setPosts(
          (postsRes.data ?? []).map((row: any) => ({
            ...row.data,
            id: row.id,
            createdAt: timeAgo(row.created_at),
            authorVerified: isVerified(row.data.authorId, !!row.data.authorVerified),
            likes: likes.filter((l: any) => l.post_id === row.id).length,
            likedByMe: likes.some((l: any) => l.post_id === row.id && l.user_id === currentUserId),
            comments: comments
              .filter((c: any) => c.post_id === row.id)
              .map((c: any) => ({
                ...c.data,
                id: c.id,
                createdAt: timeAgo(c.created_at),
                authorVerified: isVerified(c.data.authorId, !!c.data.authorVerified),
              })),
          })),
        );
      }

      if (!snacksRes.error) {
        setSnacks(
          (snacksRes.data ?? []).map((row: any) => ({
            ...row.data,
            id: row.id,
            sellerVerified: isVerified(row.data.sellerId, !!row.data.sellerVerified),
          })),
        );
      }
    } catch {
      // Ignora falhas de rede temporárias
    }
  }, [currentUserId]);

  const fetchLatestRemoteData = useCallback(async () => {
    try {
      const [{ data: accRows }, { data: reqRows }] = await Promise.all([
        supabase
          .from('uma_accounts')
          .select('student_number, user_id, user_data, created_at')
          .order('created_at', { ascending: false }),
        supabase
          .from('uma_verification_requests')
          .select('id, student_id, request_data, status, created_at')
          .order('created_at', { ascending: false }),
      ]);

      const remoteAccList: RegisteredAccount[] = accRows
        ? (accRows as SupabaseAccountRow[]).map((row) => ({
            user: row.user_data,
            passwordSalt: '',
            passwordHash: '',
            createdAt: row.created_at,
          }))
        : [];

      if (remoteAccList.length > 0) {
        applyRemoteAccountsList(remoteAccList);
      }

      const byId = new Map<string, VerificationRequest>();
      if (reqRows) {
        for (const row of reqRows as SupabaseVerificationRow[]) {
          const safeRowId = ensureUuid(row.id);
          const mergedReq: VerificationRequest = {
            ...(row.request_data || {}),
            id: safeRowId,
            studentId: row.request_data?.studentId || row.student_id,
            status: row.status || row.request_data?.status || 'Pendente',
          } as VerificationRequest;
          byId.set(safeRowId, mergedReq);
        }
      }

      for (const acc of remoteAccList) {
        const existsForStudent = Array.from(byId.values()).some(
          (r) => r.studentId === acc.user.id || r.studentNumber === acc.user.studentNumber,
        );
        if (!existsForStudent) {
          const fallbackReq: VerificationRequest = {
            id: ensureUuid(),
            studentId: acc.user.id,
            fullName: `${acc.user.firstName} ${acc.user.lastName}`,
            studentNumber: acc.user.studentNumber,
            course: acc.user.course,
            year: acc.user.year,
            turma: acc.user.turma,
            room: acc.user.room,
            shift: acc.user.shift,
            building: acc.user.building,
            documentName: 'Comprovativo_UMA.pdf',
            submittedAt: new Date(acc.createdAt || Date.now()).toLocaleDateString('pt-PT', {
              day: '2-digit',
              month: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
            }),
            status: acc.user.verificationStatus === 'Verificado UMA' ? 'Verificado UMA' : 'Pendente',
          };
          byId.set(fallbackReq.id, fallbackReq);
        }
      }

      setVerificationRequests((prev) => {
        const prevByStudent = new Map<string, VerificationRequest>();
        for (const item of prev) {
          prevByStudent.set(item.studentId || item.studentNumber, {
            ...item,
            id: ensureUuid(item.id),
          });
        }
        return Array.from(byId.values()).map((remoteItem) => {
          const localMatch = prevByStudent.get(remoteItem.studentId || remoteItem.studentNumber);
          return localMatch && ensureUuid(localMatch.id) === remoteItem.id
            ? { ...remoteItem, id: ensureUuid(localMatch.id) }
            : remoteItem;
        });
      });
    } catch {
      // Mantém estado local em modo offline
    }
  }, [applyRemoteAccountsList]);

  // Refs evitam recriar a função (e a subscrição) sempre que as contas mudam
  const accountsRef = useRef(accounts);
  accountsRef.current = accounts;
  const activeConversationIdRef = useRef(activeConversationId);
  activeConversationIdRef.current = activeConversationId;

  const fetchRemoteConversations = useCallback(async () => {
    if (!currentUserId) return;
    try {
      const { data: convRows } = await supabase
        .from('uma_conversations')
        .select('id, is_group, participant_ids, conversation_data, updated_at')
        .contains('participant_ids', [currentUserId])
        .order('updated_at', { ascending: false });

      if (!convRows || convRows.length === 0) return;

      const typedConvs = convRows as SupabaseConversationRow[];
      const convIds = typedConvs.map((c) => c.id);

      const { data: msgRows } = await supabase
        .from('uma_messages')
        .select('id, conversation_id, sender_id, sender_name, text, timestamp_label, created_at')
        .in('conversation_id', convIds)
        .order('created_at', { ascending: true });

      const msgsByConv = new Map<string, ChatMessage[]>();
      if (msgRows) {
        for (const m of msgRows as SupabaseMessageRow[]) {
          const list = msgsByConv.get(m.conversation_id) || [];
          list.push({
            id: m.id,
            senderId: m.sender_id,
            senderName: m.sender_name,
            text: m.text,
            timestamp: m.timestamp_label,
          });
          msgsByConv.set(m.conversation_id, list);
        }
      }

      setConversations((prev) => {
        const prevMap = new Map(prev.map((c) => [c.id, c]));
        return typedConvs.map((row) => {
          const existing = prevMap.get(row.id);
          const remoteMsgs = msgsByConv.get(row.id) || [];
          const base = row.conversation_data;

          let peerId = base.peerId;
          let peerName = base.peerName;
          let peerCourse = base.peerCourse;
          let peerShift = base.peerShift;
          let peerBuilding = base.peerBuilding;
          let peerVerified = base.peerVerified;
          let peerAvatarColor = base.peerAvatarColor;

          if (!row.is_group) {
            const otherId = row.participant_ids.find((pid) => pid !== currentUserId);
            if (otherId) {
              peerId = otherId;
              const otherAcc = accountsRef.current.find((a) => a.user.id === otherId)?.user;
              if (otherAcc) {
                peerName = `${otherAcc.firstName} ${otherAcc.lastName}`;
                peerCourse = otherAcc.course;
                peerShift = otherAcc.shift;
                peerBuilding = otherAcc.building;
                peerVerified = otherAcc.verificationStatus === 'Verificado UMA';
                peerAvatarColor = otherAcc.avatarColor;
              }
            }
          }

          const prevCount = existing?.messages.length || 0;
          const lastMsg = remoteMsgs[remoteMsgs.length - 1];
          const hasNewIncoming =
            remoteMsgs.length > prevCount &&
            lastMsg &&
            lastMsg.senderId !== currentUserId &&
            activeConversationIdRef.current !== row.id;

          return {
            ...base,
            id: row.id,
            isGroup: row.is_group,
            peerId,
            peerName,
            peerCourse,
            peerShift,
            peerBuilding,
            peerVerified,
            peerAvatarColor,
            messages: remoteMsgs,
            unreadCount: hasNewIncoming
              ? (existing?.unreadCount || 0) + (remoteMsgs.length - prevCount)
              : existing?.unreadCount || 0,
          };
        });
      });
    } catch {
      // Ignora falhas de rede temporárias
    }
  }, [currentUserId]);

  useEffect(() => {
    void fetchLatestRemoteData();
    void fetchRemoteConversations();
    void fetchRemoteFeed();

    const channel = supabase
      .channel('uma-connect-realtime-all')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'uma_accounts' },
        () => {
          void fetchLatestRemoteData();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'uma_verification_requests' },
        () => {
          void fetchLatestRemoteData();
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'uma_conversations' },
        () => {
          void fetchRemoteConversations();
        },
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'uma_messages' },
        () => {
          void fetchRemoteConversations();
        },
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'uma_feed_posts' }, () => {
        void fetchRemoteFeed();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'uma_feed_likes' }, () => {
        void fetchRemoteFeed();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'uma_feed_comments' }, () => {
        void fetchRemoteFeed();
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'uma_feed_snacks' }, () => {
        void fetchRemoteFeed();
      })
      .subscribe();

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        void fetchLatestRemoteData();
        void fetchRemoteConversations();
        void fetchRemoteFeed();
      }
    };

    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      void supabase.removeChannel(channel);
    };
  }, [fetchLatestRemoteData, fetchRemoteConversations, fetchRemoteFeed]);

  // Sem sessão válida do Supabase, o utilizador volta ao ecrã de entrada
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (!data.session) setCurrentUserId(null);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') setCurrentUserId(null);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const totalUnreadMessages = useMemo(
    () => conversations.reduce((sum, conv) => sum + conv.unreadCount, 0),
    [conversations],
  );

  const campusGroups = useMemo(
    () => conversations.filter((conv) => Boolean(conv.isGroup)),
    [conversations],
  );

  const authEmail = (studentNumber: string) => `${studentNumber.trim()}@uma-connect.app`;

  const handleAttemptLogin = async (
    studentNumber: string,
    password: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: authEmail(studentNumber),
      password,
    });
    if (signInError) {
      return {
        ok: false,
        error:
          'Número de Estudante ou palavra-passe incorretos. Se a tua conta é anterior à nova segurança, cria-a de novo em "Cadastrar como Estudante UMA".',
      };
    }

    const { data } = await supabase
      .from('uma_accounts')
      .select('student_number, user_id, user_data, created_at')
      .eq('student_number', studentNumber)
      .maybeSingle();

    if (!data) {
      await supabase.auth.signOut();
      return {
        ok: false,
        error: 'Conta não encontrada. Cria a tua conta em "Cadastrar como Estudante UMA".',
      };
    }

    const row = data as SupabaseAccountRow;
    const account: RegisteredAccount = {
      user: row.user_data,
      passwordSalt: '',
      passwordHash: '',
      createdAt: row.created_at,
    };
    setAccounts((prev) => [account, ...prev.filter((a) => a.user.studentNumber !== studentNumber)]);
    setCurrentUserId(account.user.id);
    setActiveTab('feed');
    void fetchLatestRemoteData();
    return { ok: true };
  };

  const handleRegisterAccount = async ({
    user,
    password,
    pendingDocumentName,
    pendingDocumentPreviewUrl,
  }: {
    user: StudentUser;
    password: string;
    pendingDocumentName: string;
    pendingDocumentPreviewUrl?: string;
  }): Promise<{ ok: boolean; error?: string }> => {
    if (accounts.some((acc) => acc.user.studentNumber === user.studentNumber)) {
      return {
        ok: false,
        error: 'Este Número de Estudante já se encontra registado.',
      };
    }

    const { data: existingRemote } = await supabase
      .from('uma_accounts')
      .select('student_number')
      .eq('student_number', user.studentNumber)
      .maybeSingle();

    if (existingRemote) {
      return {
        ok: false,
        error: 'Este Número de Estudante já se encontra registado na plataforma.',
      };
    }

    const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
      email: authEmail(user.studentNumber),
      password,
    });
    if (signUpError || !signUpData.user) {
      const msg = signUpError?.message ?? '';
      return {
        ok: false,
        error: /already|registered/i.test(msg)
          ? 'Este Número de Estudante já se encontra registado na plataforma.'
          : `Não foi possível criar a conta: ${msg || 'tenta novamente.'}`,
      };
    }
    if (!signUpData.session) {
      return {
        ok: false,
        error:
          'A confirmação por e-mail está activa no Supabase. Desactiva "Confirm email" em Authentication → Sign In / Providers → Email.',
      };
    }
    const salt = '';
    const hash = '';
    const createdAt = new Date().toISOString();
    const newAccount: RegisteredAccount = {
      user,
      passwordSalt: salt,
      passwordHash: hash,
      createdAt,
    };

    const safePreview =
      pendingDocumentPreviewUrl && pendingDocumentPreviewUrl.length < 150000
        ? pendingDocumentPreviewUrl
        : undefined;

    const safeStudentId = ensureUuid(user.id);

    const newReq: VerificationRequest = {
      id: ensureUuid(),
      studentId: safeStudentId,
      fullName: `${user.firstName} ${user.lastName}`,
      studentNumber: user.studentNumber,
      course: user.course,
      year: user.year,
      turma: user.turma,
      room: user.room,
      shift: user.shift,
      building: user.building,
      documentName: pendingDocumentName || 'Comprovativo_UMA.pdf',
      documentPreviewUrl: safePreview,
      submittedAt: new Date().toLocaleDateString('pt-PT', {
        day: '2-digit',
        month: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
      }),
      status: 'Pendente',
    };

    const { error: accError } = await supabase.from('uma_accounts').insert({
      student_number: user.studentNumber,
      user_id: user.id,
      user_data: user,
      password_salt: salt,
      password_hash: hash,
      auth_user_id: signUpData.user.id,
      created_at: createdAt,
    });

    if (accError) {
      await supabase.auth.signOut();
      return {
        ok: false,
        error: 'Não foi possível guardar a conta na base de dados online.',
      };
    }

    await supabase.from('uma_verification_requests').upsert(
      {
        id: newReq.id,
        student_id: safeStudentId,
        document_name: newReq.documentName,
        document_preview_url: newReq.documentPreviewUrl || null,
        request_data: newReq,
        status: 'Pendente',
      },
      { onConflict: 'id' },
    );

    setAccounts((prev) => [newAccount, ...prev]);
    setVerificationRequests((prev) => [newReq, ...prev.filter((r) => r.studentId !== user.id)]);
    setCurrentUserId(user.id);
    setActiveTab('feed');
    void fetchLatestRemoteData();
    return { ok: true };
  };

  const handleLogout = () => {
    void supabase.auth.signOut();
    setCurrentUserId(null);
    setAdminToken(null);
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(MODERATION_SESSION_KEY);
    }
  };

  const handleCreatePost = (content: string, category: PostCategory) => {
    if (!currentUser) return;
    const newPost: CampusPost = {
      id: `post-${Date.now()}`,
      authorId: currentUser.id,
      authorName: `${currentUser.firstName} ${currentUser.lastName}`,
      authorCourse: currentUser.course,
      authorYear: currentUser.year,
      authorShift: currentUser.shift,
      authorBuilding: currentUser.building,
      authorVerified: currentUser.verificationStatus === 'Verificado UMA',
      authorAvatarColor: currentUser.avatarColor,
      category,
      content,
      createdAt: 'agora mesmo',
      likes: 0,
      likedByMe: false,
      comments: [],
    };
    setPosts((prev) => [newPost, ...prev]);
    const { comments: _c, likes: _l, likedByMe: _m, createdAt: _t, ...postData } = newPost;
    void saveFeed(
      supabase.from('uma_feed_posts').insert({ id: newPost.id, author_id: newPost.authorId, data: postData }),
    );
  };

  const handleToggleLike = (postId: string) => {
    if (!currentUser) return;
    const alreadyLiked = posts.find((post) => post.id === postId)?.likedByMe;
    void saveFeed(
      alreadyLiked
        ? supabase.from('uma_feed_likes').delete().eq('post_id', postId).eq('user_id', currentUser.id)
        : supabase.from('uma_feed_likes').insert({ post_id: postId, user_id: currentUser.id }),
    );
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        const nextLiked = !post.likedByMe;
        return {
          ...post,
          likedByMe: nextLiked,
          likes: nextLiked ? post.likes + 1 : Math.max(0, post.likes - 1),
        };
      }),
    );
  };

  const handleAddComment = (postId: string, text: string) => {
    if (!currentUser) return;
    const commentId = `c-${Date.now()}`;
    void saveFeed(
      supabase.from('uma_feed_comments').insert({
        id: commentId,
        post_id: postId,
        data: {
          authorId: currentUser.id,
          authorName: `${currentUser.firstName} ${currentUser.lastName}`,
          authorCourse: currentUser.course,
          authorVerified: currentUser.verificationStatus === 'Verificado UMA',
          authorAvatarColor: currentUser.avatarColor,
          content: text,
        },
      }),
    );
    setPosts((prev) =>
      prev.map((post) => {
        if (post.id !== postId) return post;
        return {
          ...post,
          comments: [
            ...post.comments,
            {
              id: commentId,
              authorId: currentUser.id,
              authorName: `${currentUser.firstName} ${currentUser.lastName}`,
              authorCourse: currentUser.course,
              authorVerified: currentUser.verificationStatus === 'Verificado UMA',
              authorAvatarColor: currentUser.avatarColor,
              content: text,
              createdAt: 'agora mesmo',
            },
          ],
        };
      }),
    );
  };

  const handleAddSnack = (
    snackData: Omit<
      SnackItem,
      | 'id'
      | 'sellerId'
      | 'sellerName'
      | 'sellerCourse'
      | 'sellerVerified'
      | 'sellerAvatarColor'
    >,
  ) => {
    if (!currentUser) return;
    const newSnack: SnackItem = {
      ...snackData,
      id: `snack-${Date.now()}`,
      sellerId: currentUser.id,
      sellerName: `${currentUser.firstName} ${currentUser.lastName}`,
      sellerCourse: currentUser.course,
      sellerVerified: currentUser.verificationStatus === 'Verificado UMA',
      sellerAvatarColor: currentUser.avatarColor,
    };
    setSnacks((prev) => [newSnack, ...prev]);
    const { id: _id, ...snackRow } = newSnack;
    void saveFeed(
      supabase.from('uma_feed_snacks').insert({ id: newSnack.id, seller_id: newSnack.sellerId, data: snackRow }),
    );
  };

  const handleUpdateSnackAvailability = (snackId: string, availability: SnackAvailability) => {
    const current = snacks.find((snack) => snack.id === snackId);
    if (current) {
      const { id: _id, ...snackRow } = { ...current, availability };
      void saveFeed(supabase.from('uma_feed_snacks').update({ data: snackRow }).eq('id', snackId));
    }
    setSnacks((prev) =>
      prev.map((snack) => (snack.id === snackId ? { ...snack, availability } : snack)),
    );
  };

  const handleRemoveSnack = (snackId: string) => {
    void saveFeed(supabase.from('uma_feed_snacks').delete().eq('id', snackId));
    setSnacks((prev) => prev.filter((snack) => snack.id !== snackId));
  };

  const saveFeed = async (write: PromiseLike<{ error: { message: string } | null }>) => {
    const { error } = await write;
    if (error) {
      console.error('Erro ao guardar:', error.message);
      window.alert(`Não foi possível guardar: ${error.message}`);
      void fetchRemoteFeed();
    }
  };

  // O Supabase só envia o pedido quando há await; a conversa é gravada antes da mensagem
  const saveChat = async (
    ...writes: (PromiseLike<{ error: { message: string } | null }> | null)[]
  ) => {
    for (const write of writes) {
      if (!write) continue;
      const { error } = await write;
      if (error) {
        console.error('Erro no chat:', error.message);
        window.alert(`A mensagem não foi enviada: ${error.message}`);
        return;
      }
    }
  };

  const openOrCreateDirectConversation = (peer: {
    id: string;
    name: string;
    course: string;
    shift: StudentUser['shift'];
    building: string;
    verified: boolean;
    avatarColor: string;
  }) => {
    if (!currentUser) return;
    const existingConv = conversations.find((c) => !c.isGroup && c.peerId === peer.id);
    if (existingConv) {
      setConversations((prev) =>
        prev.map((c) => (c.id === existingConv.id ? { ...c, unreadCount: 0 } : c)),
      );
      setActiveConversationId(existingConv.id);
      return;
    }

    const sortedPair = [currentUser.id, peer.id].sort().join('__');
    const newConvId = `dm-${sortedPair}`;
    const newConv: ChatConversation = {
      id: newConvId,
      peerId: peer.id,
      peerName: peer.name,
      peerCourse: peer.course,
      peerShift: peer.shift,
      peerBuilding: peer.building,
      peerVerified: peer.verified,
      peerAvatarColor: peer.avatarColor,
      isOnline: true,
      unreadCount: 0,
      messages: [],
    };
    setConversations((prev) => [newConv, ...prev]);
    setActiveConversationId(newConvId);

    const { messages: _omit, ...convMeta } = newConv;
    const convWrite = supabase.from('uma_conversations').upsert(
      {
        id: newConvId,
        is_group: false,
        participant_ids: [currentUser.id, peer.id],
        conversation_data: convMeta,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    );
    void saveChat(convWrite);
  };

  const handleOrderSnack = (snack: SnackItem) => {
    const prefilledOrder = `Olá ${snack.sellerName.split(' ')[0]}! Gostaria de encomendar: ${snack.name} (${formatKz(snack.priceKz)}). Ainda tens disponível no turno da ${snack.shift} (${snack.deliveryLocation})?`;

    openOrCreateDirectConversation({
      id: snack.sellerId,
      name: snack.sellerName,
      course: snack.sellerCourse,
      shift: snack.shift,
      building: snack.deliveryLocation.split('·')[0].trim(),
      verified: snack.sellerVerified,
      avatarColor: snack.sellerAvatarColor,
    });

    setChatDraft(prefilledOrder);
    setActiveTab('messages');
  };

  const handleStartDirectChat = (peer: StudentUser) => {
    openOrCreateDirectConversation({
      id: peer.id,
      name: `${peer.firstName} ${peer.lastName}`,
      course: peer.course,
      shift: peer.shift,
      building: peer.building,
      verified: peer.verificationStatus === 'Verificado UMA',
      avatarColor: peer.avatarColor,
    });
    setActiveTab('messages');
  };

  const handleSelectConversation = (conversationId: string) => {
    setActiveConversationId(conversationId);
    setConversations((prev) =>
      prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c)),
    );
  };

  const handleCreateGroup = (input: CreateGroupInput) => {
    if (!currentUser) return;
    const creatorName = `${currentUser.firstName} ${currentUser.lastName}`;
    const memberNames = [
      creatorName,
      ...input.selectedMembers.map((m) => `${m.firstName} ${m.lastName}`),
    ];
    const memberIds = [currentUser.id, ...input.selectedMembers.map((m) => m.id)];
    const nowTime = new Date().toLocaleTimeString('pt-PT', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const groupId = `conv-grp-${Date.now()}`;
    const initMsgId = `mg-init-${Date.now()}`;
    const initText = `Grupo "${input.name}" criado por ${creatorName}.`;

    const newGroup: ChatConversation = {
      id: groupId,
      peerId: `grp-${Date.now()}`,
      peerName: input.name,
      peerCourse: input.course,
      peerShift: input.shift,
      peerBuilding: input.building,
      peerVerified: true,
      peerAvatarColor: '#1E3A8A',
      isOnline: true,
      unreadCount: 0,
      isGroup: true,
      groupType: input.groupType,
      groupDescription: input.description,
      memberNames,
      memberIds,
      messages: [
        {
          id: initMsgId,
          senderId: currentUser.id,
          senderName: creatorName,
          text: initText,
          timestamp: nowTime,
        },
      ],
    };

    setConversations((prev) => [newGroup, ...prev]);
    setActiveConversationId(newGroup.id);
    setActiveTab('messages');

    const { messages: _omit, ...groupMeta } = newGroup;
    const convWrite = supabase.from('uma_conversations').upsert(
      {
        id: groupId,
        is_group: true,
        participant_ids: memberIds,
        conversation_data: groupMeta,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    );

    void saveChat(convWrite, supabase.from('uma_messages').insert({
      id: initMsgId,
      conversation_id: groupId,
      sender_id: currentUser.id,
      sender_name: creatorName,
      text: initText,
      timestamp_label: nowTime,
    }));
  };

  const handleOpenGroupFromFeed = (groupId: string) => {
    handleSelectConversation(groupId);
    setActiveTab('messages');
  };

  const handleOpenCreateGroupFromFeed = () => {
    setActiveTab('messages');
    setCreateGroupModalOpen(true);
  };

  const handleSendMessage = (conversationId: string, text: string) => {
    if (!currentUser) return;
    const now = new Date();
    const timestamp = now.toLocaleTimeString('pt-PT', {
      hour: '2-digit',
      minute: '2-digit',
    });

    const senderFullName = `${currentUser.firstName} ${currentUser.lastName}`;
    const msgId = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newMsg: ChatMessage = {
      id: msgId,
      senderId: currentUser.id,
      senderName: senderFullName,
      text,
      timestamp,
    };

    const targetConv = conversations.find((c) => c.id === conversationId);

    setConversations((prev) =>
      prev.map((c) =>
        c.id === conversationId
          ? { ...c, unreadCount: 0, messages: [...c.messages, newMsg] }
          : c,
      ),
    );

    let convWrite: PromiseLike<{ error: { message: string } | null }> | null = null;
    if (targetConv) {
      const { messages: _omit, ...convMeta } = targetConv;
      const participants = targetConv.isGroup
        ? targetConv.memberIds || [currentUser.id]
        : [currentUser.id, targetConv.peerId];

      convWrite = supabase.from('uma_conversations').upsert(
        {
          id: targetConv.id,
          is_group: Boolean(targetConv.isGroup),
          participant_ids: participants,
          conversation_data: convMeta,
          updated_at: now.toISOString(),
        },
        { onConflict: 'id' },
      );
    }

    void saveChat(convWrite, supabase.from('uma_messages').insert({
      id: msgId,
      conversation_id: conversationId,
      sender_id: currentUser.id,
      sender_name: senderFullName,
      text,
      timestamp_label: timestamp,
    }));
  };

  const verifyAdminAuthorization = async (): Promise<{ ok: boolean; error?: string }> => {
    if (!isCentralModerator) {
      return {
        ok: false,
        error: 'Apenas a conta central do moderador (N.º 287175) pode verificar estudantes.',
      };
    }

    const unlockedInSession =
      typeof window !== 'undefined' &&
      window.sessionStorage.getItem(MODERATION_SESSION_KEY) === 'true';

    if (!adminToken && !unlockedInSession) {
      return {
        ok: false,
        error: 'Desbloqueia a moderação com a palavra-passe do moderador antes de continuar.',
      };
    }

    return { ok: true };
  };

  const ensureProfileExists = async (
    targetReq: VerificationRequest | undefined,
    fallbackId: string,
  ): Promise<string> => {
    const matchedAccount = accounts.find(
      (acc) =>
        acc.user.id === targetReq?.studentId ||
        acc.user.studentNumber === targetReq?.studentNumber,
    );

    const studentNumber =
      targetReq?.studentNumber || matchedAccount?.user.studentNumber || '';

    if (studentNumber) {
      const { data: byStudentNum } = await supabase
        .from('uma_profiles')
        .select('id')
        .eq('student_number', studentNumber)
        .maybeSingle();

      if (byStudentNum?.id) {
        return byStudentNum.id;
      }
    }

    const candidateId = ensureUuid(
      targetReq?.studentId || matchedAccount?.user.id || fallbackId,
    );

    const { data: byId } = await supabase
      .from('uma_profiles')
      .select('id')
      .eq('id', candidateId)
      .maybeSingle();

    if (byId?.id) {
      return byId.id;
    }

    const nameParts = (targetReq?.fullName || '').trim().split(/\s+/);
    const firstName =
      matchedAccount?.user.firstName || nameParts[0] || 'Estudante';
    const lastName =
      matchedAccount?.user.lastName || nameParts.slice(1).join(' ') || 'UMA';
    const course = matchedAccount?.user.course || targetReq?.course || '';

    await supabase.from('uma_profiles').upsert(
      {
        id: candidateId,
        student_number: studentNumber || candidateId.slice(0, 8),
        first_name: firstName,
        last_name: lastName,
        course,
      },
      { onConflict: 'id' },
    );

    return candidateId;
  };

  const applyStudentVerificationStatus = async (
    studentId: string,
    status: VerificationStatus,
  ) => {
    const isVerifiedNow = status === 'Verificado UMA';
    const targetAcc = accounts.find(
      (acc) => acc.user.id === studentId || ensureUuid(acc.user.id) === studentId,
    );

    setAccounts((prev) =>
      prev.map((acc) =>
        acc.user.id === studentId || ensureUuid(acc.user.id) === studentId
          ? { ...acc, user: { ...acc.user, verificationStatus: status } }
          : acc,
      ),
    );
    setPosts((prev) =>
      prev.map((p) =>
        p.authorId === studentId || ensureUuid(p.authorId) === studentId
          ? { ...p, authorVerified: isVerifiedNow }
          : p,
      ),
    );
    setSnacks((prev) =>
      prev.map((s) =>
        s.sellerId === studentId || ensureUuid(s.sellerId) === studentId
          ? { ...s, sellerVerified: isVerifiedNow }
          : s,
      ),
    );
    setConversations((prev) =>
      prev.map((c) =>
        !c.isGroup && (c.peerId === studentId || ensureUuid(c.peerId) === studentId)
          ? { ...c, peerVerified: isVerifiedNow }
          : c,
      ),
    );

    if (targetAcc) {
      const updatedUser: StudentUser = {
        ...targetAcc.user,
        verificationStatus: status,
      };
      await supabase
        .from('uma_accounts')
        .update({
          user_data: updatedUser,
          updated_at: new Date().toISOString(),
        })
        .eq('student_number', targetAcc.user.studentNumber);
    }
  };

  const handleApproveRequest = async (
    requestId: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    const auth = await verifyAdminAuthorization();
    if (!auth.ok) return auth;

    const target = verificationRequests.find(
      (r) => r.id === requestId || ensureUuid(r.id) === requestId,
    );
    const safeId = ensureUuid(target?.id || requestId);
    const resolvedStudentId = await ensureProfileExists(
      target,
      ensureUuid(target?.studentId),
    );

    const updatedReq: VerificationRequest = target
      ? {
          ...target,
          id: safeId,
          studentId: resolvedStudentId,
          status: 'Verificado UMA',
        }
      : {
          id: safeId,
          studentId: resolvedStudentId,
          fullName: '',
          studentNumber: '',
          course: '',
          year: '',
          turma: '',
          room: '',
          shift: 'Manhã',
          building: '',
          documentName: 'Comprovativo_UMA.pdf',
          submittedAt: '',
          status: 'Verificado UMA',
        };

    const { error } = await supabase
      .from('uma_verification_requests')
      .upsert(
        {
          id: safeId,
          student_id: resolvedStudentId,
          document_name: updatedReq.documentName || 'Comprovativo_UMA.pdf',
          status: 'Verificado UMA',
          request_data: updatedReq,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' },
      );

    if (error) {
      return {
        ok: false,
        error: `Erro ao guardar no Supabase: ${error.message}`,
      };
    }

    setVerificationRequests((prev) =>
      prev.map((r) =>
        r.id === requestId || ensureUuid(r.id) === safeId
          ? { ...r, id: safeId, studentId: resolvedStudentId, status: 'Verificado UMA' }
          : r,
      ),
    );

    if (resolvedStudentId) {
      await applyStudentVerificationStatus(resolvedStudentId, 'Verificado UMA');
    }
    return { ok: true };
  };

  const handleRejectRequest = async (
    requestId: string,
  ): Promise<{ ok: boolean; error?: string }> => {
    const auth = await verifyAdminAuthorization();
    if (!auth.ok) return auth;

    const target = verificationRequests.find(
      (r) => r.id === requestId || ensureUuid(r.id) === requestId,
    );
    const safeId = ensureUuid(target?.id || requestId);
    const resolvedStudentId = await ensureProfileExists(
      target,
      ensureUuid(target?.studentId),
    );

    const updatedReq: VerificationRequest = target
      ? {
          ...target,
          id: safeId,
          studentId: resolvedStudentId,
          status: 'Rejeitado',
        }
      : {
          id: safeId,
          studentId: resolvedStudentId,
          fullName: '',
          studentNumber: '',
          course: '',
          year: '',
          turma: '',
          room: '',
          shift: 'Manhã',
          building: '',
          documentName: 'Comprovativo_UMA.pdf',
          submittedAt: '',
          status: 'Rejeitado',
        };

    const { error } = await supabase
      .from('uma_verification_requests')
      .upsert(
        {
          id: safeId,
          student_id: resolvedStudentId,
          document_name: updatedReq.documentName || 'Comprovativo_UMA.pdf',
          status: 'Rejeitado',
          request_data: updatedReq,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' },
      );

    if (error) {
      return {
        ok: false,
        error: `Erro ao guardar no Supabase: ${error.message}`,
      };
    }

    setVerificationRequests((prev) =>
      prev.map((r) =>
        r.id === requestId || ensureUuid(r.id) === safeId
          ? { ...r, id: safeId, studentId: resolvedStudentId, status: 'Rejeitado' }
          : r,
      ),
    );

    if (resolvedStudentId) {
      await applyStudentVerificationStatus(resolvedStudentId, 'Rejeitado');
    }
    return { ok: true };
  };

  const handleChangeThemeMode = (mode: ThemeMode) => {
    if (currentUser) {
      setThemeByUser((prev) => ({ ...prev, [currentUser.id]: mode }));
    } else {
      setAuthThemeMode(mode);
    }
  };

  const handleToggleTheme = () => {
    handleChangeThemeMode(activeThemeMode === 'dark' ? 'light' : 'dark');
  };

  if (!currentUser) {
    return (
      <AuthScreen
        themeMode={activeThemeMode}
        onToggleTheme={handleToggleTheme}
        registeredAccounts={accounts}
        onAttemptLogin={handleAttemptLogin}
        onRegisterAccount={handleRegisterAccount}
      />
    );
  }

  const navItems: { id: NavTab; label: string; icon: typeof Home; badge?: number }[] = [
    { id: 'feed', label: 'Feed', icon: Home },
    { id: 'marketplace', label: 'Lanchonete', icon: ShoppingBag },
    {
      id: 'messages',
      label: 'Mensagens',
      icon: MessageCircle,
      badge: totalUnreadMessages > 0 ? totalUnreadMessages : undefined,
    },
    { id: 'profile', label: 'Perfil', icon: User },
  ];

  const isVerified = currentUser.verificationStatus === 'Verificado UMA';
  const currentWallpaperPref =
    wallpapersByUser[currentUser.id] || DEFAULT_WALLPAPER_PREF;
  const activePreset =
    CAMPUS_WALLPAPERS.find((w) => w.id === currentWallpaperPref.presetId) ||
    CAMPUS_WALLPAPERS[0];

  const handleUpdateWallpaper = (nextPref: UserWallpaperPreference) => {
    setWallpapersByUser((prev) => ({
      ...prev,
      [currentUser.id]: nextPref,
    }));
  };

  const isCustomWallpaper =
    currentWallpaperPref.presetId === 'custom' && Boolean(currentWallpaperPref.customImageUrl);

  const isDarkTheme = activeThemeMode === 'dark';
  const backdropStyle = isCustomWallpaper
    ? undefined
    : isDarkTheme && !activePreset.isDark
      ? {
          background:
            'radial-gradient(circle at 20% 20%, rgba(2, 132, 199, 0.16), transparent 45%), radial-gradient(circle at 80% 80%, rgba(30, 58, 138, 0.24), transparent 50%), linear-gradient(155deg, #020617 0%, #0F172A 55%, #0C1B3A 100%)',
        }
      : { background: activePreset.previewStyle };

  return (
    <div className="min-h-screen text-slate-900 dark:text-slate-100 flex flex-col lg:flex-row relative">
      {/* Static User-Customizable Background Layer */}
      <div
        className="fixed inset-0 lg:left-64 z-0 pointer-events-none overflow-hidden"
        style={backdropStyle}
        aria-hidden="true"
      >
        {isCustomWallpaper && currentWallpaperPref.customImageUrl ? (
          <>
            <img
              src={currentWallpaperPref.customImageUrl}
              alt=""
              className="w-full h-full object-cover"
            />
            <div
              className={`absolute inset-0 backdrop-blur-[1px] ${
                isDarkTheme ? 'bg-slate-950/65' : 'bg-slate-950/20'
              }`}
            />
          </>
        ) : activePreset.imageUrl ? (
          <>
            <img
              src={activePreset.imageUrl}
              alt=""
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover ${isDarkTheme ? 'opacity-25' : 'opacity-35'}`}
            />
            <div
              className={`absolute inset-0 bg-gradient-to-b ${
                isDarkTheme
                  ? 'from-slate-950/85 via-slate-950/80 to-blue-950/85'
                  : 'from-slate-50/70 via-slate-50/65 to-sky-50/75'
              }`}
            />
          </>
        ) : (
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                activePreset.isDark || isDarkTheme
                  ? 'linear-gradient(to right, rgba(255,255,255,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.04) 1px, transparent 1px)'
                  : 'linear-gradient(to right, rgba(30,58,138,0.04) 1px, transparent 1px), linear-gradient(to bottom, rgba(30,58,138,0.04) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />
        )}
      </div>

      {/* Desktop Institutional Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 z-20 bg-slate-900 dark:bg-slate-950 text-white border-r border-slate-800">
        <div className="p-6 flex items-center gap-3 border-b border-slate-800">
          <div className="w-9 h-9 rounded-xl bg-sky-600 flex items-center justify-center shrink-0">
            <GraduationCap className="w-5 h-5 text-white" />
          </div>
          <span className="font-display text-lg font-bold tracking-tight whitespace-nowrap">
            UMA Connect
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1.5" aria-label="Navegação principal">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-600 text-white font-semibold'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-3">
                  <Icon className="w-5 h-5 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.badge !== undefined && (
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-white text-slate-900 text-xs font-bold flex items-center justify-center tabular-nums">
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Sidebar Student Footer */}
        <div className="p-4 border-t border-slate-800 space-y-2">
          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            className="w-full text-left flex items-center gap-3 p-2 rounded-xl hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <div
              className="w-10 h-10 rounded-full text-white font-display font-semibold text-sm flex items-center justify-center shrink-0 border border-white/20"
              style={avatarStyle(currentUser.avatarColor, currentUser.id)}
            >
              {getInitials(`${currentUser.firstName} ${currentUser.lastName}`)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <p className="text-sm font-semibold text-white truncate">
                  {currentUser.firstName} {currentUser.lastName}
                </p>
                {isVerified && <BadgeCheck className="w-4 h-4 text-emerald-400 shrink-0" />}
              </div>
              <p className="text-xs text-slate-400 font-mono tabular-nums truncate">
                N.º {currentUser.studentNumber}
              </p>
            </div>
          </button>

          <FullscreenButton variant="sidebar" />
          <PWAInstallButton variant="sidebar" />

          <button
            type="button"
            onClick={handleToggleTheme}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium text-slate-200 hover:text-white hover:bg-slate-800 flex items-center justify-between transition-colors cursor-pointer"
          >
            <span className="flex items-center gap-2">
              {isDarkTheme ? (
                <Sun className="w-4 h-4 text-amber-400" />
              ) : (
                <Moon className="w-4 h-4 text-sky-300" />
              )}
              <span>{isDarkTheme ? 'Mudar para Fundo Claro' : 'Mudar para Fundo Escuro'}</span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => setWallpaperModalOpen(true)}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium text-sky-300 hover:text-white hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer"
          >
            <ImageIcon className="w-4 h-4" />
            <span>Alterar Fundo do Campus</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="w-full min-h-[40px] px-3 py-2 rounded-xl text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 flex items-center gap-2 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Terminar Sessão</span>
          </button>
        </div>
      </aside>

      {/* Mobile Compact Sticky Top Bar (48px) */}
      <header className="lg:hidden sticky top-0 z-30 h-12 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-900 dark:bg-sky-600 flex items-center justify-center">
            <GraduationCap className="w-4 h-4 text-white" />
          </div>
          <span className="font-display text-base font-bold text-slate-900 dark:text-white whitespace-nowrap">
            UMA Connect
          </span>
        </div>

        <div className="flex items-center gap-1">
          <PWAInstallButton variant="topbar" />
          <FullscreenButton variant="topbar" />

          <button
            type="button"
            onClick={handleToggleTheme}
            aria-label={isDarkTheme ? 'Mudar para fundo claro' : 'Mudar para fundo escuro'}
            className="min-w-[38px] min-h-[38px] rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
          >
            {isDarkTheme ? (
              <Sun className="w-4 h-4 text-amber-400" />
            ) : (
              <Moon className="w-4 h-4 text-blue-900" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('profile')}
            aria-label="Abrir perfil do estudante"
            className="min-h-[44px] flex items-center gap-2 pl-1.5 cursor-pointer"
          >
            {isVerified ? (
              <span className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-400 flex items-center gap-1">
                <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                Verificado
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Pendente
              </span>
            )}
            <div
              className="w-7 h-7 rounded-full text-white text-[11px] font-semibold flex items-center justify-center"
              style={avatarStyle(currentUser.avatarColor, currentUser.id)}
            >
              {getInitials(`${currentUser.firstName} ${currentUser.lastName}`)}
            </div>
          </button>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="relative z-10 flex-1 lg:pl-64 pb-20 lg:pb-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-7">
          {activeTab === 'feed' && (
            <CampusFeed
              currentUser={currentUser}
              posts={posts}
              featuredSnacks={snacks}
              campusGroups={campusGroups}
              onCreatePost={handleCreatePost}
              onToggleLike={handleToggleLike}
              onAddComment={handleAddComment}
              onNavigate={setActiveTab}
              onOpenGroup={handleOpenGroupFromFeed}
              onOpenCreateGroup={handleOpenCreateGroupFromFeed}
              onOpenWallpaperModal={() => setWallpaperModalOpen(true)}
            />
          )}

          {activeTab === 'marketplace' && (
            <Marketplace
              currentUser={currentUser}
              snacks={snacks}
              onAddSnack={handleAddSnack}
              onUpdateSnackAvailability={handleUpdateSnackAvailability}
              onRemoveSnack={handleRemoveSnack}
              onOrderSnack={handleOrderSnack}
            />
          )}

          {activeTab === 'messages' && (
            <ChatView
              currentUser={currentUser}
              registeredPeers={registeredPeers}
              conversations={conversations}
              activeConversationId={activeConversationId}
              draftMessage={chatDraft}
              createGroupModalOpen={createGroupModalOpen}
              onOpenCreateGroupModal={() => setCreateGroupModalOpen(true)}
              onCloseCreateGroupModal={() => setCreateGroupModalOpen(false)}
              onCreateGroup={handleCreateGroup}
              onStartDirectChat={handleStartDirectChat}
              onDraftChange={setChatDraft}
              onSelectConversation={handleSelectConversation}
              onSendMessage={handleSendMessage}
            />
          )}

          {activeTab === 'profile' && (
            <ProfileView
              currentUser={currentUser}
              themeMode={activeThemeMode}
              onChangeThemeMode={handleChangeThemeMode}
              wallpaperPreference={currentWallpaperPref}
              onUpdateWallpaper={handleUpdateWallpaper}
              verificationRequests={visibleVerificationRequests}
              adminToken={adminToken}
              onSetAdminToken={setAdminToken}
              onApproveRequest={handleApproveRequest}
              onRejectRequest={handleRejectRequest}
              onLogout={handleLogout}
            />
          )}
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar (4 Fixed Items) */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 grid grid-cols-4"
        aria-label="Navegação inferior"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              className={`relative flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
                active
                  ? 'text-blue-900 dark:text-sky-400 font-semibold'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <div className="relative">
                <Icon className="w-5 h-5" />
                {item.badge !== undefined && (
                  <span className="absolute -top-1.5 -right-2 min-w-[16px] h-4 px-1 rounded-full bg-sky-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                    {item.badge}
                  </span>
                )}
              </div>
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Wallpaper Modal */}
      {wallpaperModalOpen && (
        <WallpaperModal
          isOpen={wallpaperModalOpen}
          onClose={() => setWallpaperModalOpen(false)}
          preference={currentWallpaperPref}
          studentName={`${currentUser.firstName} ${currentUser.lastName}`}
          themeMode={activeThemeMode}
          onChangeThemeMode={handleChangeThemeMode}
          onUpdatePreference={handleUpdateWallpaper}
        />
      )}

      {/* Offline Status Toast */}
      <OfflineIndicator />
    </div>
  );
}
