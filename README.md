# StageFlow

**Sistema de gestão para locadoras de equipamentos de eventos** — som, imagem e estrutura.

Cobre o ciclo completo da operação: cadastro de patrimônio, orçamento ao cliente, aprovação, separação física dos materiais, retirada, devolução, conferência técnica e financeiro (contas a receber e a pagar), além de compras para reposição de estoque.

| | |
|---|---|
| **Estágio** | POC (v0.1, em `poc/`) + início da reescrita real em `web/` + `supabase/` |
| **Objetivo de produto** | Uso interno de uma única locadora (não SaaS — ver decisão abaixo) |
| **Tecnologia da POC** | HTML/CSS/JavaScript puro, arquivo único, dados em memória |
| **Tecnologia da reescrita** | Next.js (App Router, TypeScript) + Supabase (Postgres, Auth, RLS) + Tailwind/shadcn-ui |
| **Idioma** | Português (pt-BR) |
| **Domínio** | Locação de equipamentos para eventos |

---

## Decisão de escopo (2026-08-18)

O `docs/roadmap-produto.md` original recomendava construir com `empresa_id`
desde a primeira migration, pensando em SaaS multi-empresa. Essa decisão foi
**revisitada nesta sessão**: o objetivo agora é uso interno de uma única
locadora. O schema em `supabase/migrations/0001_init.sql` reflete isso —
**sem** `empresa_id`, sem isolamento multi-tenant.

Se o plano voltar a ser vender para várias locadoras, migrar esse schema para
multi-empresa é retrabalho real (exatamente o custo que o roadmap original
tentava evitar). Ver `docs/roadmap-produto.md` para o desenho de referência
caso essa decisão seja revertida de novo.

---

## Como abrir

Abra `poc/index.html` em qualquer navegador (duplo clique). Não precisa instalar nada nem rodar servidor.

Na tela inicial, escolha um dos dois perfis para entrar:

- **Administrador** — acesso total, vê valores financeiros
- **Separador de Materiais** — vê apenas Pedidos (Separação) e Devoluções, com valores ocultos

> **Requer internet** para carregar as fontes do Google Fonts e a biblioteca jsPDF (usada na geração dos PDFs). Sem conexão o sistema abre e funciona, mas com fontes padrão do sistema e sem exportar PDF.

---

## Estado atual: o que funciona e o que não

### Funciona de verdade

- Cadastro e edição de equipamentos com **patrimônio individual** (cada unidade física é um registro próprio)
- Cadastro de clientes e fornecedores
- Montagem de orçamento com catálogo, múltiplos itens e observações
- Aprovação do orçamento gerando automaticamente **pedido + lista de separação + conta a receber**
- Alocação automática de unidades disponíveis por modelo, com aviso de estoque insuficiente
- Checklist de separação item a item, com barra de progresso e travamento até 100%
- Ciclo de status do equipamento acompanhando a operação
- Registro de devolução gerando **ordem de conferência**, com classificação por item (OK / Danificado / Faltante)
- Contas a receber e a pagar com baixa manual e marcação de NF-e
- Pedido de compra gerando conta a pagar; recebimento da compra criando as unidades no estoque
- **Exportação de PDF**: orçamento para o cliente e lista de separação para o galpão
- Dashboard com 4 KPIs, pedidos ativos e vencimentos próximos
- Filtros e busca em estoque, orçamentos e pedidos

### Não funciona (é POC)

- **Nada é salvo.** Ao recarregar a página, `seedData()` roda de novo e tudo que você cadastrou é perdido
- **Sem login real.** Os dois perfis são botões na tela inicial, sem usuário nem senha
- **Uma pessoa por vez.** Não há servidor — dois usuários não veem os mesmos dados
- **Sem período de locação.** O total é `quantidade × valor/dia`, sem multiplicar pelo número de dias
- **NF-e é simulada.** Apenas muda um rótulo de "Não emitida" para "Emitida"
- **Sem multi-empresa.** Todo o desenho assume uma única locadora

A lista completa e priorizada está em [`docs/limitacoes-conhecidas.md`](docs/limitacoes-conhecidas.md).

---

## Fluxo principal

```
  ORÇAMENTO (Rascunho)
        │  aprovar  ─────────────────────────────┐
        ▼                                        ▼
  PEDIDO (Separação)                   CONTA A RECEBER (Pendente)
        │  marcar todos os itens                 │  marcar recebido
        │  + confirmar retirada                  ▼
        ▼                              CONTA A RECEBER (Recebido)
  PEDIDO (Em Locação)
        │  registrar devolução
        ▼
  PEDIDO (Aguardando Conferência)  →  ORDEM DE CONFERÊNCIA (Pendente)
        │                                        │  classificar cada item
        │                                        ▼
        └──────────────────────────── ORDEM DE CONFERÊNCIA (Aprovada)
                                                 │
                                                 ▼
                                       PEDIDO (Finalizado)
```

