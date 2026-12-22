import { avatarStyle } from '../utils/avatar';
import React, { useMemo, useState } from 'react';
import {
  BadgeCheck,
  Heart,
  MessageSquare,
  Send,
  Share2,
  Sparkles,
  ShoppingBag,
  ArrowRight,
  Clock,
  Users,
  Plus,
} from 'lucide-react';
import { getInitials } from '../data/campusData';
import {
  CampusPost,
  ChatConversation,
  NavTab,
  PostCategory,
  SnackItem,
  StudentUser,
} from '../types';

type FeedFilter = 'Todos' | 'Meu Curso' | 'Meu Turno' | 'Meu Edifício';

interface CampusFeedProps {
  currentUser: StudentUser;
  posts: CampusPost[];
  featuredSnacks: SnackItem[];
  campusGroups: ChatConversation[];
  onCreatePost: (content: string, category: PostCategory) => void;
  onToggleLike: (postId: string) => void;
  onAddComment: (postId: string, text: string) => void;
  onNavigate: (tab: NavTab) => void;
  onOpenGroup: (groupId: string) => void;
  onOpenCreateGroup: () => void;
  onOpenWallpaperModal: () => void;
}

const POST_CATEGORIES: PostCategory[] = [
  'Geral',
  'Aviso de Aula',
  'Achados & Perdidos',
  'Evento',
];

const FEED_FILTERS: FeedFilter[] = ['Todos', 'Meu Curso', 'Meu Turno', 'Meu Edifício'];

