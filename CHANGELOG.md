# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

## [Unreleased] — início da reescrita real

### Decisão

- Escopo revisado de "SaaS multi-empresa" para "uso interno de uma locadora só" — ver seção "Decisão de escopo" no `README.md`. Schema relacional feito **sem** `empresa_id`.

### Incluído

- `web/`: projeto Next.js (App Router, TypeScript, Tailwind v4, shadcn/ui) com a paleta âmbar/papel da POC portada para `globals.css`
- `web/src/lib/supabase/`: clients Supabase para browser e server (padrão `@supabase/ssr`, `getAll`/`setAll` de cookies)
- `web/src/proxy.ts`: renovação de sessão e proteção de rotas (Next.js 16 renomeou `middleware.ts` para `proxy.ts`)
- Login real com Supabase Auth (`web/src/app/login/`) e página inicial mínima confirmando login + leitura de `profiles` com RLS ativo
- `supabase/migrations/0001_init.sql`: schema completo (catálogo, comercial, operação, financeiro, auditoria) com Row Level Security espelhando `docs/perfis-de-acesso.md`
- `supabase/seed.sql`: mesmo catálogo de demonstração da POC (12 modelos, 3 clientes, 3 fornecedores), adaptado ao schema relacional

- `web/src/app/(app)/`: shell autenticado (sidebar + navegação) e dashboard com contagens reais
- Módulo **Estoque**: listagem com busca e filtro por status, criação de modelo de equipamento, criação de unidade (com geração automática de patrimônio — RN-02), edição de patrimônio/valores/status
- Módulo **Clientes**: listagem com busca, cadastro
- Módulo **Orçamentos**: listagem com busca, criação e edição com múltiplos itens (só em rascunho), cancelamento, e aprovação — RN-11 a RN-14 implementadas como função de banco (`aprovar_orcamento`, `supabase/migrations/0002_aprovar_orcamento.sql`), atômica: gera o pedido com valor congelado, aloca unidades disponíveis por modelo (linha pendente para o que faltar, sem bloquear — RN-13), e cria a conta a receber
- `web/src/lib/auth.ts`: `requireProfile`/`requireAdmin`, checagem de perfil no lado do servidor (além do RLS)
- `web/src/lib/use-server-action.ts`: hook para chamar Server Actions a partir de formulários em modal sem cair no padrão "state + useEffect" que o `react-hooks/set-state-in-effect` rejeita

### Ainda não incluído

- Fornecedores, Pedidos (tela de separação), Devoluções, Financeiro, Compras
- Funções de banco para as demais operações compostas (confirmar retirada, registrar devolução, aprovar conferência, receber compra — RN-15 a RN-28)
- Geração de PDF na versão real

## [0.1.0] — POC inicial

Primeira versão versionada. Corresponde ao arquivo `poc_sistema_locacao.html` gerado em sessão local do Claude, preservado sem alteração em `poc/index.html`.

### Incluído

- Dashboard com 4 KPIs, pedidos ativos e vencimentos próximos
- Estoque com patrimônio individual, 5 status, busca e filtros por status
- Cadastro de clientes com local de evento e responsável
- Cadastro de fornecedores por categoria
- Orçamento com catálogo, múltiplos itens, observações e filtros por cliente e período
- Aprovação de orçamento gerando pedido, lista de separação e conta a receber
- Alocação automática de unidades disponíveis, com aviso de estoque insuficiente
- Checklist de separação com barra de progresso e travamento até 100%
- Registro de devolução gerando ordem de conferência
- Conferência com classificação por item (OK / Danificado / Faltante) e retorno ao estoque
- Financeiro com contas a receber e a pagar, baixa manual e marcação de NF-e
- Compras gerando conta a pagar e criando unidades no estoque ao receber
- Dois perfis de acesso (Administrador e Separador de Materiais) com ocultação de valores
- Exportação de PDF: orçamento para o cliente e lista de separação para o galpão
- Dados de demonstração: 12 modelos de equipamento, 3 clientes, 3 fornecedores, 12 orçamentos

### Limitações desta versão

- Dados em memória: nada é salvo ao recarregar a página
- Sem autenticação real, sem servidor, usuário único
- Total não considera número de dias de locação
- NF-e apenas simulada

Detalhamento completo em `docs/limitacoes-conhecidas.md`.

### Documentação adicionada neste commit

- `README.md`
- `docs/modelo-de-dados.md`
- `docs/regras-de-negocio.md` (31 regras numeradas, extraídas do código)
- `docs/perfis-de-acesso.md`
- `docs/limitacoes-conhecidas.md` (29 gaps priorizados)
- `docs/roadmap-produto.md`
