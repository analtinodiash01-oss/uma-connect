import { avatarStyle } from '../utils/avatar';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BadgeCheck,
  Check,
  MapPin,
  MessageSquare,
  Plus,
  Send,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import {
  EDIFICIOS_UMA,
  FACULDADES_UMA,
  getInitials,
  TURNOS_UMA,
} from '../data/campusData';
import {
  ChatConversation,
  CreateGroupInput,
  GroupType,
  Shift,
  StudentUser,
} from '../types';

type ConversationFilter = 'Todos' | 'Diretas' | 'Grupos';

interface ChatViewProps {
  currentUser: StudentUser;
  registeredPeers: StudentUser[];
  conversations: ChatConversation[];
  activeConversationId: string | null;
  draftMessage: string;
  createGroupModalOpen: boolean;
  onOpenCreateGroupModal: () => void;
  onCloseCreateGroupModal: () => void;
  onCreateGroup: (input: CreateGroupInput) => void;
  onStartDirectChat: (peer: StudentUser) => void;
  onDraftChange: (text: string) => void;
  onSelectConversation: (conversationId: string) => void;
  onSendMessage: (conversationId: string, text: string) => void;
}

const CAMPUS_QUICK_REPLIES = [
  'Estou no pátio',
  'Encontro-te na entrada do edifício',
  'Estou junto à secretaria',
  'No intervalo das 10h15 passo por aí',
];

const GROUP_TYPES: GroupType[] = ['Estudo', 'Turma', 'Projeto', 'Comunidade'];

