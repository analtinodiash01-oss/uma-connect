import { avatarStyle } from '../utils/avatar';
import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  BadgeCheck,
  CheckCircle2,
  ImagePlus,
  MapPin,
  MessageCircle,
  Plus,
  ShoppingBag,
  Trash2,
  UtensilsCrossed,
  X,
  XCircle,
} from 'lucide-react';
import {
  CATEGORY_FALLBACK_IMAGE,
  EDIFICIOS_UMA,
  formatKz,
  getInitials,
  TURNOS_UMA,
} from '../data/campusData';
import { Shift, SnackAvailability, SnackCategory, SnackItem, StudentUser } from '../types';

type SnackFilter = 'Todos' | SnackCategory;

interface MarketplaceProps {
  currentUser: StudentUser;
  snacks: SnackItem[];
  onAddSnack: (
    newSnack: Omit<
      SnackItem,
      | 'id'
      | 'sellerId'
      | 'sellerName'
      | 'sellerCourse'
      | 'sellerVerified'
      | 'sellerAvatarColor'
    >,
  ) => void;
  onUpdateSnackAvailability: (snackId: string, availability: SnackAvailability) => void;
  onRemoveSnack: (snackId: string) => void;
  onOrderSnack: (snack: SnackItem) => void;
}

const SNACK_FILTERS: SnackFilter[] = ['Todos', 'Gelados', 'Rissóis', 'Bolinhos', 'Doces'];
const SNACK_CATEGORIES: SnackCategory[] = ['Gelados', 'Rissóis', 'Bolinhos', 'Doces'];
const AVAILABILITY_OPTIONS: SnackAvailability[] = [
  'Disponível agora',
  'Poucas unidades',
  'Esgotado',
];

