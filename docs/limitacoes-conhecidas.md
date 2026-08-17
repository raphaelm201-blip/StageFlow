# Limitações conhecidas

Gaps identificados na leitura completa do código, priorizados por impacto. Serve como base para orçar a próxima fase e para saber o que **não** demonstrar em uma apresentação comercial.

Classificação:

- 🔴 **Bloqueador** — impede uso real, mesmo por um único usuário
- 🟠 **Grave** — causa erro financeiro ou operacional recorrente
- 🟡 **Relevante** — falta de recurso que a operação vai cobrar em semanas
- ⚪ **Menor** — incômodo, contornável

---

## 🔴 Bloqueadores

### 1. Dados não são persistidos
Todo o estado vive no objeto `db` em memória. Recarregar a página executa `seedData()` de novo e apaga qualquer cadastro. Fechar o navegador tem o mesmo efeito.

*Menor esforço para resolver:* salvar o objeto `db` no armazenamento local do navegador a cada alteração. Resolve o problema de perda de dados sem sair do arquivo único, mas continua sendo um dado por máquina, por navegador.

### 2. Sem autenticação
Os perfis são dois botões na tela inicial. Não há usuário, senha, sessão ou expiração. Qualquer pessoa com acesso ao arquivo tem acesso de administrador.

### 3. Usuário único
Sem servidor, cada pessoa que abre o arquivo tem sua própria cópia isolada dos dados. Duas pessoas não conseguem trabalhar no mesmo pedido — o que anula o próprio desenho de dois perfis (administrador e separador precisam ver o mesmo pedido).

### 4. Sem multi-empresa
Todo o modelo assume uma única locadora. Para vender como SaaS, `empresa_id` precisa existir em todas as tabelas desde a primeira migração. Adicionar depois, com clientes em produção, é retrabalho de semanas e risco de vazamento de dados entre empresas.

---

## 🟠 Graves

### 5. Período de locação não entra no cálculo
O total é `quantidade × valor/dia`. Não multiplica pelo número de dias. **Uma locação de 5 dias é cobrada como 1 diária.** É o gap de maior impacto direto em receita.

Corrigir exige: data de retirada e data de devolução prevista no orçamento, campo `dias` no item, e política de cálculo (dias corridos ou úteis? o dia da devolução conta? tem diária mínima?).

### 6. Pedido com estoque insuficiente fica travado para sempre
Quando o estoque não cobre a quantidade, linhas pendentes entram sem unidade vinculada e com checkbox desabilitado. Como a retirada só libera com 100% separado, o pedido nunca sai de `Separação`. Não há como substituir o item, remover a linha ou liberar parcialmente.

### 7. Aprovação irreversível, sem estorno
Aprovar um orçamento reserva estoque, gera pedido e cria conta a receber. Feito por engano, não há desfazer — o único caminho é recarregar a página e perder tudo.

### 8. Avaria e extravio não geram cobrança
A conferência permite marcar itens como `Danificado` ou `Faltante`, mas nada acontece financeiramente. Ambos vão para `Manutenção` e o pedido é finalizado normalmente. Em locação, cobrança por dano é receita e proteção patrimonial.

### 9. Sem condição de pagamento
A conta a receber nasce com valor total e vencimento igual à data do evento. Não há sinal + saldo, prazo, parcelamento ou forma de pagamento — práticas padrão no setor de eventos.

### 10. Sem verificação de conflito de agenda
Como só existe `dataEvento` (um único dia), o sistema não sabe se um equipamento reservado para o dia 10 estará de volta para um evento no dia 12. O controle atual é apenas o status `Reservado`, que não tem noção de tempo.

---

## 🟡 Relevantes

### 11. Modelo de equipamento é texto livre
A alocação de estoque agrupa por comparação exata de string. `Caixa JBL 15"` e `Caixa Ativa JBL 15"` são equipamentos diferentes para o sistema. Um erro de digitação no cadastro inutiliza a unidade para alocação automática.