Em paralelo, o ciclo de reposição:

```
  PEDIDO DE COMPRA (Pendente)  →  CONTA A PAGAR (Pendente)
        │  receber no estoque
        ▼
  PEDIDO DE COMPRA (Recebida)  →  N unidades criadas em Disponível
```

O detalhamento de cada regra está em [`docs/regras-de-negocio.md`](docs/regras-de-negocio.md).

---

## Estrutura do repositório

```
stageflow/
├── README.md                      ← este arquivo
├── CHANGELOG.md                   ← histórico de versões
├── .gitignore
├── poc/
│   └── index.html                 ← a POC original (1.857 linhas, ~100 KB) — não mexer, é a referência
├── docs/
│   ├── modelo-de-dados.md         ← entidades, campos e proposta de schema relacional
│   ├── regras-de-negocio.md       ← regras numeradas extraídas do código (RN-01 a RN-31)
│   ├── perfis-de-acesso.md        ← matriz de permissões
│   ├── limitacoes-conhecidas.md   ← gaps priorizados
│   └── roadmap-produto.md         ← caminho da POC ao SaaS vendável (ver decisão de escopo acima)
├── supabase/
│   ├── migrations/0001_init.sql   ← schema completo + RLS por perfil (admin/separador)
│   └── seed.sql                   ← catálogo de demonstração (mesmos dados da POC)
└── web/                           ← a reescrita real: Next.js + Supabase
    ├── src/app/                   ← rotas (App Router)
    ├── src/lib/supabase/          ← clients Supabase (browser/server)
    ├── src/proxy.ts               ← renova sessão e protege rotas (era "middleware.ts" até o Next 15)
    └── .env.example                ← copiar para .env.local com as chaves do seu projeto Supabase
```

---

## Como colocar a versão real (`web/`) para rodar

1. Crie um projeto em [supabase.com](https://supabase.com) (grátis).
2. No SQL Editor do painel, rode nessa ordem: `supabase/migrations/0001_init.sql` e depois `supabase/seed.sql`.
3. Em *Project Settings → API*, copie a **Project URL** e a **anon public key**.
4. Em `web/`, rode `cp .env.example .env.local` e cole os dois valores.
5. Em `web/`, rode `npm install` (se ainda não rodou) e `npm run dev`.
6. Crie seu primeiro usuário em *Authentication → Users → Add user* no painel do Supabase. Por padrão ele entra como perfil `separador` (trigger `handle_new_user`); para virar `admin`, rode no SQL Editor: `update profiles set perfil = 'admin' where id = '<uuid do usuário>';`
7. Acesse `http://localhost:3000` — deve pedir login e, depois de autenticado, mostrar seu e-mail e perfil lidos direto do banco.

**O que já funciona em `web/`:** login real (Supabase Auth), sessão protegida por `proxy.ts`, dashboard com contagens reais, e os módulos **Estoque** (categorias, modelos, unidades com patrimônio, edição de status) e **Clientes** (cadastro), os dois restritos ao perfil Administrador tanto na UI quanto no RLS.
**O que ainda não existe:** Fornecedores, Orçamentos, Pedidos, Devoluções, Financeiro, Compras — é a próxima etapa, módulo por módulo, usando `docs/regras-de-negocio.md` como especificação e a POC em `poc/index.html` como referência visual.

---

## Próximo passo recomendado

Estoque e Clientes (cadastros simples, sem regra de negócio composta) já estão de pé. O que falta: Fornecedores (mesmo padrão de Clientes) e, principalmente, Orçamentos + aprovação — onde mora a complexidade real (RN-11 a RN-14: alocar estoque, gerar pedido, gerar conta a receber, numa única operação atômica). Essa é a hora de decidir se essas operações compostas viram funções de banco (Postgres, `security definer`) ou Server Actions do Next.js orquestrando múltiplas escritas — o schema em `supabase/migrations/0001_init.sql` já suporta os dois caminhos.

---

## Origem deste arquivo

A POC foi gerada em uma sessão do Claude executada localmente e ficou salva apenas dentro da pasta interna de sessão do aplicativo (`~/Library/Application Support/Claude/local-agent-mode-sessions/.../outputs/`), sem cópia em pasta de projeto. Este repositório existe para tirar o arquivo de lá e dar a ele um lugar estável e versionado.
