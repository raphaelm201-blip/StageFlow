# Roadmap de produto

Objetivo declarado: **transformar o StageFlow em produto vendável para locadoras de equipamentos de eventos.**

Este documento trata das decisões que precisam ser tomadas antes de escrever código, porque cada uma fecha portas depois.

---

## Fase 0 — Decisões que não dá para postergar

### 0.1 Modelo de comercialização

Três caminhos, com implicações técnicas muito diferentes:

| Modelo | Como funciona | Implicação técnica | Quando faz sentido |
|---|---|---|---|
| **Projeto sob medida** | Vende uma vez, para um cliente, e cobra manutenção | Não precisa multi-empresa. Instância única | Valida o produto e financia o desenvolvimento. Receita não escala |
| **Licença instalada** | Cada locadora roda a própria cópia | Sem multi-empresa, mas exige instalador, atualização remota e suporte a N ambientes distintos | Raramente vale a pena hoje. O custo de suporte come a margem |
| **SaaS multi-empresa** | Uma aplicação, várias locadoras, assinatura mensal | `empresa_id` em tudo, isolamento de dados por linha, onboarding self-service, cobrança recorrente | Receita recorrente e escalável. É o caminho de "produto para vender" |

> **Recomendação:** SaaS. Mas com uma ressalva importante — dá para começar vendendo **projeto sob medida para 1 ou 2 locadoras** e já construir a base com `empresa_id` desde o primeiro dia. Assim os primeiros clientes financiam o desenvolvimento sem que você pague o custo de migrar para multi-empresa depois.

### 0.2 Nicho

"Locação de equipamentos" é amplo. O desenho atual (som, imagem, estrutura, com patrimônio individual e lista de separação) atende bem **locadoras de áudio e vídeo para eventos**. Outros nichos exigem coisas diferentes:

| Nicho | O que muda |
|---|---|
| Som, imagem e estrutura para eventos | ✅ é o que a POC já modela |
| Tendas e mobiliário | Peso na logística: frete, montagem, equipe, veículo |
| Máquinas e ferramentas para construção | Locação por hora de uso, medição, manutenção preventiva por horímetro |
| Andaimes e escoramento | Locação por metro/mês, contrato longo, medição mensal |

Quanto mais estreito o nicho, mais fácil vender. Um sistema que atende "todo tipo de locação" não atende bem nenhum.

### 0.3 Pesquisa de concorrência

**Pendente.** Antes de investir em desenvolvimento, é necessário levantar quem já vende software para locadoras de equipamentos no Brasil, com que preço e quais lacunas deixam. Esse levantamento muda tanto o preço quanto o posicionamento — e pode indicar que o diferencial está em algo que a POC nem cobre ainda (por exemplo, logística de montagem).

Sem esse dado, qualquer definição de preço é palpite.

### 0.4 Precificação da assinatura

Eixos possíveis, a definir depois da pesquisa acima:

- por número de usuários
- por número de unidades em patrimônio (escala com o tamanho da locadora)
- por volume de pedidos/mês
- por módulos ativados (financeiro e fiscal como pacote adicional)

Cobrar por patrimônio tende a alinhar preço a valor percebido nesse setor, já que o cliente enxerga o sistema como controle do próprio ativo.

---

## Fase 1 — POC com credibilidade (esforço baixo, sem trocar tecnologia)

Objetivo: poder colocar na frente de um dono de locadora sem que a demonstração quebre.

Continua sendo arquivo único, mas com os cinco ajustes de maior retorno:

1. **Período de locação** — data de retirada, data de devolução prevista, cálculo por dias (RN-07)
2. **Persistência local** — salvar os dados no navegador para nada se perder ao recarregar
3. **Destravar pedido sem estoque** — permitir substituir item, remover linha ou liberar parcialmente
4. **Estorno de aprovação** — desfazer, devolvendo unidades a `Disponível` e cancelando a conta a receber
5. **Cancelamento** de orçamento e pedido

Com isso, a POC deixa de ser maquete e passa a ser algo que um cliente-piloto consegue usar por algumas semanas — o que gera o feedback que orienta a Fase 2.

