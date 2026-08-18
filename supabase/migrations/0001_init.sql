-- StageFlow — schema inicial (instância única, sem multi-empresa)
--
-- Baseado em docs/modelo-de-dados.md (Parte 2) e docs/perfis-de-acesso.md,
-- removendo empresa_id porque a decisão de escopo (ver README) foi
-- "uso interno de uma locadora só" — não SaaS multi-empresa.
--
-- Regras de negócio referenciadas como RN-XX vêm de docs/regras-de-negocio.md.
--
-- AVISO: as políticas de RLS abaixo são uma primeira passada, pensadas para
-- espelhar a matriz de docs/perfis-de-acesso.md. Elas ainda não cobrem as
-- operações compostas (aprovar orçamento, confirmar retirada, registrar
-- devolução, aprovar conferência, receber compra) — essas seguem sendo a
-- próxima etapa, como funções RPC (security definer) que fazem a mesma
-- transação atômica que a POC faz em JavaScript.

create extension if not exists "pgcrypto";

-- =========================================================
-- ENUMS
-- =========================================================
create type perfil_usuario as enum ('admin', 'separador');
create type status_equipamento as enum ('disponivel', 'reservado', 'alugado', 'em_conferencia', 'manutencao');
create type status_orcamento as enum ('rascunho', 'aprovado', 'cancelado');
create type status_pedido as enum ('separacao', 'em_locacao', 'aguardando_conferencia', 'finalizado', 'cancelado');
create type status_conferencia as enum ('pendente', 'aprovada');
create type estado_item_conferencia as enum ('ok', 'danificado', 'faltante');
create type status_conta_receber as enum ('pendente', 'recebido', 'cancelado');
create type status_conta_pagar as enum ('pendente', 'pago');
create type status_compra as enum ('pendente', 'recebida');
create type status_nfse as enum ('nao_emitida', 'emitida');

-- =========================================================
-- SEQUÊNCIAS DE NUMERAÇÃO — mesmos prefixos e faixas da POC
-- =========================================================
create sequence seq_orcamento start 1000;
create sequence seq_pedido start 5000;
create sequence seq_conferencia start 6000;
create sequence seq_compra start 7000;
create sequence seq_conta_pagar start 8000;
create sequence seq_conta_receber start 9000;

-- =========================================================
-- PERFIS DE ACESSO (docs/perfis-de-acesso.md)
-- =========================================================
create table profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null,
  perfil perfil_usuario not null default 'separador',
  ativo boolean not null default true,
  ultimo_acesso timestamptz,
  criado_em timestamptz not null default now()
);

comment on table profiles is 'Um registro por usuário autenticado. Perfil controla o que a UI mostra e o que o RLS permite.';

-- cria o profile automaticamente quando alguém se cadastra pelo Supabase Auth
create function handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, nome, perfil)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', new.email),
    coalesce((new.raw_user_meta_data ->> 'perfil')::perfil_usuario, 'separador')
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- helpers usados nas políticas de RLS
create function is_admin()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and perfil = 'admin' and ativo
  );
$$;

create function is_separador()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and perfil = 'separador' and ativo
  );
$$;

-- =========================================================
-- CATÁLOGO E PATRIMÔNIO
-- =========================================================
create table categorias (
  id uuid primary key default gen_random_uuid(),
  nome text not null unique
);

create table modelos_equipamento (
  id uuid primary key default gen_random_uuid(),
  categoria_id uuid not null references categorias (id),
  nome text not null,
  fabricante text,
  valor_dia_padrao numeric(12, 2) not null default 0,
  valor_custo_referencia numeric(12, 2) not null default 0,
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  unique (categoria_id, nome)
);

-- RN-01 / RN-02: cada unidade física é um registro próprio, com patrimônio único
create table equipamentos (
  id uuid primary key default gen_random_uuid(),
  modelo_id uuid not null references modelos_equipamento (id),
  patrimonio text not null unique,
  numero_serie text,
  status status_equipamento not null default 'disponivel',
  valor_custo numeric(12, 2) not null default 0,
  valor_dia numeric(12, 2) not null default 0,
  data_aquisicao date,
  vezes_locado integer not null default 0,
  observacoes text,
  criado_em timestamptz not null default now()
);

