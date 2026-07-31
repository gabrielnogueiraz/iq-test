-- =============================================================================
-- Levty Treino — esquema inicial
-- Rode este arquivo inteiro no SQL Editor do Supabase (uma vez).
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- perfis: 1:1 com auth.users
-- -----------------------------------------------------------------------------
create table if not exists public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  apelido text not null check (char_length(apelido) between 2 and 40),
  avatar_url text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- tentativas: uma sessão de simulado completo ou de prática por tema
-- -----------------------------------------------------------------------------
create table if not exists public.tentativas (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references auth.users (id) on delete cascade,
  tipo text not null check (tipo in ('simulado', 'pratica')),
  nivel text check (nivel in ('facil', 'medio', 'dificil')),
  tema text,
  total_questoes int not null,
  duracao_segundos int not null,
  acertos int,
  pontuacao numeric(5, 4),
  tempo_gasto_segundos int,
  -- snapshot das questões geradas, para que a revisão mostre exatamente o que
  -- foi respondido mesmo que os geradores mudem depois
  questoes jsonb not null,
  iniciado_em timestamptz not null default now(),
  finalizado_em timestamptz,
  constraint tentativa_simulado_tem_nivel
    check (tipo <> 'simulado' or nivel is not null),
  constraint tentativa_pratica_tem_tema
    check (tipo <> 'pratica' or tema is not null)
);

create index if not exists tentativas_usuario_idx
  on public.tentativas (usuario_id, iniciado_em desc);
create index if not exists tentativas_ranking_idx
  on public.tentativas (tipo, pontuacao desc)
  where finalizado_em is not null;

-- -----------------------------------------------------------------------------
-- respostas: uma linha por questão respondida (ou pulada) dentro de uma tentativa
-- -----------------------------------------------------------------------------
create table if not exists public.respostas (
  id uuid primary key default gen_random_uuid(),
  tentativa_id uuid not null references public.tentativas (id) on delete cascade,
  usuario_id uuid not null references auth.users (id) on delete cascade,
  indice int not null,
  tema text not null,
  subtema text not null,
  nivel text not null check (nivel in ('facil', 'medio', 'dificil')),
  alternativa_marcada text,
  alternativa_correta text not null,
  correta boolean not null,
  tempo_segundos int not null default 0,
  questao jsonb not null,
  criado_em timestamptz not null default now(),
  unique (tentativa_id, indice)
);

create index if not exists respostas_usuario_tema_idx
  on public.respostas (usuario_id, tema);
create index if not exists respostas_tentativa_idx
  on public.respostas (tentativa_id, indice);

-- -----------------------------------------------------------------------------
-- Row Level Security
-- -----------------------------------------------------------------------------
alter table public.perfis enable row level security;
alter table public.tentativas enable row level security;
alter table public.respostas enable row level security;

drop policy if exists "perfis: leitura pública" on public.perfis;
create policy "perfis: leitura pública"
  on public.perfis for select
  using (true);

drop policy if exists "perfis: dono insere" on public.perfis;
create policy "perfis: dono insere"
  on public.perfis for insert
  with check (auth.uid() = id);

drop policy if exists "perfis: dono atualiza" on public.perfis;
create policy "perfis: dono atualiza"
  on public.perfis for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "tentativas: dono lê" on public.tentativas;
create policy "tentativas: dono lê"
  on public.tentativas for select
  using (auth.uid() = usuario_id);

drop policy if exists "tentativas: dono insere" on public.tentativas;
create policy "tentativas: dono insere"
  on public.tentativas for insert
  with check (auth.uid() = usuario_id);

drop policy if exists "tentativas: dono atualiza" on public.tentativas;
create policy "tentativas: dono atualiza"
  on public.tentativas for update
  using (auth.uid() = usuario_id)
  with check (auth.uid() = usuario_id);

drop policy if exists "tentativas: dono apaga" on public.tentativas;
create policy "tentativas: dono apaga"
  on public.tentativas for delete
  using (auth.uid() = usuario_id);

drop policy if exists "respostas: dono lê" on public.respostas;
create policy "respostas: dono lê"
  on public.respostas for select
  using (auth.uid() = usuario_id);

drop policy if exists "respostas: dono insere" on public.respostas;
create policy "respostas: dono insere"
  on public.respostas for insert
  with check (auth.uid() = usuario_id);

-- -----------------------------------------------------------------------------
-- Perfil criado automaticamente no cadastro
-- -----------------------------------------------------------------------------
create or replace function public.criar_perfil_para_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.perfis (id, apelido, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'apelido'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      nullif(trim(new.raw_user_meta_data ->> 'name'), ''),
      split_part(new.email, '@', 1),
      'Candidato'
    ),
    new.raw_user_meta_data ->> 'avatar_url'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists ao_criar_usuario on auth.users;
create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_para_novo_usuario();

-- -----------------------------------------------------------------------------
-- atualizado_em automático
-- -----------------------------------------------------------------------------
create or replace function public.tocar_atualizado_em()
returns trigger
language plpgsql
as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;

drop trigger if exists perfis_atualizado_em on public.perfis;
create trigger perfis_atualizado_em
  before update on public.perfis
  for each row execute function public.tocar_atualizado_em();

-- -----------------------------------------------------------------------------
-- Ranking global: agregação sobre tentativas (não é tabela redundante).
-- SECURITY DEFINER porque o leaderboard é público e agregado, enquanto a RLS
-- de `tentativas` restringe a leitura bruta ao dono de cada linha.
-- -----------------------------------------------------------------------------
create or replace function public.ranking_global(limite int default 100)
returns table (
  usuario_id uuid,
  apelido text,
  avatar_url text,
  melhor_pontuacao numeric,
  melhor_nivel text,
  melhor_acertos int,
  total_simulados bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with melhores as (
    select distinct on (t.usuario_id)
      t.usuario_id,
      t.pontuacao,
      t.nivel,
      t.acertos
    from public.tentativas t
    where t.tipo = 'simulado'
      and t.finalizado_em is not null
      and t.pontuacao is not null
    order by t.usuario_id, t.pontuacao desc, t.finalizado_em asc
  ),
  totais as (
    select usuario_id, count(*) as total
    from public.tentativas
    where tipo = 'simulado' and finalizado_em is not null
    group by usuario_id
  )
  select
    m.usuario_id,
    coalesce(p.apelido, 'Candidato') as apelido,
    p.avatar_url,
    m.pontuacao as melhor_pontuacao,
    m.nivel as melhor_nivel,
    m.acertos as melhor_acertos,
    coalesce(tt.total, 0) as total_simulados
  from melhores m
  left join public.perfis p on p.id = m.usuario_id
  left join totais tt on tt.usuario_id = m.usuario_id
  order by m.pontuacao desc, m.acertos desc, p.apelido asc
  limit greatest(1, least(limite, 500));
$$;

revoke all on function public.ranking_global(int) from public;
grant execute on function public.ranking_global(int) to anon, authenticated;