function compressSnackPhoto(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Erro ao ler imagem'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Formato inválido'));
      img.onload = () => {
        const maxDim = 960;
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
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export const Marketplace: React.FC<MarketplaceProps> = ({
  currentUser,
  snacks,
  onAddSnack,
  onUpdateSnackAvailability,
  onRemoveSnack,
  onOrderSnack,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<SnackFilter>('Todos');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // New snack form state
  const [name, setName] = useState('');
  const [priceKz, setPriceKz] = useState('1000');
  const [category, setCategory] = useState<SnackCategory>('Rissóis');
  const [shift, setShift] = useState<Shift>(currentUser.shift);
  const [building, setBuilding] = useState<string>(currentUser.building);
  const [spotDetail, setSpotDetail] = useState('Pátio / Corredor');
  const [availability, setAvailability] = useState<SnackAvailability>('Disponível agora');
  const [description, setDescription] = useState('');
  const [customImageUrl, setCustomImageUrl] = useState<string>('');
  const [customImageName, setCustomImageName] = useState<string>('');
  const [formError, setFormError] = useState('');

  const filteredSnacks = useMemo(() => {
    if (selectedCategory === 'Todos') return snacks;
    return snacks.filter((s) => s.category === selectedCategory);
  }, [snacks, selectedCategory]);

  const handleOpenModal = () => {
    setFormError('');
    setIsModalOpen(true);
  };

  const handlePhotoSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('Seleciona um ficheiro de imagem válido (JPG, PNG ou WebP).');
      return;
    }
    try {
      const compressed = await compressSnackPhoto(file);
      setCustomImageUrl(compressed);
      setCustomImageName(file.name);
      setFormError('');
    } catch {
      setFormError('Não foi possível processar a imagem selecionada.');
    }
  };

  const handleCreateSnack = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedPrice = parseInt(priceKz.replace(/\D/g, ''), 10);
    if (!name.trim()) {
      setFormError('Indica o nome do lanche.');
      return;
    }
    if (!parsedPrice || parsedPrice < 50) {
      setFormError('Indica um preço válido em Kwanzas (ex: 500).');
      return;
    }

    onAddSnack({
      name: name.trim(),
      priceKz: parsedPrice,
      category,
      shift,
      deliveryLocation: `${building} · ${spotDetail.trim() || 'Entrada Principal'}`,
      availability,
      imageUrl: customImageUrl || CATEGORY_FALLBACK_IMAGE[category],
      description:
        description.trim() || 'Preparado por estudante da UMA, entrega rápida no intervalo.',
    });

    setName('');
    setPriceKz('1000');
    setDescription('');
    setCustomImageUrl('');
    setCustomImageName('');
    setIsModalOpen(false);
  };

  return (
    <div className="space-y-6">
      {/* Header & Action */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100">
            Lanchonete da UMA
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Lanches caseiros vendidos por colegas da UMA. Encomenda e combina a entrega no campus.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenModal}
          className="min-h-[46px] px-5 py-2.5 rounded-xl bg-blue-900 hover:bg-slate-900 dark:bg-sky-600 dark:hover:bg-sky-700 text-white text-sm font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Anunciar Lanche
        </button>
      </div>

      {/* Category Filter Tabs */}
      <div
        className="flex items-center gap-2 overflow-x-auto no-scrollbar py-1"
        role="tablist"
        aria-label="Filtrar lanches por categoria"
      >
        {SNACK_FILTERS.map((cat) => {
          const active = selectedCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedCategory(cat)}
              className={`min-h-[42px] px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-slate-900 dark:bg-sky-600 text-white'
                  : 'bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Product Grid */}
      {filteredSnacks.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-10 text-center">
          <ShoppingBag className="w-10 h-10 text-slate-300 dark:text-slate-600 mx-auto mb-3" />
          <p className="text-base font-semibold text-slate-900 dark:text-slate-100">
            Sem lanches anunciados nesta categoria neste momento
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Podes anunciar o teu próprio lanche clicando em &ldquo;+ Anunciar Lanche&rdquo;.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
          {filteredSnacks.map((snack) => {
            const isSoldOut = snack.availability === 'Esgotado';
            const isLowStock = snack.availability === 'Poucas unidades';
            const imageFailed = brokenImages[snack.id] || !snack.imageUrl;
            const isOwner = snack.sellerId === currentUser.id;

            return (
              <article
                key={snack.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  {/* 4:3 Product Image with Resilient Fallback */}
                  <div className="relative aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    {!imageFailed ? (
                      <img
                        src={snack.imageUrl}
                        alt={snack.name}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [snack.id]: true }))
                        }
                        className={`w-full h-full object-cover ${
                          isSoldOut ? 'opacity-60 grayscale-[35%]' : ''
                        }`}
                      />
                    ) : (
                      <div className="w-full h-full bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-900 flex flex-col items-center justify-center p-4 text-slate-500 dark:text-slate-400">
                        <UtensilsCrossed className="w-8 h-8 mb-2 text-slate-400 dark:text-slate-500" />
                        <span className="text-xs font-medium text-center">{snack.name}</span>
                      </div>
                    )}
                  </div>

                  {/* Card Details */}
                  <div className="p-4 sm:p-5">
                    {/* Availability & Category Metadata Line */}
                    <div className="flex items-center justify-between gap-2 text-xs mb-2">
                      <span
                        className={`inline-flex items-center gap-1.5 font-semibold ${
                          isSoldOut
                            ? 'text-slate-500 dark:text-slate-400'
                            : isLowStock
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {isSoldOut ? (
                          <XCircle className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                        ) : isLowStock ? (
                          <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        ) : (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                        {snack.availability}
                      </span>

                      <span className="text-slate-500 dark:text-slate-400 font-medium">
                        {snack.category}
                      </span>
                    </div>

                    {/* Title & Price */}
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100 leading-snug">
                        {snack.name}
                      </h2>
                      <span className="font-mono tabular-nums text-base font-bold text-blue-900 dark:text-sky-400 whitespace-nowrap shrink-0">
                        {formatKz(snack.priceKz)}
                      </span>
                    </div>

                    <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1.5 line-clamp-2">
                      {snack.description}
                    </p>

                    {/* Location & Seller */}
                    <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2 text-xs text-slate-600 dark:text-slate-400">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400 shrink-0" />
                        <span className="truncate">
                          Turno {snack.shift} · {snack.deliveryLocation}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <div
                          className="w-5 h-5 rounded-full text-white text-[10px] font-semibold flex items-center justify-center shrink-0"
                          style={avatarStyle(snack.sellerAvatarColor, snack.sellerId)}
                        >
                          {getInitials(snack.sellerName)}
                        </div>
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {snack.sellerName} {isOwner ? '(O teu anúncio)' : ''}
                        </span>
                        {snack.sellerVerified && (
                          <BadgeCheck className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Owner Management or Order CTA */}
                <div className="px-4 pb-4 sm:px-5 sm:pb-5">
                  {isOwner ? (
                    <div className="flex items-center gap-2">
                      <select
                        aria-label="Atualizar disponibilidade do lanche"
                        value={snack.availability}
                        onChange={(e) =>
                          onUpdateSnackAvailability(snack.id, e.target.value as SnackAvailability)
                        }
                        className="flex-1 min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-sky-600"
                      >
                        {AVAILABILITY_OPTIONS.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => onRemoveSnack(snack.id)}
                        aria-label="Remover anúncio"
                        className="min-h-[44px] min-w-[44px] px-3 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 flex items-center justify-center cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      disabled={isSoldOut}
                      onClick={() => onOrderSnack(snack)}
                      className={`w-full min-h-[44px] px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors flex items-center justify-center gap-2 ${
                        isSoldOut
                          ? 'bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 cursor-not-allowed'
                          : 'bg-sky-600 hover:bg-sky-700 text-white cursor-pointer'
                      }`}
                    >
                      <MessageCircle className="w-4 h-4" />
                      {isSoldOut ? 'Indisponível agora' : 'Encomendar'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal / Bottom Sheet: + Anunciar Lanche */}
      {isModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="modal-anunciar-title"
        >
          <div className="w-full sm:max-w-lg bg-white dark:bg-slate-900 rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 max-h-[90vh] overflow-y-auto p-5 sm:p-6 shadow-xl">
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

            <div className="flex items-center justify-between gap-4 mb-5">
              <div>
                <h2
                  id="modal-anunciar-title"
                  className="font-display text-lg font-bold text-slate-900 dark:text-slate-100"
                >
                  Anunciar Lanche na UMA
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Visível para todos os estudantes do campus.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                aria-label="Fechar janela"
                className="min-w-[44px] min-h-[44px] rounded-xl text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSnack} className="space-y-4">
              <div>
                <label
                  htmlFor="snack-name"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Nome do Produto
                </label>
                <input
                  id="snack-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex: Rissóis de Atum (4 un.)"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="snack-price"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Preço (Kz)
                  </label>
                  <input
                    id="snack-price"
                    type="text"
                    inputMode="numeric"
                    value={priceKz}
                    onChange={(e) => setPriceKz(e.target.value.replace(/\D/g, ''))}
                    placeholder="1000"
                    className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 font-mono tabular-nums text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                  />
                </div>

                <div>
                  <label
                    htmlFor="snack-category"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Categoria
                  </label>
                  <select
                    id="snack-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as SnackCategory)}
                    className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                  >
                    {SNACK_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="snack-shift"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Turno de Entrega
                  </label>
                  <select
                    id="snack-shift"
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
                    htmlFor="snack-building"
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    Edifício
                  </label>
                  <select
                    id="snack-building"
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

              <div>
                <label
                  htmlFor="snack-spot"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Ponto de Encontro / Sala
                </label>
                <input
                  id="snack-spot"
                  type="text"
                  value={spotDetail}
                  onChange={(e) => setSpotDetail(e.target.value)}
                  placeholder="Ex: Pátio Central ou Entrada do Bloco"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Foto do Lanche (opcional)
                </span>
                <label className="min-h-[44px] px-3.5 py-2 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 hover:border-sky-500 flex items-center gap-2.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoSelect}
                    className="sr-only"
                  />
                  <ImagePlus className="w-4 h-4 text-sky-600 dark:text-sky-400 shrink-0" />
                  <span className="truncate">
                    {customImageName
                      ? `Foto selecionada: ${customImageName}`
                      : 'Carregar fotografia real do produto (usa foto padrão se omitido)'}
                  </span>
                </label>
              </div>

              <div>
                <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Estado de Disponibilidade
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {AVAILABILITY_OPTIONS.map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setAvailability(status)}
                      className={`min-h-[42px] px-2 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                        availability === status
                          ? 'border-blue-900 dark:border-sky-600 bg-blue-900 dark:bg-sky-600 text-white'
                          : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'
                      }`}
                    >
                      {status}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label
                  htmlFor="snack-desc"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  Descrição curta (opcional)
                </label>
                <textarea
                  id="snack-desc"
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Ex: Acabados de fazer, aceito transferência ou dinheiro em mão."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 text-sm resize-none focus:outline-none focus:ring-2 focus:ring-sky-600"
                />
              </div>

              {formError && (
                <p className="text-sm text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-xl px-3.5 py-2">
                  {formError}
                </p>
              )}

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-medium cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-slate-900 dark:bg-sky-600 dark:hover:bg-sky-700 text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Publicar na Lanchonete
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
