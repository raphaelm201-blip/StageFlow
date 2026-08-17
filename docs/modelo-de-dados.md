# Modelo de dados

Documentação do modelo **como está hoje na POC** (objeto `db` em memória) e a **proposta de schema relacional** para a versão SaaS.

---

## Parte 1 — Como está hoje

A POC mantém tudo em um único objeto JavaScript, com um contador de sequências separado. Nada é persistido.

```js
let db = {
  equipamentos:   [],   // patrimônio individual
  clientes:       [],
  fornecedores:   [],
  orcamentos:     [],
  pedidos:        [],
  contasReceber:  [],
  contasPagar:    [],
  compras:        [],
  conferencias:   []
};

let seq = { equip:100, cli:10, orc:1000, ped:5000, cr:9000, cp:8000, compra:7000, conf:6000, forn:400 };
```

### equipamentos

Cada registro é **uma unidade física**, não um modelo. Se a locadora tem 4 caixas JBL iguais, existem 4 registros.

| Campo | Tipo | Observação |
|---|---|---|
| `id` | número | sequencial a partir de 100 |
| `patrimonio` | texto | ex. `SOM-103` — gerado como 3 primeiras letras da categoria + sufixo do id |
| `categoria` | texto | `Som` \| `Imagem` \| `Estrutura` (lista fixa no HTML) |
| `modelo` | texto | texto livre; é o campo usado para agrupar na alocação |
| `status` | texto | `Disponível` \| `Reservado` \| `Alugado` \| `Em Conferência` \| `Manutenção` |
| `valorCusto` | número | valor de aquisição |
| `valorDia` | número | valor de locação por dia |
| `vezesLocado` | número | incrementado a cada retirada confirmada |

> **Ponto de atenção:** `modelo` é texto livre e serve de chave de agrupamento na alocação de estoque. Dois cadastros com grafia diferente (`Caixa JBL 15"` vs `Caixa Ativa JBL 15"`) são tratados como equipamentos distintos. Na versão real isso precisa virar uma tabela `modelos` com FK.

### clientes

| Campo | Tipo | Observação |
|---|---|---|
| `id` | número | sequencial a partir de 10 |
| `nome` | texto | único campo obrigatório |
| `doc` | texto | CPF ou CNPJ, sem validação nem máscara |
| `tel`, `email` | texto | sem validação |
| `contato` | texto | pessoa responsável do lado do cliente |
| `localEvento` | texto | local padrão de montagem — **sai no PDF do orçamento e da separação** |
| `endereco` | texto | não usado em nenhuma tela nem PDF |

### fornecedores

| Campo | Tipo |
|---|---|
| `id` | número (sequencial a partir de 400) |
| `nome` | texto (obrigatório) |
| `doc` | texto |
| `categoria` | texto (`Som` \| `Imagem` \| `Estrutura`) |
| `tel`, `contato` | texto |

### orcamentos

| Campo | Tipo | Observação |
|---|---|---|
| `id` | número | sequencial a partir de 1000 |
| `numero` | texto | `ORC-1000` |
| `clienteId` | FK → clientes | |
| `dataEvento` | data `YYYY-MM-DD` | data do evento, não período |
| `status` | texto | `Rascunho` \| `Aprovado` (o rótulo `Cancelado` existe no código mas **nenhuma função o atribui**) |
| `obs` | texto | observações livres, saem no PDF |
| `criadoEm` | data | |
| `itens[]` | lista | `{ categoria, modelo, qtd, valorUnit }` |

Os itens do orçamento guardam **modelo como texto**, não referência a unidade. A amarração com o patrimônio físico só acontece na aprovação.

### pedidos

| Campo | Tipo | Observação |
|---|---|---|
| `id`, `numero` | número / texto | `PED-5000` |
| `orcamentoId` | FK → orcamentos | |
| `clienteId` | FK → clientes | duplicado do orçamento |
| `dataEvento` | data | |
| `itens[]` | lista | cópia dos itens do orçamento |
| `listaSeparacao[]` | lista | `{ equipId, patrimonio, modelo, separado, pendente? }` |
| `status` | texto | `Separação` \| `Em Locação` \| `Aguardando Conferência` \| `Finalizado` |
| `valorTotal` | número | congelado no momento da aprovação |
| `contaReceberId` | FK → contasReceber | |

`listaSeparacao` é a peça central da operação física: uma linha por unidade a separar. Quando o estoque não cobre a quantidade pedida, a linha entra com `equipId: null` e `pendente: true` — aparece como "sem estoque", com checkbox desabilitado.

### conferencias

| Campo | Tipo | Observação |
|---|---|---|
| `id`, `numero` | número / texto | `CONF-6000` |
| `pedidoId` | FK → pedidos | |
| `status` | texto | `Pendente` \| `Aprovada` |
| `itens[]` | lista | `{ equipId, patrimonio, modelo, estado }` |

`estado` de cada item: `ok` \| `danificado` \| `faltante`.

### contasReceber

| Campo | Tipo | Observação |
|---|---|---|
| `id`, `numero` | número / texto | `CR-9000` |
| `pedidoId`, `clienteId` | FK | |
| `valor` | número | igual ao total do pedido |
| `vencimento` | data | **igual à data do evento** — não há condição de pagamento |
| `status` | texto | `Pendente` \| `Recebido` |
| `nfe` | texto | `Não emitida` \| `Emitida` (apenas rótulo) |