export const CampusFeed: React.FC<CampusFeedProps> = ({
  currentUser,
  posts,
  featuredSnacks,
  campusGroups,
  onCreatePost,
  onToggleLike,
  onAddComment,
  onNavigate,
  onOpenGroup,
  onOpenCreateGroup,
  onOpenWallpaperModal,
}) => {
  const [activeFilter, setActiveFilter] = useState<FeedFilter>('Todos');
  const [composerText, setComposerText] = useState('');
  const [composerCategory, setComposerCategory] = useState<PostCategory>('Geral');
  const [expandedComments, setExpandedComments] = useState<Record<string, boolean>>({});
  const [commentInputs, setCommentInputs] = useState<Record<string, string>>({});
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);

  const filteredPosts = useMemo(() => {
    switch (activeFilter) {
      case 'Meu Curso':
        return posts.filter((p) => p.authorCourse === currentUser.course);
      case 'Meu Turno':
        return posts.filter((p) => p.authorShift === currentUser.shift);
      case 'Meu Edifício':
        return posts.filter((p) => p.authorBuilding === currentUser.building);
      default:
        return posts;
    }
  }, [posts, activeFilter, currentUser]);

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (!composerText.trim()) return;
    onCreatePost(composerText.trim(), composerCategory);
    setComposerText('');
    setComposerCategory('Geral');
  };

  const toggleComments = (postId: string) => {
    setExpandedComments((prev) => ({ ...prev, [postId]: !prev[postId] }));
  };

  const handleCommentSubmit = (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    const text = (commentInputs[postId] || '').trim();
    if (!text) return;
    onAddComment(postId, text);
    setCommentInputs((prev) => ({ ...prev, [postId]: '' }));
    setExpandedComments((prev) => ({ ...prev, [postId]: true }));
  };

  const handleShare = (post: CampusPost) => {
    const shareText = `UMA Connect — ${post.authorName} (${post.category}): ${post.content}`;
    if (navigator.clipboard) {
      navigator.clipboard.writeText(shareText).catch(() => {});
    }
    setCopiedPostId(post.id);
    window.setTimeout(() => {
      setCopiedPostId((curr) => (curr === post.id ? null : curr));
    }, 2200);
  };

  const availableSnacks = featuredSnacks.filter((s) => s.availability !== 'Esgotado').slice(0, 3);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Main Feed Column */}
      <div className="lg:col-span-8 space-y-5">
        {/* Composer Card */}
        <section
          aria-label="Criar nova publicação"
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5"
        >
          <form onSubmit={handlePublish} className="space-y-3.5">
            <div className="flex items-start gap-3">
              <div
                className="w-10 h-10 rounded-full text-white font-display font-semibold text-sm flex items-center justify-center shrink-0"
                style={avatarStyle(currentUser.avatarColor, currentUser.id)}
              >
                {getInitials(`${currentUser.firstName} ${currentUser.lastName}`)}
              </div>
              <div className="flex-1 min-w-0">
                <textarea
                  rows={3}
                  value={composerText}
                  onChange={(e) => setComposerText(e.target.value)}
                  placeholder={`Partilha um aviso, dúvida ou novidade na UMA, ${currentUser.firstName}...`}
                  className="w-full resize-none rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 focus:bg-white dark:focus:bg-slate-800 px-3.5 py-2.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-sky-600 focus:border-sky-600 transition-colors"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 sm:pb-0">
                {POST_CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setComposerCategory(category)}
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      composerCategory === category
                        ? 'bg-blue-900 dark:bg-sky-600 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>

              <button
                type="submit"
                disabled={!composerText.trim()}
                className="min-h-[44px] px-5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer disabled:cursor-not-allowed"
              >
                <Send className="w-4 h-4" />
                Publicar
              </button>
            </div>
          </form>
        </section>

        {/* Horizontal Filter Tabs + Mobile Quick Group Action */}
        <div className="flex items-center justify-between gap-2">
          <div
            className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1"
            role="tablist"
            aria-label="Filtrar publicações do campus"
          >
            {FEED_FILTERS.map((filter) => {
              const active = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveFilter(filter)}
                  className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                    active
                      ? 'bg-slate-900 dark:bg-sky-600 text-white'
                      : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={onOpenCreateGroup}
            className="lg:hidden min-h-[42px] px-3 py-2 rounded-xl bg-blue-900 dark:bg-sky-600 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Users className="w-4 h-4" />
            Criar Grupo
          </button>
        </div>

        {/* Feed Posts List */}
        {filteredPosts.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 text-center">
            <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {activeFilter === 'Todos'
                ? 'Ainda não há publicações no campus'
                : 'Ainda não há publicações neste filtro'}
            </p>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Sê o primeiro estudante de {currentUser.course} ({currentUser.shift}) a publicar
              algo hoje.
            </p>
            {activeFilter !== 'Todos' && (
              <button
                type="button"
                onClick={() => setActiveFilter('Todos')}
                className="mt-4 min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 dark:bg-sky-600 text-white text-sm font-medium cursor-pointer"
              >
                Ver todas as publicações
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPosts.map((post) => {
              const isCommentsOpen = !!expandedComments[post.id];
              const isCopied = copiedPostId === post.id;

              return (
                <article
                  key={post.id}
                  className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-5 transition-colors"
                >
                  {/* Author Header + Clean Unboxed Metadata */}
                  <div className="flex items-start gap-3">
                    <div
                      className="w-10 h-10 rounded-full text-white font-display font-semibold text-sm flex items-center justify-center shrink-0"
                      style={avatarStyle(post.authorAvatarColor, post.authorId)}
                    >
                      {getInitials(post.authorName)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {post.authorName}
                        </h3>
                        {post.authorVerified && (
                          <span
                            title="Estudante Verificado UMA"
                            className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400"
                          >
                            <BadgeCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                            <span className="hidden sm:inline">Verificado UMA</span>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                        <span className="font-medium text-slate-700 dark:text-slate-300">{post.authorCourse}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.authorYear}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.authorShift}</span>
                        <span aria-hidden="true">·</span>
                        <span>{post.authorBuilding}</span>
                      </div>

                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400 mt-1">
                        <span
                          className={`font-semibold ${
                            post.category === 'Aviso de Aula'
                              ? 'text-sky-700 dark:text-sky-400'
                              : post.category === 'Achados & Perdidos'
                                ? 'text-amber-700 dark:text-amber-400'
                                : post.category === 'Evento'
                                  ? 'text-blue-900 dark:text-indigo-300'
                                  : 'text-slate-600 dark:text-slate-400'
                          }`}
                        >
                          {post.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{post.createdAt}</span>
                      </div>
                    </div>
                  </div>

                  {/* Body Content */}
                  <p className="mt-3.5 text-sm sm:text-[15px] text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-line">
                    {post.content}
                  </p>

                  {/* Action Bar */}
                  <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleLike(post.id)}
                        aria-pressed={post.likedByMe}
                        className={`min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                          post.likedByMe
                            ? 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50'
                            : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                        }`}
                      >
                        <Heart
                          className={`w-4 h-4 ${post.likedByMe ? 'fill-rose-600 dark:fill-rose-400 text-rose-600 dark:text-rose-400' : ''}`}
                        />
                        <span className="tabular-nums">{post.likes}</span>
                        <span className="hidden sm:inline">Gosto</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => toggleComments(post.id)}
                        aria-expanded={isCommentsOpen}
                        className="min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <MessageSquare className="w-4 h-4" />
                        <span className="tabular-nums">{post.comments.length}</span>
                        <span>Comentários</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleShare(post)}
                      className="min-h-[42px] px-3 py-2 rounded-xl text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                      <span>{isCopied ? 'Copiado!' : 'Partilhar'}</span>
                    </button>
                  </div>

                  {/* Expandable Comments Section */}
                  {isCommentsOpen && (
                    <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
                      {post.comments.length > 0 ? (
                        <div className="space-y-2.5">
                          {post.comments.map((comment) => (
                            <div
                              key={comment.id}
                              className="flex items-start gap-2.5 bg-slate-50 dark:bg-slate-800/80 rounded-xl p-3"
                            >
                              <div
                                className="w-7 h-7 rounded-full text-white text-xs font-semibold flex items-center justify-center shrink-0"
                                style={avatarStyle(comment.authorAvatarColor, comment.authorId)}
                              >
                                {getInitials(comment.authorName)}
                              </div>
                              <div className="flex-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                                  <span className="font-semibold text-slate-900 dark:text-slate-100">
                                    {comment.authorName}
                                  </span>
                                  {comment.authorVerified && (
                                    <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                                  )}
                                  <span className="text-slate-400 dark:text-slate-500">·</span>
                                  <span className="text-slate-500 dark:text-slate-400">{comment.createdAt}</span>
                                </div>
                                <p className="text-sm text-slate-700 dark:text-slate-200 mt-1">{comment.content}</p>
                              </div>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Ainda sem comentários. Deixa a primeira resposta aos colegas.
                        </p>
                      )}

                      <form
                        onSubmit={(e) => handleCommentSubmit(e, post.id)}
                        className="flex items-center gap-2"
                      >
                        <input
                          type="text"
                          value={commentInputs[post.id] || ''}
                          onChange={(e) =>
                            setCommentInputs((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          placeholder="Escrever um comentário..."
                          className="flex-1 min-h-[42px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                        />
                        <button
                          type="submit"
                          disabled={!(commentInputs[post.id] || '').trim()}
                          className="min-h-[42px] px-4 py-2 rounded-xl bg-blue-900 hover:bg-slate-900 dark:bg-sky-600 dark:hover:bg-sky-700 disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-400 dark:disabled:text-slate-600 text-white text-xs font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed"
                        >
                          Enviar
                        </button>
                      </form>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Right Desktop Context Sidebar */}
      <aside className="hidden lg:block lg:col-span-4 space-y-5 sticky top-6">
        {/* Academic Context Summary */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
              O teu contexto na UMA
            </h2>
            {currentUser.verificationStatus === 'Verificado UMA' ? (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <BadgeCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                Verificado
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 dark:text-amber-400">
                <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Pendente
              </span>
            )}
          </div>
          <p className="text-sm font-semibold text-slate-800 dark:text-slate-200">{currentUser.course}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {currentUser.year} · Turma {currentUser.turma} · Sala {currentUser.room}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Turno {currentUser.shift} · {currentUser.building}
          </p>
          <button
            type="button"
            onClick={onOpenWallpaperModal}
            className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 w-full text-left text-xs font-semibold text-sky-700 dark:text-sky-400 hover:text-sky-900 dark:hover:text-sky-300 flex items-center justify-between cursor-pointer"
          >
            <span>Personalizar fundo da página</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Campus Groups Quick Section */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-900 dark:text-sky-400" />
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                Grupos da UMA
              </h2>
            </div>
            <button
              type="button"
              onClick={onOpenCreateGroup}
              className="text-xs font-semibold text-sky-700 dark:text-sky-400 hover:text-sky-900 dark:hover:text-sky-300 flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Criar Grupo
            </button>
          </div>

          {campusGroups.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-1">
              Ainda sem grupos criados. Cria o primeiro grupo da tua turma ou disciplina.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {campusGroups.slice(0, 3).map((group) => (
                <button
                  key={group.id}
                  type="button"
                  onClick={() => onOpenGroup(group.id)}
                  className="w-full py-2.5 first:pt-1 last:pb-1 text-left hover:bg-slate-50 dark:hover:bg-slate-800/60 rounded-lg transition-colors cursor-pointer"
                >
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100 truncate">{group.peerName}</p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 truncate">
                    {group.groupType || 'Grupo'} · {group.memberNames?.length || 1} membros ·{' '}
                    {group.peerShift}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Campus Marketplace Quick Highlights */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-5">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <ShoppingBag className="w-4 h-4 text-sky-600 dark:text-sky-400" />
              <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
                Lanches disponíveis agora
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('marketplace')}
              className="text-xs font-semibold text-sky-700 dark:text-sky-400 hover:text-sky-900 dark:hover:text-sky-300 flex items-center gap-1 cursor-pointer"
            >
              Ver todos
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {availableSnacks.length === 0 ? (
            <p className="text-xs text-slate-500 dark:text-slate-400 py-1">
              Nenhum lanche disponível neste momento. Anuncia um lanche na Lanchonete!
            </p>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {availableSnacks.map((snack) => (
                <div key={snack.id} className="py-3 first:pt-1 last:pb-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100 leading-snug">{snack.name}</p>
                    <span className="font-mono tabular-nums text-xs font-semibold text-blue-900 dark:text-sky-400 whitespace-nowrap shrink-0">
                      {snack.priceKz.toLocaleString('pt-PT')} Kz
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    {snack.sellerName} · {snack.deliveryLocation}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Helpful Campus Reminder */}
        <div className="bg-slate-900 dark:bg-slate-800/95 border border-slate-800 dark:border-slate-700 text-white rounded-2xl p-5">
          <div className="flex items-center gap-2 text-sky-300 text-xs font-semibold mb-2">
            <Sparkles className="w-4 h-4" />
            <span>Dica do Campus</span>
          </div>
          <p className="text-sm font-medium leading-relaxed text-slate-100">
            Usa o filtro &ldquo;Meu Edifício&rdquo; para acompanhar avisos rápidos de mudança de
            sala ou entregas no teu bloco.
          </p>
        </div>
      </aside>
    </div>
  );
};
