# StageFlow

**Sistema de gestão para locadoras de equipamentos de eventos** — som, imagem e estrutura.

Cobre o ciclo completo da operação: cadastro de patrimônio, orçamento ao cliente, aprovação, separação física dos materiais, retirada, devolução, conferência técnica e financeiro (contas a receber e a pagar), além de compras para reposição de estoque.

| | |
|---|---|
| **Estágio** | POC funcional (v0.1) — validação de fluxo, sem persistência |
| **Objetivo de produto** | SaaS multi-empresa vendido a locadoras de equipamentos |
| **Tecnologia atual** | HTML/CSS/JavaScript puro, arquivo único, dados em memória |
| **Idioma** | Português (pt-BR) |
| **Domínio** | Locação de equipamentos para eventos |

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
│   └── index.html                 ← a POC completa (1.857 linhas, ~100 KB)
└── docs/
    ├── modelo-de-dados.md         ← entidades, campos e proposta de schema relacional
    ├── regras-de-negocio.md       ← regras numeradas extraídas do código
    ├── perfis-de-acesso.md        ← matriz de permissões
    ├── limitacoes-conhecidas.md   ← gaps priorizados
    └── roadmap-produto.md          ← caminho da POC ao SaaS vendável
```

---

## Próximo passo recomendado

Antes de reescrever qualquer linha, decida o **modelo de comercialização** — ele determina a arquitetura e não dá para mudar depois sem retrabalho grande. As três opções estão comparadas em [`docs/roadmap-produto.md`](docs/roadmap-produto.md).

Se a intenção é vender para várias locadoras, a decisão mais barata de tomar agora é **isolamento de dados por empresa** (`empresa_id` em toda tabela desde a primeira migração). Adicionar isso depois de ter clientes em produção é o tipo de dívida técnica que custa meses.

---

## Origem deste arquivo

A POC foi gerada em uma sessão do Claude executada localmente e ficou salva apenas dentro da pasta interna de sessão do aplicativo (`~/Library/Application Support/Claude/local-agent-mode-sessions/.../outputs/`), sem cópia em pasta de projeto. Este repositório existe para tirar o arquivo de lá e dar a ele um lugar estável e versionado.