### 12. Patrimônio pode duplicar
Não há verificação de unicidade quando digitado manualmente.

### 13. Nenhuma rastreabilidade
Nenhuma ação registra autor ou horário. Não há resposta para "quem separou", "quem aprovou", "quem alterou o preço".

### 14. Devolução sempre total
Não existe devolução parcial, situação comum quando parte do material fica para desmontagem no dia seguinte.

### 15. Cancelamento não implementado
O status `Cancelado` existe no código de exibição, mas nenhuma função o atribui. Não há como cancelar orçamento nem pedido.

### 16. Contas a pagar sem vencimento
O registro não grava data de vencimento — inconsistente com contas a receber e inviabiliza previsão de caixa.

### 17. NF-e apenas simulada
Trocar um rótulo. Antes de qualquer integração, é preciso definir com contador qual documento se aplica: locação de bem móvel geralmente não é NF-e de produto, e o tratamento de ISS varia por município.

### 18. Precificação automática arbitrária
Ao receber uma compra, o valor de locação/dia é calculado como 8% do custo (mínimo 100), número fixo no código sem base em política.

### 19. Sem relatórios
Não há faturamento por período, ranking de equipamentos mais locados (o campo `vezesLocado` existe mas não é exibido em relatório), taxa de ocupação, rentabilidade por unidade ou inadimplência.

### 20. Sem manutenção estruturada
Um equipamento entra em `Manutenção` e só sai por edição manual. Não há ordem de serviço, custo, prazo ou histórico.

### 21. Categorias fixas no código
`Som`, `Imagem` e `Estrutura` estão escritas no HTML. Uma locadora que trabalhe com tendas, geradores, climatização ou mobiliário não tem onde encaixar.

### 22. Sem contrato de locação
Documento essencial no setor, com cláusulas de responsabilidade por dano, prazo e multa. O sistema gera orçamento e lista de separação, mas não contrato.

### 23. Sem logística
Frete, entrega, montagem, equipe alocada e veículo não existem no modelo. Em boa parte das locadoras, montagem é parte do serviço e da receita.

---

## ⚪ Menores

### 24. Sem validação de CPF/CNPJ
Campos de documento aceitam qualquer texto, sem máscara nem verificação de dígito.

### 25. Campo endereço do cliente não é usado
É capturado no cadastro e não aparece em nenhuma tela nem PDF.

### 26. Dependência de CDN
Fontes (Google Fonts) e geração de PDF (jsPDF) vêm da internet. Offline, o sistema funciona com fontes padrão e sem exportar PDF.

### 27. Uso de `confirm()` nativo
A confirmação de aprovação usa o diálogo do navegador, fora do padrão visual do resto do sistema.

### 28. Sem responsividade real
O layout usa grid de largura fixa com sidebar de 248px. Em tablet no galpão — cenário natural para o perfil separador — a experiência degrada.

### 29. Dados de demonstração embutidos
`seedData()` roda sempre na abertura. Em uma demonstração comercial isso é vantagem; em uso real, é ruído que precisa ser removido.

---

## Resumo por esforço

| Item | Impacto | Esforço | Ordem sugerida |
|---|---|---|---|
| 5. Período de locação | Alto | Baixo | **1º** |
| 1. Persistência local | Alto | Baixo | **2º** |
| 6. Pedido travado | Alto | Baixo | **3º** |
| 7. Estorno de aprovação | Médio | Baixo | 4º |
| 15. Cancelamento | Médio | Baixo | 5º |
| 11. Modelo como cadastro | Médio | Médio | 6º |
| 9. Condição de pagamento | Alto | Médio | 7º |
| 8. Cobrança de avaria | Médio | Médio | 8º |
| 19. Relatórios | Médio | Médio | 9º |
| 2, 3, 4. Servidor, login, multi-empresa | Alto | **Alto** | reescrita |

Os cinco primeiros itens são melhorias dentro do arquivo único — dá para fazer sem trocar de tecnologia e já elevam a POC a algo demonstrável com credibilidade. Do item 4 em diante, entra reescrita.
