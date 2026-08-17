# Regras de negócio

Regras extraídas linha a linha do código da POC (`poc/index.html`). Cada uma indica a função responsável, para facilitar conferência e futura reimplementação.

Numeração: `RN-XX`. Onde há divergência entre o que o sistema faz e o que a operação real exigiria, há um bloco **Gap**.

---

## Cadastro de equipamentos

### RN-01 — Patrimônio individual
Cada unidade física é um registro próprio. Comprar 4 caixas de som iguais cria 4 registros distintos, cada um com seu patrimônio, status e histórico de locação.
`salvarEquipamento()`, `receberCompra()`

### RN-02 — Geração automática de patrimônio
Se o campo patrimônio ficar vazio, o sistema gera `[3 primeiras letras da categoria em maiúsculo]-[3 últimos dígitos do id]`. Exemplo: categoria `Som`, id 103 → `SOM-103`.
`salvarEquipamento()`

> **Gap:** não há verificação de duplicidade. Dois equipamentos podem receber o mesmo patrimônio se digitados manualmente.

### RN-03 — Único campo obrigatório é o modelo
Categoria tem valor padrão (`Som`), custo e valor/dia caem para `0` se vazios. Só o modelo bloqueia o salvamento.
`salvarEquipamento()`

### RN-04 — Ciclo de status do equipamento
```
Disponível ──(orçamento aprovado)──▶ Reservado
Reservado  ──(retirada confirmada)─▶ Alugado
Alugado    ──(devolução registrada)▶ Em Conferência
Em Conferência ─(conferência: OK)──▶ Disponível
Em Conferência ─(danificado/faltante)▶ Manutenção
Manutenção ──(edição manual)───────▶ Disponível
```
`aprovarOrcamento()`, `confirmarRetirada()`, `registrarDevolucao()`, `aprovarConferencia()`, `salvarEquipamento()`

A saída de `Manutenção` só acontece por edição manual do registro — não há ordem de serviço.

### RN-05 — Contador de locações
`vezesLocado` é incrementado **na confirmação da retirada**, não na aprovação do orçamento. Um pedido aprovado e nunca retirado não conta.
`confirmarRetirada()`

---

## Orçamento

### RN-06 — Orçamento nasce em Rascunho
Todo orçamento novo entra como `Rascunho` e é editável enquanto estiver nesse status.
`prepararNovoOrcamento()`

### RN-07 — Total do orçamento
```
total = Σ (item.qtd × item.valorUnit)
```
`orcamentoTotal()`

> **Gap crítico:** o número de dias de locação **não entra no cálculo**. O campo é chamado "valor de locação/dia", mas o total equivale sempre a uma diária. Uma locação de 3 dias é faturada como 1. Este é o gap de maior impacto financeiro da POC.

### RN-08 — Itens guardam modelo como texto
O item do orçamento registra `{ categoria, modelo, qtd, valorUnit }`. Não há vínculo com unidade física nesse momento — a reserva do patrimônio só ocorre na aprovação.
`renderOrcItens()`

### RN-09 — Data única de evento
O orçamento tem `dataEvento`, um único dia. Não existe data de retirada nem de devolução prevista.
`salvarOrcamento()`

> **Gap:** sem período, não é possível detectar conflito de agenda entre dois eventos que usam o mesmo equipamento em datas próximas.

### RN-10 — Status Cancelado existe mas é inalcançável
A função de rótulo (`tagOrc`) mapeia `Cancelado`, porém nenhuma rotina do sistema atribui esse status. Não há como cancelar um orçamento.
`tagOrc()`

---

## Aprovação (o momento mais importante do sistema)

### RN-11 — Aprovação é irreversível e dispara três criações
Aprovar um orçamento executa, em uma única transação lógica:

1. Muda o orçamento para `Aprovado` (deixa de ser editável)
2. Cria um **Pedido** com status `Separação`
3. Monta a **Lista de Separação**, reservando unidades físicas
4. Cria uma **Conta a Receber** com status `Pendente`

O usuário recebe um `confirm()` do navegador antes, avisando que a ação não pode ser desfeita.
`aprovarOrcamento()`, `pedirAprovacao()`

> **Gap:** não há estorno. Aprovado por engano, o único caminho é recarregar a página (perdendo tudo).

### RN-12 — Alocação por modelo, ordem natural
Para cada item, o sistema busca equipamentos com `modelo` idêntico e status `Disponível`, e reserva os primeiros N encontrados (`slice(0, qtd)`).
`aprovarOrcamento()`

> **Gap:** a ordem é a de inserção no cadastro, não um critério de negócio. Não considera menor desgaste, rotação de uso ou proximidade de manutenção.

### RN-13 — Estoque insuficiente não bloqueia a aprovação
Se há 2 unidades disponíveis e o pedido é de 4, o sistema:

- reserva as 2 existentes
- cria 2 linhas com `equipId: null` e `pendente: true`
- exibe um aviso listando o que faltou

O pedido segue normalmente. Na lista de separação, as linhas pendentes aparecem com selo **sem estoque** e checkbox desabilitado.
`aprovarOrcamento()`

> **Consequência:** um pedido com itens pendentes **nunca chega a 100% de separação**, e por RN-15 o botão de confirmar retirada fica travado para sempre. O pedido fica preso em `Separação`.

### RN-14 — Valor do pedido é congelado
`valorTotal` é gravado no pedido no momento da aprovação. Alterar preços no estoque depois não afeta pedidos já criados.
`aprovarOrcamento()`

---

## Separação e retirada

