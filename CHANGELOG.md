# Changelog

Formato baseado em [Keep a Changelog](https://keepachangelog.com/pt-BR/1.1.0/).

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