export const ChatView: React.FC<ChatViewProps> = ({
  currentUser,
  registeredPeers,
  conversations,
  activeConversationId,
  draftMessage,
  createGroupModalOpen,
  onOpenCreateGroupModal,
  onCloseCreateGroupModal,
  onCreateGroup,
  onStartDirectChat,
  onDraftChange,
  onSelectConversation,
  onSendMessage,
}) => {
  const [filter, setFilter] = useState<ConversationFilter>('Todos');
  const [mobileShowThread, setMobileShowThread] = useState(Boolean(activeConversationId));
  const [directModalOpen, setDirectModalOpen] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Create Group Modal state
  const [groupName, setGroupName] = useState('');
  const [groupType, setGroupType] = useState<GroupType>('Estudo');
  const [groupCourse, setGroupCourse] = useState<string>(currentUser.course);
  const [groupShift, setGroupShift] = useState<Shift>(currentUser.shift);
  const [groupBuilding, setGroupBuilding] = useState<string>(currentUser.building);
  const [groupDescription, setGroupDescription] = useState('');
  const [selectedPeerIds, setSelectedPeerIds] = useState<string[]>([]);
  const [groupError, setGroupError] = useState('');

  const filteredConversations = useMemo(() => {
    if (filter === 'Grupos') return conversations.filter((c) => Boolean(c.isGroup));
    if (filter === 'Diretas') return conversations.filter((c) => !c.isGroup);
    return conversations;
  }, [conversations, filter]);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ||
    filteredConversations[0] ||
    conversations[0] ||
    null;

  useEffect(() => {
    if (activeConversationId) {
      setMobileShowThread(true);
    }
  }, [activeConversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeConversation?.messages.length, activeConversation?.id]);

  const handleSelect = (id: string) => {
    onSelectConversation(id);
    setMobileShowThread(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeConversation || !draftMessage.trim()) return;
    onSendMessage(activeConversation.id, draftMessage.trim());
    onDraftChange('');
  };

  const handleQuickReply = (suggestion: string) => {
    const nextText = draftMessage.trim()
      ? `${draftMessage.trim()} ${suggestion}`
      : suggestion;
    onDraftChange(nextText);
    inputRef.current?.focus();
  };

  const togglePeer = (id: string) => {
    setSelectedPeerIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
    setGroupError('');
  };

  const handleCreateGroupSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!groupName.trim()) {
      setGroupError('Indica um nome para o grupo (ex: Estudo Base de Dados II).');
      return;
    }

    const members: StudentUser[] = registeredPeers.filter((p) =>
      selectedPeerIds.includes(p.id),
    );

    onCreateGroup({
      name: groupName.trim(),
      groupType,
      course: groupCourse,
      shift: groupShift,
      building: groupBuilding,
      description:
        groupDescription.trim() ||
        `Grupo de ${groupType.toLowerCase()} para estudantes de ${groupCourse}.`,
      selectedMembers: members,
    });

    setGroupName('');
    setGroupDescription('');
    setSelectedPeerIds([]);
    setGroupError('');
    setFilter('Todos');
    setMobileShowThread(true);
    onCloseCreateGroupModal();
  };

  const groupsCount = conversations.filter((c) => c.isGroup).length;

  return (
    <>
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden grid grid-cols-1 md:grid-cols-12 min-h-[540px] md:h-[calc(100vh-140px)] max-h-[760px]">
        {/* Left Conversation & Groups List */}
        <aside
          className={`md:col-span-5 lg:col-span-4 border-r border-slate-200 dark:border-slate-800 flex flex-col ${
            mobileShowThread ? 'hidden md:flex' : 'flex'
          }`}
        >
          <div className="p-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h1 className="font-display text-lg font-bold text-slate-900 dark:text-slate-100">
                  Mensagens
                </h1>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Conversas diretas e grupos ({groupsCount})
                </p>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setDirectModalOpen(true)}
                  aria-label="Nova conversa direta"
                  title="Nova conversa direta"
                  className="min-h-[40px] min-w-[40px] px-2.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold flex items-center justify-center gap-1 transition-colors cursor-pointer"
                >
                  <UserPlus className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setGroupError('');
                    onOpenCreateGroupModal();
                  }}
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-blue-900 hover:bg-slate-900 dark:bg-sky-600 dark:hover:bg-sky-700 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Criar Grupo
                </button>
              </div>
            </div>

            {/* Filter Tabs */}
            <div
              className="grid grid-cols-3 gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl"
              role="tablist"
              aria-label="Filtrar conversas"
            >
              {(['Todos', 'Diretas', 'Grupos'] as ConversationFilter[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab}
                  onClick={() => setFilter(tab)}
                  className={`min-h-[36px] px-2 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    filter === tab
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
            {filteredConversations.length === 0 ? (
              <div className="p-6 text-center space-y-3">
                <Users className="w-8 h-8 text-slate-300 dark:text-slate-600 mx-auto" />
                <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                  {filter === 'Grupos'
                    ? 'Nenhum grupo criado ainda'
                    : 'Ainda sem conversas ativas'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  <button
                    type="button"
                    onClick={() => setDirectModalOpen(true)}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    + Nova Conversa
                  </button>
                  <button
                    type="button"
                    onClick={onOpenCreateGroupModal}
                    className="min-h-[40px] px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-semibold cursor-pointer"
                  >
                    + Criar Grupo
                  </button>
                </div>
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const lastMsg = conv.messages[conv.messages.length - 1];
                const isSelected = activeConversation?.id === conv.id;

                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => handleSelect(conv.id)}
                    className={`w-full min-h-[72px] p-4 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-sky-50/80 dark:bg-sky-950/50'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                    }`}
                  >
                    <div className="relative shrink-0">
                      <div
                        className={`w-11 h-11 ${
                          conv.isGroup ? 'rounded-xl' : 'rounded-full'
                        } text-white font-display font-semibold text-sm flex items-center justify-center`}
                        style={avatarStyle(conv.peerAvatarColor, conv.peerId)}
                      >
                        {conv.isGroup ? (
                          <Users className="w-5 h-5" />
                        ) : (
                          getInitials(conv.peerName)
                        )}
                      </div>
                      {!conv.isGroup && conv.isOnline && (
                        <span
                          title="Ativo no campus"
                          className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900"
                        />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {conv.peerName}
                          </span>
                          {!conv.isGroup && conv.peerVerified && (
                            <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          )}
                        </div>
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 shrink-0 tabular-nums">
                          {lastMsg?.timestamp || ''}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5">
                        {conv.isGroup
                          ? `${conv.groupType || 'Grupo'} · ${conv.memberNames?.length || 1} membros · ${conv.peerBuilding}`
                          : `${conv.peerCourse} · ${conv.peerBuilding}`}
                      </p>

                      <div className="flex items-center justify-between gap-2 mt-1">
                        <p
                          className={`text-xs truncate ${
                            conv.unreadCount > 0
                              ? 'font-semibold text-slate-900 dark:text-slate-100'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {lastMsg
                            ? conv.isGroup && lastMsg.senderName
                              ? `${lastMsg.senderName.split(' ')[0]}: ${lastMsg.text}`
                              : lastMsg.text
                            : 'Inicia uma conversa...'}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-sky-600 text-white text-[11px] font-bold flex items-center justify-center tabular-nums shrink-0">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* Right Active Chat Area */}
        <section
          className={`md:col-span-7 lg:col-span-8 flex flex-col bg-slate-50/50 dark:bg-slate-950/60 ${
            mobileShowThread ? 'flex' : 'hidden md:flex'
          }`}
        >
          {activeConversation ? (
            <>
              {/* Thread Header */}
              <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-3 flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setMobileShowThread(false)}
                  aria-label="Voltar às conversas"
                  className="md:hidden min-w-[44px] min-h-[44px] -ml-2 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>

                <div className="relative shrink-0">
                  <div
                    className={`w-10 h-10 ${
                      activeConversation.isGroup ? 'rounded-xl' : 'rounded-full'
                    } text-white font-display font-semibold text-sm flex items-center justify-center`}
                    style={avatarStyle(activeConversation.peerAvatarColor, activeConversation.peerId)}
                  >
                    {activeConversation.isGroup ? (
                      <Users className="w-5 h-5" />
                    ) : (
                      getInitials(activeConversation.peerName)
                    )}
                  </div>
                  {!activeConversation.isGroup && activeConversation.isOnline && (
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                  )}
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h2 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {activeConversation.peerName}
                    </h2>
                    {!activeConversation.isGroup && activeConversation.peerVerified && (
                      <BadgeCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                    )}
                  </div>
                  {activeConversation.isGroup ? (
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {activeConversation.groupType || 'Grupo'} ·{' '}
                      {activeConversation.memberNames?.join(', ') || 'Estudantes UMA'}
                    </p>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {activeConversation.peerCourse} · {activeConversation.peerShift} ·{' '}
                      {activeConversation.peerBuilding}
                    </p>
                  )}
                </div>
              </header>

              {/* Group Description Banner if Group */}
              {activeConversation.isGroup && activeConversation.groupDescription && (
                <div className="bg-slate-100/80 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-800 px-4 py-2 text-xs text-slate-600 dark:text-slate-300">
                  {activeConversation.groupDescription} · {activeConversation.peerCourse} ·{' '}
                  {activeConversation.peerShift} ({activeConversation.peerBuilding})
                </div>
              )}

              {/* Messages Thread with Animated Institutional Aurora Backdrop */}
              <div className="relative flex-1 overflow-hidden flex flex-col bg-gradient-to-br from-sky-100/90 via-blue-50 to-indigo-100/80 dark:from-slate-950 dark:via-slate-900 dark:to-blue-950/90">
                <div
                  className="pointer-events-none absolute -top-16 -left-12 w-72 h-72 rounded-full bg-sky-300/45 dark:bg-sky-600/20 blur-3xl animate-chat-aurora-1"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute bottom-4 right-0 w-80 h-80 rounded-full bg-blue-400/30 dark:bg-blue-700/20 blur-3xl animate-chat-aurora-2"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute top-1/3 left-1/3 w-64 h-64 rounded-full bg-emerald-300/25 dark:bg-emerald-600/15 blur-3xl animate-chat-aurora-3"
                  aria-hidden="true"
                />
                <div
                  className="pointer-events-none absolute inset-0 opacity-35 dark:opacity-20"
                  style={{
                    backgroundImage:
                      'radial-gradient(rgba(30, 58, 138, 0.25) 1px, transparent 1px)',
                    backgroundSize: '20px 20px',
                  }}
                  aria-hidden="true"
                />

                <div className="relative z-10 flex-1 overflow-y-auto p-4 space-y-3">
                  {activeConversation.messages.length === 0 ? (
                    <div className="h-full flex flex-col items-center justify-center text-center p-6">
                      <div className="bg-white/85 dark:bg-slate-900/90 backdrop-blur-sm border border-white dark:border-slate-700 rounded-2xl p-6 max-w-sm shadow-xs">
                        <MessageSquare className="w-8 h-8 text-sky-600 dark:text-sky-400 mx-auto mb-2" />
                        <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
                          {activeConversation.isGroup
                            ? `Grupo "${activeConversation.peerName}" pronto para conversar.`
                            : `Combina a entrega ou tira dúvidas com ${activeConversation.peerName}.`}
                        </p>
                        <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                          Podes usar as sugestões rápidas de encontro abaixo.
                        </p>
                      </div>
                    </div>
                  ) : (
                    activeConversation.messages.map((msg) => {
                      const isMine = msg.senderId === currentUser.id;
                      return (
                        <div
                          key={msg.id}
                          className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                        >
                          <div
                            className={`max-w-[82%] sm:max-w-[70%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-xs ${
                              isMine
                                ? 'bg-blue-900 dark:bg-sky-600 text-white rounded-br-sm'
                                : 'bg-white/95 dark:bg-slate-800/95 backdrop-blur-xs border border-white dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                            }`}
                          >
                            {!isMine && activeConversation.isGroup && msg.senderName && (
                              <p className="text-[11px] font-semibold text-sky-700 dark:text-sky-400 mb-0.5">
                                {msg.senderName}
                              </p>
                            )}
                            <p className="whitespace-pre-wrap">{msg.text}</p>
                            <span
                              className={`block text-[10px] mt-1 tabular-nums ${
                                isMine
                                  ? 'text-blue-200 dark:text-sky-100 text-right'
                                  : 'text-slate-400 dark:text-slate-400'
                              }`}
                            >
                              {msg.timestamp}
                            </span>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>
              </div>

              {/* Campus Meeting Quick Suggestions + Message Composer */}
              <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 p-3 sm:p-4 space-y-2.5">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-0.5">
                  <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1 shrink-0 mr-1">
                    <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                    Encontro rápido:
                  </span>
                  {CAMPUS_QUICK_REPLIES.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      onClick={() => handleQuickReply(suggestion)}
                      className="min-h-[34px] px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-sky-50 dark:hover:bg-sky-950/60 hover:text-sky-800 dark:hover:text-sky-300 border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-300 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSubmit} className="flex items-center gap-2">
                  <input
                    ref={inputRef}
                    type="text"
                    value={draftMessage}
                    onChange={(e) => onDraftChange(e.target.value)}
                    placeholder={
                      activeConversation.isGroup
                        ? `Enviar mensagem para ${activeConversation.peerName}...`
                        : 'Escreve uma mensagem para combinar no campus...'
                    }
                    className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-600 focus:border-sky-600"
                  />
                  <button
                    type="submit"
                    disabled={!draftMessage.trim()}
                    aria-label="Enviar mensagem"
                    className="min-h-[44px] min-w-[44px] px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                  >
                    <Send className="w-4 h-4" />
                    <span className="hidden sm:inline">Enviar</span>
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center text-slate-500 dark:text-slate-400 text-sm space-y-3">
              <MessageSquare className="w-10 h-10 text-slate-300 dark:text-slate-700" />
              <p>Seleciona uma conversa, inicia um chat direto ou cria um grupo da UMA.</p>
            </div>
          )}
        </section>
      </div>

      {/* Modal: Nova Conversa Direta */}
      {directModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-nova-conversa-title"
        >
          <div className="w-full sm:max-w-md bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 max-h-[85vh] overflow-y-auto p-5 sm:p-6 shadow-xl">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2
                  id="modal-nova-conversa-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  Nova Conversa Direta
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Escolhe um colega registado na UMA para falar.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDirectModalOpen(false)}
                aria-label="Fechar janela"
                className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {registeredPeers.length === 0 ? (
              <div className="p-5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-center text-xs text-slate-600 dark:text-slate-300">
                Ainda não existem outros estudantes registados nesta instância. Assim que novos
                colegas criarem conta, aparecerão aqui.
              </div>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden">
                {registeredPeers.map((peer) => {
                  const fullName = `${peer.firstName} ${peer.lastName}`;
                  return (
                    <button
                      key={peer.id}
                      type="button"
                      onClick={() => {
                        onStartDirectChat(peer);
                        setDirectModalOpen(false);
                        setMobileShowThread(true);
                      }}
                      className="w-full min-h-[56px] p-3 text-left flex items-center gap-3 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors cursor-pointer"
                    >
                      <div
                        className="w-9 h-9 rounded-full text-white text-xs font-semibold flex items-center justify-center shrink-0"
                        style={avatarStyle(peer.avatarColor, peer.id)}
                      >
                        {getInitials(fullName)}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {fullName}
                          </span>
                          {peer.verificationStatus === 'Verificado UMA' && (
                            <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                          {peer.course} · {peer.shift} · {peer.building}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal / Bottom Sheet: Criar Novo Grupo UMA */}
      {createGroupModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-criar-grupo-title"
        >
          <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl">
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2
                  id="modal-criar-grupo-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  Criar Grupo na UMA
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Reúne colegas do teu curso, turma ou projeto de estudo.
                </p>
              </div>
              <button
                type="button"
                onClick={onCloseCreateGroupModal}
                aria-label="Fechar janela"
                className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateGroupSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="grp-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Nome do Grupo
                </label>
                <input
                  id="grp-name"
                  type="text"
                  value={groupName}
                  onChange={(e) => {
                    setGroupName(e.target.value);
                    setGroupError('');
                  }}
                  placeholder="Ex: Grupo de Estudo — Sistemas Elétricos"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Finalidade do Grupo
                </span>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {GROUP_TYPES.map((type) => (
                    <button
                      key={type}
                      type="button"
                      onClick={() => setGroupType(type)}
                      className={`min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                        groupType === type
                          ? 'bg-blue-900 dark:bg-sky-600 text-white border-blue-900 dark:border-sky-600'
                          : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="grp-course"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Curso / Área
                </label>
                <select
                  id="grp-course"
                  value={groupCourse}
                  onChange={(e) => setGroupCourse(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                >
                  <option value="Todos os Cursos">Todos os Cursos</option>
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

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="grp-shift"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Turno
                  </label>
                  <select
                    id="grp-shift"
                    value={groupShift}
                    onChange={(e) => setGroupShift(e.target.value as Shift)}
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
                    htmlFor="grp-building"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Edifício Principal
                  </label>
                  <select
                    id="grp-building"
                    value={groupBuilding}
                    onChange={(e) => setGroupBuilding(e.target.value)}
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

              <div>
                <label
                  htmlFor="grp-desc"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Descrição curta (opcional)
                </label>
                <input
                  id="grp-desc"
                  type="text"
                  value={groupDescription}
                  onChange={(e) => setGroupDescription(e.target.value)}
                  placeholder="Ex: Partilha de fichas, datas de provas e dúvidas."
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-xs font-medium text-slate-700 dark:text-slate-300">
                    Adicionar Colegas ({selectedPeerIds.length} selecionados)
                  </span>
                </div>
                {registeredPeers.length === 0 ? (
                  <p className="text-xs text-slate-500 dark:text-slate-400 p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/50">
                    Ainda não há outros estudantes registados para adicionar. O grupo será criado
                    contigo como fundador.
                  </p>
                ) : (
                  <div className="max-h-44 overflow-y-auto border border-slate-200 dark:border-slate-700 rounded-xl divide-y divide-slate-100 dark:divide-slate-800">
                    {registeredPeers.map((col) => {
                      const checked = selectedPeerIds.includes(col.id);
                      const fullName = `${col.firstName} ${col.lastName}`;
                      return (
                        <button
                          key={col.id}
                          type="button"
                          onClick={() => togglePeer(col.id)}
                          className={`w-full min-h-[52px] px-3 py-2 text-left flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                            checked
                              ? 'bg-sky-50/70 dark:bg-sky-950/40'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div
                              className="w-8 h-8 rounded-full text-white text-xs font-semibold flex items-center justify-center shrink-0"
                              style={avatarStyle(col.avatarColor, col.id)}
                            >
                              {getInitials(fullName)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1">
                                <span className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">
                                  {fullName}
                                </span>
                                {col.verificationStatus === 'Verificado UMA' && (
                                  <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                )}
                              </div>
                              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                {col.course} · {col.shift} · {col.building}
                              </p>
                            </div>
                          </div>

                          <div
                            className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                              checked
                                ? 'bg-sky-600 border-sky-600 text-white'
                                : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800'
                            }`}
                          >
                            {checked && <Check className="w-3.5 h-3.5" />}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {groupError && (
                <p className="text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl px-3.5 py-2">
                  {groupError}
                </p>
              )}

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={onCloseCreateGroupModal}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-slate-900 dark:bg-sky-600 dark:hover:bg-sky-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Criar Grupo UMA
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
};