create index idx_equipamentos_status on equipamentos (status);
create index idx_equipamentos_modelo_status on equipamentos (modelo_id, status);

-- =========================================================
-- COMERCIAL
-- =========================================================
create table clientes (
  id uuid primary key default gen_random_uuid(),
  tipo_pessoa text check (tipo_pessoa in ('fisica', 'juridica')),
  nome text not null,
  documento text,
  telefone text,
  email text,
  contato_nome text,
  endereco text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

create table locais_evento (
  id uuid primary key default gen_random_uuid(),
  cliente_id uuid not null references clientes (id) on delete cascade,
  apelido text not null,
  endereco text,
  observacoes_acesso text
);

create table fornecedores (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  documento text,
  categoria_id uuid references categorias (id),
  telefone text,
  contato_nome text,
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

-- RN-06/RN-07/RN-09/RN-10: nasce em rascunho, editável; período de locação
-- (data_retirada/data_devolucao_prevista) já corrige o gap RN-07/RN-09 da POC
create table orcamentos (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('ORC-' || nextval('seq_orcamento')),
  cliente_id uuid not null references clientes (id),
  local_evento_id uuid references locais_evento (id),
  data_retirada date not null,
  data_devolucao_prevista date not null,
  status status_orcamento not null default 'rascunho',
  desconto numeric(12, 2) not null default 0,
  valor_frete numeric(12, 2) not null default 0,
  observacoes text,
  criado_por uuid references profiles (id),
  criado_em timestamptz not null default now(),
  aprovado_em timestamptz,
  validade_ate date,
  check (data_devolucao_prevista >= data_retirada)
);

create index idx_orcamentos_status on orcamentos (status);
create index idx_orcamentos_data_retirada on orcamentos (data_retirada);

-- RN-08: item guarda o modelo (agora por FK, não texto livre) + quantidade/dias
create table orcamento_itens (
  id uuid primary key default gen_random_uuid(),
  orcamento_id uuid not null references orcamentos (id) on delete cascade,
  modelo_id uuid not null references modelos_equipamento (id),
  quantidade integer not null check (quantidade > 0),
  valor_dia_unitario numeric(12, 2) not null,
  dias integer not null default 1 check (dias > 0),
  subtotal numeric(12, 2) generated always as (quantidade * valor_dia_unitario * dias) stored
);

-- =========================================================
-- OPERAÇÃO
-- =========================================================
create table pedidos (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('PED-' || nextval('seq_pedido')),
  orcamento_id uuid not null references orcamentos (id),
  cliente_id uuid not null references clientes (id),
  data_retirada date not null,
  data_devolucao_prevista date not null,
  data_devolucao_real date,
  status status_pedido not null default 'separacao',
  valor_total numeric(12, 2) not null,
  criado_em timestamptz not null default now()
);

create index idx_pedidos_status on pedidos (status);
create index idx_pedidos_data_retirada on pedidos (data_retirada);

-- a "lista de separação" — uma linha por unidade a separar (RN-12/RN-13)
create table pedido_alocacoes (
  id uuid primary key default gen_random_uuid(),
  pedido_id uuid not null references pedidos (id) on delete cascade,
  modelo_id uuid not null references modelos_equipamento (id),
  equipamento_id uuid references equipamentos (id), -- nulo = pendente (RN-13, sem estoque)
  separado boolean not null default false,
  separado_por uuid references profiles (id),
  separado_em timestamptz
);

create index idx_pedido_alocacoes_pedido on pedido_alocacoes (pedido_id);
create index idx_pedido_alocacoes_equipamento on pedido_alocacoes (equipamento_id);

create table conferencias (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('CONF-' || nextval('seq_conferencia')),
  pedido_id uuid not null references pedidos (id),
  status status_conferencia not null default 'pendente',
  conferido_por uuid references profiles (id),
  conferido_em timestamptz,
  criado_em timestamptz not null default now()
);

-- RN-20: três destinos (ok/danificado/faltante) — valor_cobranca_avaria
-- abre a porta para cobrar o cliente (gap apontado na RN-20/RN-21)
create table conferencia_itens (
  id uuid primary key default gen_random_uuid(),
  conferencia_id uuid not null references conferencias (id) on delete cascade,
  equipamento_id uuid not null references equipamentos (id),
  estado estado_item_conferencia not null default 'ok',
  observacao text,
  valor_cobranca_avaria numeric(12, 2)
);

-- =========================================================
-- FINANCEIRO
-- =========================================================
create table contas_receber (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('CR-' || nextval('seq_conta_receber')),
  pedido_id uuid not null references pedidos (id),
  cliente_id uuid not null references clientes (id),
  parcela integer not null default 1,
  total_parcelas integer not null default 1,
  valor numeric(12, 2) not null,
  vencimento date not null,
  data_pagamento date,
  forma_pagamento text,
  status status_conta_receber not null default 'pendente',
  nfse_numero text,
  nfse_status status_nfse not null default 'nao_emitida'
);

create index idx_contas_receber_status_vencimento on contas_receber (status, vencimento);

create table compras (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('COMPRA-' || nextval('seq_compra')),
  fornecedor_id uuid not null references fornecedores (id),
  status status_compra not null default 'pendente',
  data_pedido date not null default current_date,
  data_recebimento date,
  valor_total numeric(12, 2) not null
);

create table compra_itens (
  id uuid primary key default gen_random_uuid(),
  compra_id uuid not null references compras (id) on delete cascade,
  modelo_id uuid not null references modelos_equipamento (id),
  quantidade integer not null check (quantidade > 0),
  valor_unitario numeric(12, 2) not null
);

create table contas_pagar (
  id uuid primary key default gen_random_uuid(),
  numero text not null unique default ('CP-' || nextval('seq_conta_pagar')),
  compra_id uuid not null references compras (id),
  fornecedor_id uuid not null references fornecedores (id),
  valor numeric(12, 2) not null,
  vencimento date,
  data_pagamento date,
  status status_conta_pagar not null default 'pendente'
);

-- =========================================================
-- AUDITORIA — ausente na POC, obrigatória com mais de um usuário
-- =========================================================
create table log_eventos (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid references profiles (id),
  entidade text not null,
  entidade_id uuid not null,
  acao text not null,
  dados_antes jsonb,
  dados_depois jsonb,
  criado_em timestamptz not null default now()
);

create index idx_log_eventos_entidade on log_eventos (entidade, entidade_id);

-- =========================================================
-- ROW LEVEL SECURITY
-- =========================================================
alter table profiles enable row level security;
alter table categorias enable row level security;
alter table modelos_equipamento enable row level security;
alter table equipamentos enable row level security;
alter table clientes enable row level security;
alter table locais_evento enable row level security;
alter table fornecedores enable row level security;
alter table orcamentos enable row level security;
alter table orcamento_itens enable row level security;
alter table pedidos enable row level security;
alter table pedido_alocacoes enable row level security;
alter table conferencias enable row level security;
alter table conferencia_itens enable row level security;
alter table contas_receber enable row level security;
alter table contas_pagar enable row level security;
alter table compras enable row level security;
alter table compra_itens enable row level security;
alter table log_eventos enable row level security;

-- ---- profiles ----
create policy "usuario vê o próprio perfil" on profiles for select using (id = auth.uid());
create policy "admin vê e gerencia todos os perfis" on profiles for all using (is_admin()) with check (is_admin());

-- ---- tabelas de acesso restrito ao Administrador
-- (Dashboard, Estoque, Clientes, Fornecedores, Orçamentos, Financeiro,
-- Compras — nenhuma delas aparece para o perfil Separador na matriz de
-- docs/perfis-de-acesso.md)
create policy "admin gerencia categorias" on categorias for all using (is_admin()) with check (is_admin());
create policy "admin gerencia modelos" on modelos_equipamento for all using (is_admin()) with check (is_admin());
create policy "admin gerencia clientes" on clientes for all using (is_admin()) with check (is_admin());
create policy "admin gerencia locais_evento" on locais_evento for all using (is_admin()) with check (is_admin());
create policy "admin gerencia fornecedores" on fornecedores for all using (is_admin()) with check (is_admin());
create policy "admin gerencia orcamentos" on orcamentos for all using (is_admin()) with check (is_admin());
create policy "admin gerencia orcamento_itens" on orcamento_itens for all using (is_admin()) with check (is_admin());
create policy "admin gerencia contas_receber" on contas_receber for all using (is_admin()) with check (is_admin());
create policy "admin gerencia contas_pagar" on contas_pagar for all using (is_admin()) with check (is_admin());
create policy "admin gerencia compras" on compras for all using (is_admin()) with check (is_admin());
create policy "admin gerencia compra_itens" on compra_itens for all using (is_admin()) with check (is_admin());
create policy "admin le log_eventos" on log_eventos for select using (is_admin());
create policy "sistema grava log_eventos" on log_eventos for insert with check (true);

-- ---- pedidos: admin vê tudo; separador só enxerga status "Separação"
-- (matriz: "Pedidos — Administrador: todos os status | Separador: somente Separação")
create policy "admin gerencia pedidos" on pedidos for all using (is_admin()) with check (is_admin());
create policy "separador ve pedidos em separacao" on pedidos for select
  using (is_separador() and status = 'separacao');
create policy "separador confirma retirada" on pedidos for update
  using (is_separador() and status = 'separacao')
  with check (is_separador() and status in ('separacao', 'em_locacao'));

-- ---- pedido_alocacoes: segue a visibilidade do pedido pai
create policy "admin gerencia pedido_alocacoes" on pedido_alocacoes for all using (is_admin()) with check (is_admin());
create policy "separador ve alocacoes do seu pedido" on pedido_alocacoes for select
  using (
    is_separador() and exists (
      select 1 from pedidos p where p.id = pedido_alocacoes.pedido_id and p.status = 'separacao'
    )
  );
create policy "separador marca item separado" on pedido_alocacoes for update
  using (
    is_separador() and exists (
      select 1 from pedidos p where p.id = pedido_alocacoes.pedido_id and p.status = 'separacao'
    )
  )
  with check (
    is_separador() and exists (
      select 1 from pedidos p where p.id = pedido_alocacoes.pedido_id and p.status = 'separacao'
    )
  );
-- Nota: RLS não restringe coluna a coluna — em tese o separador também
-- poderia trocar equipamento_id nessa política. Endurecer depois com um
-- trigger que rejeita mudança em qualquer coluna além de
-- separado/separado_por/separado_em.

-- ---- equipamentos: admin vê tudo; separador só as unidades referenciadas
-- pelos pedidos/conferências que ele tem permissão de ver (não é a tela de
-- Estoque — é o mínimo necessário para renderizar patrimônio/modelo nas
-- telas de Separação e Conferência)
create policy "admin gerencia equipamentos" on equipamentos for all using (is_admin()) with check (is_admin());
create policy "separador ve equipamentos do seu fluxo" on equipamentos for select
  using (
    is_separador() and (
      exists (
        select 1 from pedido_alocacoes pa join pedidos p on p.id = pa.pedido_id
        where pa.equipamento_id = equipamentos.id and p.status = 'separacao'
      )
      or exists (
        select 1 from conferencia_itens ci
        where ci.equipamento_id = equipamentos.id
      )
    )
  );
create policy "separador atualiza status durante retirada" on equipamentos for update
  using (
    is_separador() and exists (
      select 1 from pedido_alocacoes pa join pedidos p on p.id = pa.pedido_id
      where pa.equipamento_id = equipamentos.id and p.status = 'separacao'
    )
  )
  with check (is_separador() and status in ('alugado', 'reservado'));

-- ---- devoluções / conferência: ambos os perfis têm acesso pleno
-- (matriz: "Devoluções/Conferência — Administrador ✅ | Separador ✅")
create policy "admin gerencia conferencias" on conferencias for all using (is_admin()) with check (is_admin());
create policy "separador ve e aprova conferencias" on conferencias for select using (is_separador());
create policy "separador atualiza conferencias" on conferencias for update
  using (is_separador()) with check (is_separador());

create policy "admin gerencia conferencia_itens" on conferencia_itens for all using (is_admin()) with check (is_admin());
create policy "separador ve itens de conferencia" on conferencia_itens for select using (is_separador());
create policy "separador classifica itens" on conferencia_itens for update
  using (is_separador()) with check (is_separador());
-- Nota: criação de conferência (registrar devolução) fica só com admin por
-- ora, porque no desenho atual o separador nunca alcança um pedido em
-- "Em Locação" (sua visão é restrita a "Separação"). Se a operação real
-- exigir que o separador também registre devoluções, adicionar policy de
-- insert aqui e uma policy de select mais ampla em `pedidos`.
