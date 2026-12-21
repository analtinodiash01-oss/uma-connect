-- UMA Connect — Schema PostgreSQL para Supabase
-- Executa este script no SQL Editor do teu projeto Supabase.

create extension if not exists "pgcrypto";

create table if not exists public.uma_profiles (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid references auth.users(id) on delete cascade,
  first_name text not null,
  last_name text not null,
  student_number text not null unique,
  course text not null,
  academic_year text not null,
  turma text not null,
  room text not null,
  shift text not null check (shift in ('Manhã', 'Tarde', 'Noite')),
  building text not null check (building in ('Edifício M', 'Edifício I', 'Edifício U', 'Edifício T')),
  verification_status text not null default 'Aguardando Verificação'
    check (verification_status in ('Verificado UMA', 'Aguardando Verificação', 'Rejeitado')),
  verification_method text check (verification_method in ('comprovativo', 'convite', 'institucional')),
  document_name text,
  invite_code text unique,
  referred_by_code text,
  avatar_color text not null default '#1E3A8A',
  wallpaper_preset text not null default 'campus-luanda',
  theme_mode text not null default 'light' check (theme_mode in ('light', 'dark')),
  created_at timestamptz not null default now()
);

create table if not exists public.uma_verification_requests (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.uma_profiles(id) on delete cascade,
  document_name text not null,
  document_preview_url text,
  status text not null default 'Pendente' check (status in ('Pendente', 'Aprovado', 'Rejeitado')),
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.uma_posts (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references public.uma_profiles(id) on delete cascade,
  category text not null check (category in ('Geral', 'Aviso de Aula', 'Achados & Perdidos', 'Evento')),
  content text not null,
  likes_count integer not null default 0,
  created_at timestamptz not null default now()
);

create table if not exists public.uma_post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.uma_posts(id) on delete cascade,
  author_id uuid not null references public.uma_profiles(id) on delete cascade,
  content text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.uma_snacks (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.uma_profiles(id) on delete cascade,
  name text not null,
  price_kz integer not null check (price_kz >= 50),
  category text not null check (category in ('Gelados', 'Rissóis', 'Bolinhos', 'Doces')),
  delivery_location text not null,
  shift text not null check (shift in ('Manhã', 'Tarde', 'Noite')),
  availability text not null default 'Disponível agora'
    check (availability in ('Disponível agora', 'Poucas unidades', 'Esgotado')),
  image_url text,
  description text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.uma_conversations (
  id uuid primary key default gen_random_uuid(),
  is_group boolean not null default false,
  title text not null,
  course text not null,
  shift text not null check (shift in ('Manhã', 'Tarde', 'Noite')),
  building text not null,
  group_type text check (group_type in ('Estudo', 'Turma', 'Projeto', 'Comunidade')),
  group_description text,
  member_ids uuid[] not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.uma_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.uma_conversations(id) on delete cascade,
  sender_id uuid not null references public.uma_profiles(id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

-- Ativar Row Level Security (RLS)
alter table public.uma_profiles enable row level security;
alter table public.uma_verification_requests enable row level security;
alter table public.uma_posts enable row level security;
alter table public.uma_post_comments enable row level security;
alter table public.uma_snacks enable row level security;
alter table public.uma_conversations enable row level security;
alter table public.uma_messages enable row level security;

-- Políticas base para utilizadores autenticados
create policy "Perfis visíveis para estudantes autenticados"
  on public.uma_profiles for select to authenticated using (true);

create policy "Estudante atualiza o próprio perfil"
  on public.uma_profiles for update to authenticated
  using (auth.uid() = auth_user_id);

create policy "Publicações visíveis para autenticados"
  on public.uma_posts for select to authenticated using (true);

create policy "Estudante cria publicação"
  on public.uma_posts for insert to authenticated
  with check (exists (select 1 from public.uma_profiles p where p.id = author_id and p.auth_user_id = auth.uid()));

create policy "Lanches visíveis para autenticados"
  on public.uma_snacks for select to authenticated using (true);

create policy "Estudante anuncia lanche"
  on public.uma_snacks for insert to authenticated
  with check (exists (select 1 from public.uma_profiles p where p.id = seller_id and p.auth_user_id = auth.uid()));