### contasPagar

| Campo | Tipo |
|---|---|
| `id`, `numero` | número / texto (`CP-8000`) |
| `compraId` | FK → compras |
| `fornecedor` | texto (nome desnormalizado) |
| `valor` | número |
| `status` | `Pendente` \| `Pago` |

> Não tem campo de vencimento. Diferente das contas a receber.

### compras

| Campo | Tipo |
|---|---|
| `id`, `numero` | número / texto (`COMPRA-7000`) |
| `fornecedor` | texto (nome desnormalizado) |
| `fornecedorId` | FK → fornecedores |
| `categoria`, `modelo` | texto |
| `qtd`, `valorUnit` | número |
| `status` | `Pendente` \| `Recebida` |

---

## Parte 2 — Proposta de schema relacional (SaaS multi-empresa)

Desenho sugerido para a reescrita. A decisão estrutural mais importante está na primeira linha de cada tabela.

### Isolamento por empresa

**Toda** tabela de dados de negócio recebe `empresa_id` (referência a `empresas`), com índice e política de acesso por linha. Isso não é opcional em produto vendido a múltiplas locadoras — é o que impede uma empresa de ver o estoque da outra.

```
empresas
  id, razao_social, nome_fantasia, cnpj, plano, status, criado_em

usuarios
  id, empresa_id, nome, email (único), senha_hash, perfil, ativo, ultimo_acesso
```

### Catálogo e patrimônio

A POC junta "modelo" e "unidade" no mesmo lugar. A versão real separa:

```
categorias
  id, empresa_id, nome

modelos_equipamento
  id, empresa_id, categoria_id, nome, fabricante,
  valor_dia_padrao, valor_custo_referencia, ativo

equipamentos                        -- unidade física
  id, empresa_id, modelo_id, patrimonio (único por empresa),
  numero_serie, status, valor_custo, valor_dia,
  data_aquisicao, vezes_locado, observacoes
```

Ganhos: o preço passa a ter default por modelo com exceção por unidade; a alocação de estoque deixa de depender de comparar texto; e relatórios por modelo ficam triviais.

### Comercial

```
clientes
  id, empresa_id, tipo_pessoa, nome, documento, telefone, email,
  contato_nome, endereco_*, ativo

locais_evento                       -- um cliente pode ter vários locais
  id, cliente_id, apelido, endereco, observacoes_acesso

orcamentos
  id, empresa_id, numero, cliente_id, local_evento_id,
  data_retirada, data_devolucao_prevista,     -- ← período, não data única
  status, desconto, valor_frete, observacoes,
  criado_por, criado_em, aprovado_em, validade_ate

orcamento_itens
  id, orcamento_id, modelo_id, quantidade,
  valor_dia_unitario, dias, subtotal
```

`dias` e as duas datas resolvem o gap mais grave da POC: hoje o total ignora o período de locação.

### Operação

```
pedidos
  id, empresa_id, numero, orcamento_id, cliente_id,
  data_retirada, data_devolucao_prevista, data_devolucao_real,
  status, valor_total, criado_em

pedido_alocacoes                    -- a "lista de separação"
  id, pedido_id, modelo_id, equipamento_id (nulo = pendente),
  separado, separado_por, separado_em

conferencias
  id, empresa_id, numero, pedido_id, status,
  conferido_por, conferido_em

conferencia_itens
  id, conferencia_id, equipamento_id, estado,
  observacao, valor_cobranca_avaria
```

`valor_cobranca_avaria` abre a porta para o que a POC não faz: cobrar o cliente por dano ou item faltante.

### Financeiro

```
contas_receber
  id, empresa_id, numero, pedido_id, cliente_id,
  parcela, total_parcelas,                    -- ← parcelamento
  valor, vencimento, data_pagamento, forma_pagamento,
  status, nfse_numero, nfse_status

contas_pagar
  id, empresa_id, numero, compra_id, fornecedor_id,
  valor, vencimento, data_pagamento, status

compras
  id, empresa_id, numero, fornecedor_id, status,
  data_pedido, data_recebimento, valor_total

compra_itens
  id, compra_id, modelo_id, quantidade, valor_unitario
```

### Auditoria

Ausente na POC e obrigatória em sistema com mais de um usuário:

```
log_eventos
  id, empresa_id, usuario_id, entidade, entidade_id,
  acao, dados_antes (json), dados_depois (json), criado_em
```

Sem isso, não existe resposta para "quem alterou o valor desse orçamento?" — pergunta que aparece no primeiro mês de uso real.

### Índices mínimos

- `equipamentos`: `(empresa_id, status)`, `(empresa_id, modelo_id, status)`, `(empresa_id, patrimonio)` único
- `orcamentos` / `pedidos`: `(empresa_id, status)`, `(empresa_id, data_retirada)`
- `contas_receber`: `(empresa_id, status, vencimento)`
- `pedido_alocacoes`: `(pedido_id)`, `(equipamento_id)`

### Restrição de integridade que a POC não tem

Uma unidade não pode estar alocada a dois pedidos com períodos que se sobrepõem. Hoje isso é evitado apenas porque o status muda para `Reservado` — o que quebra assim que se introduz agendamento futuro. Na versão real, exige verificação de conflito de período na alocação.