**Entregável:** a mesma POC, utilizável em uma máquina, para demonstração e piloto.

---

## Fase 2 — Sistema real multi-empresa (reescrita)

É aqui que o produto nasce. Envolve servidor, banco de dados e login real.

### Escopo mínimo para primeira venda

- Autenticação com e-mail e senha, sessão e recuperação
- Isolamento de dados por empresa, validado no servidor
- Os 9 módulos atuais, com as regras já documentadas
- Perfis de acesso aplicados no servidor (ver `perfis-de-acesso.md`)
- Auditoria de eventos (quem fez o quê, quando)
- Período de locação e verificação de conflito de agenda
- Condição de pagamento e parcelamento
- Cobrança de avaria e extravio
- Relatórios: faturamento por período, ocupação de estoque, ranking de equipamentos, inadimplência
- Cadastro de categorias pela própria empresa
- Contrato de locação em PDF

### Sobre a escolha técnica

Você não programa no dia a dia — isso é um dado relevante na decisão, não um problema. Duas rotas realistas:

**Rota A — Contratar desenvolvimento, você como gestor do produto**
É a rota natural dado seu perfil: você domina o negócio, escreve a especificação (já tem 80% dela nestes documentos), contrata execução e valida entregas. A documentação deste repositório é justamente o insumo para orçar com um desenvolvedor ou fábrica de software sem depender de conversa oral.

**Rota B — Ferramentas que reduzem a necessidade de código**
Plataformas de backend gerenciado resolvem banco de dados, autenticação e permissões por linha com configuração em vez de programação. Reduzem muito o volume de código a escrever e são compatíveis com desenvolvimento assistido por IA. Você continua precisando de alguém para o front-end, mas o escopo cai bastante.

Em qualquer das rotas, os documentos deste repositório são o contrato do que o sistema deve fazer.

### Estimativa

Deliberadamente ausente. Qualquer prazo ou valor colocado aqui antes de definir nicho, modelo de comercialização e rota técnica seria número inventado. O que dá para afirmar: a Fase 2 é ordens de magnitude maior que a Fase 1, e é onde entra custo de hospedagem recorrente.

---

## Fase 3 — Diferenciação competitiva

Recursos que separam "mais um sistema de locação" de algo que o cliente troca de fornecedor para ter. Candidatos, a validar com a pesquisa da Fase 0.3:

- **Disponibilidade em calendário** — visão de agenda por equipamento, mostrando reservas futuras e janelas livres. É a tela que o comercial mais usa e a que a POC não tem
- **Portal do cliente** — a locadora manda um link; o cliente aprova o orçamento sozinho, sem troca de e-mails
- **Aplicativo de separação para celular** — leitura de código de barras ou QR no patrimônio, substituindo o checklist manual. Resolve de uma vez o gap de rastreabilidade (RN-17)
- **Logística de montagem** — equipe, veículo, janela de entrega e checklist de montagem. Em muitas locadoras, montagem é metade da receita
- **Rentabilidade por unidade** — quanto cada patrimônio já rendeu contra o que custou. Informação de decisão de compra, e ninguém tem isso à mão
- **Integração fiscal real** — nota de serviço com o tratamento correto de ISS por município

O item de maior retorno provável é o **calendário de disponibilidade**, porque resolve a pergunta que o comercial faz dez vezes por dia e que hoje só o dono da locadora sabe responder de cabeça.

---

## Riscos

| Risco | Mitigação |
|---|---|
| Construir o produto inteiro sem cliente pagante | Vender piloto na Fase 1, com a POC melhorada |
| Nicho amplo demais | Escolher um segmento na Fase 0.2 e recusar os outros no começo |
| Ficar sem multi-empresa | Colocar `empresa_id` na primeira migração, mesmo com um cliente só |
| Fiscal virar bloqueio | Tratar como módulo opcional; validar com contador antes de codificar |
| Dependência de um desenvolvedor único | Documentação viva no repositório — este conjunto de arquivos é o ativo |
| Concorrente estabelecido invisível | Fazer a pesquisa da Fase 0.3 antes de investir |