### RN-15 — Retirada exige separação completa
O botão "Confirmar retirada / iniciar locação" só habilita quando **todas** as linhas da lista estão marcadas como separadas.
`renderPedidos()`

### RN-16 — Retirada muda o status de tudo
Ao confirmar: cada unidade vinculada vai para `Alugado`, `vezesLocado` incrementa, e o pedido passa a `Em Locação`.
`confirmarRetirada()`

### RN-17 — Marcação de separação é livre
Qualquer usuário com acesso ao módulo pode marcar e desmarcar itens, sem registro de quem fez nem quando.
`toggleSeparado()`

> **Gap:** sem rastreabilidade. Em operação real, "quem separou esse item?" é a primeira pergunta quando falta equipamento no evento.

---

## Devolução e conferência

### RN-18 — Devolução cria ordem de conferência
Registrar a devolução gera uma ordem `CONF-XXXX` com todos os itens que tinham unidade vinculada, cada um pré-classificado como `ok`. As unidades vão para `Em Conferência` e o pedido para `Aguardando Conferência`.
`registrarDevolucao()`

### RN-19 — Devolução é total, nunca parcial
Todos os itens do pedido voltam de uma vez. Não existe devolução parcial.
`registrarDevolucao()`

### RN-20 — Três destinos na conferência
| Estado marcado | Destino da unidade |
|---|---|
| `OK` | volta para `Disponível` |
| `Danificado` | vai para `Manutenção` |
| `Faltante` | vai para `Manutenção` |

`aprovarConferencia()`

> **Gap:** item faltante e item danificado têm destinos idênticos, o que é conceitualmente errado — o faltante não está fisicamente no galpão. Deveria existir estado de baixa/extravio e cobrança ao cliente.

### RN-21 — Conferência aprovada finaliza o pedido
Aprovar a conferência muda seu status para `Aprovada` e o pedido para `Finalizado`.
`aprovarConferencia()`

> **Gap:** nenhuma cobrança é gerada por avaria ou extravio, mesmo com itens marcados como danificados ou faltantes.

---

## Financeiro

### RN-22 — Conta a receber sai da aprovação
Valor igual ao total do pedido, vencimento **igual à data do evento**, status `Pendente`, NF-e `Não emitida`.
`aprovarOrcamento()`

> **Gap:** não há condição de pagamento (sinal + saldo, prazo, parcelamento), padrão comum no setor de eventos.

### RN-23 — Baixa manual, sem parcial
Um clique em "Marcar recebido" muda o status para `Recebido`. Não existe baixa parcial, nem registro de forma de pagamento, nem data efetiva do recebimento.
`baixarCR()`, `baixarCP()`

### RN-24 — NF-e é apenas um rótulo
"Emitir NF-e" troca o texto de `Não emitida` para `Emitida`. Nenhuma integração fiscal existe.
`emitirNFe()`

> **Nota técnica:** locação de bens móveis é, na maioria dos municípios, operação sem incidência de ISS e sem NF-e de produto — o documento correto costuma ser nota de serviço (NFS-e) ou contrato de locação com fatura. Isso precisa ser definido com um contador antes de qualquer integração.

### RN-25 — Contas a pagar não têm vencimento
Diferente das contas a receber, o registro de conta a pagar não grava data de vencimento.
`salvarCompra()`

---

## Compras

### RN-26 — Compra gera conta a pagar imediatamente
Registrar um pedido de compra cria na mesma ação uma conta a pagar com o valor total (`qtd × valorUnit`), antes de qualquer recebimento.
`salvarCompra()`

### RN-27 — Recebimento cria as unidades no estoque
Ao receber, o sistema cria N unidades novas com status `Disponível`, `valorCusto` igual ao valor unitário da compra e **`valorDia` estimado em 8% do custo** (mínimo 100).
`receberCompra()`

> **Gap:** os 8% são um número fixo no código, sem base em política de precificação. Deveria ser parâmetro por empresa ou por categoria.

### RN-28 — Recebimento é total
Não existe recebimento parcial de compra.
`receberCompra()`

---

## Documentos gerados

### RN-29 — PDF de orçamento
Documento em A4 com cabeçalho da locadora, dados do cliente (nome, responsável, local de montagem, data do evento, telefone/e-mail), tabela de itens com subtotais, total destacado e observações. Nome do arquivo: `ORC-XXXX_orcamento.pdf`.
`gerarPDFOrcamento()`

### RN-30 — PDF de lista de separação
Documento para uso no galpão: patrimônio, modelo e um quadrado desenhado para marcação manual a caneta. Itens sem estoque saem com a marca `(SEM ESTOQUE)`. Nome do arquivo: `PED-XXXX_lista_separacao.pdf`.
`gerarPDFSeparacao()`

### RN-31 — PDFs dependem de internet
A biblioteca jsPDF vem de CDN. Sem conexão, o sistema exibe aviso e não gera o documento.
`gerarPDFOrcamento()`, `gerarPDFSeparacao()`

---

## Numeração de documentos

| Documento | Prefixo | Início |
|---|---|---|
| Orçamento | `ORC-` | 1000 |
| Pedido | `PED-` | 5000 |
| Conferência | `CONF-` | 6000 |
| Compra | `COMPRA-` | 7000 |
| Conta a pagar | `CP-` | 8000 |
| Conta a receber | `CR-` | 9000 |
| Equipamento (id) | — | 100 |
| Cliente (id) | — | 10 |
| Fornecedor (id) | — | 400 |

Contadores em memória, reiniciados a cada recarga da página.
