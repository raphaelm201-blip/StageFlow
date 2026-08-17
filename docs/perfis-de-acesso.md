# Perfis de acesso

A POC implementa dois perfis, definidos no objeto `ROLE_CONFIG`. A troca acontece pela tela inicial, sem usuário nem senha.

```js
const ROLE_CONFIG = {
  admin: {
    label: "Administrador",
    allowedSections: ["dashboard","estoque","clientes","fornecedores",
                      "orcamentos","pedidos","devolucoes","financeiro","compras"],
    defaultSection: "dashboard",
    seeValores: true
  },
  separador: {
    label: "Separador de Materiais",
    allowedSections: ["pedidos","devolucoes"],
    defaultSection: "pedidos",
    seeValores: false
  }
};
```

---

## Matriz de permissões

| Módulo | Administrador | Separador de Materiais |
|---|---|---|
| Dashboard | ✅ | ❌ |
| Estoque | ✅ | ❌ |
| Clientes | ✅ | ❌ |
| Fornecedores | ✅ | ❌ |
| Orçamentos | ✅ | ❌ |
| Pedidos | ✅ todos os status | ⚠️ **somente status `Separação`** |
| Devoluções / Conferência | ✅ | ✅ |
| Financeiro | ✅ | ❌ |
| Compras | ✅ | ❌ |
| **Ver valores em R$** | ✅ | ❌ |

---

## Comportamentos específicos do perfil Separador

Além de esconder módulos, o perfil altera a própria interface:

1. **Menu renomeado** — o item "Pedidos" passa a se chamar "Separação de Materiais"
2. **Lista filtrada** — vê apenas pedidos em `Separação`; pedidos em locação, aguardando conferência ou finalizados desaparecem da lista
3. **Valores ocultos** — o total do pedido e o status financeiro não são renderizados (controlado por `cfg.seeValores`)
4. **Grupos de menu colapsam** — seções de navegação que ficaram sem nenhum item visível são escondidas por completo
5. **Redirecionamento** — tentativa de acessar seção não permitida exibe aviso e joga o usuário para `pedidos`

`applyRolePermissions()`, `goTo()`, `renderPedidos()`

---

## Limitações de segurança

Estas não são falhas de implementação — são consequências de ser uma POC de front-end. Ficam registradas porque **nenhuma delas pode ir para produção**.

| Item | Situação |
|---|---|
| Autenticação | Inexistente. Dois botões na tela inicial |
| Senha | Não há |
| Sessão | Uma variável JavaScript (`currentRole`) |
| Aplicação da permissão | 100% no navegador, via `style.display` |
| Contorno | Qualquer pessoa com o console do navegador aberto executa `loginAs('admin')` e vê tudo |
| Auditoria | Nenhuma ação registra autor nem horário |
| Múltiplos usuários | Impossível — não há servidor |

O modelo de permissão em si (o desenho de **quem vê o quê**) está adequado e vale ser preservado na reescrita. O que precisa mudar é **onde ele é aplicado**: no servidor, e não na renderização.

---

## Perfis que a operação real vai exigir

O desenho de dois perfis cobre o essencial, mas uma locadora com equipe completa precisa de mais granularidade. Sugestão para a versão SaaS:

| Perfil | Escopo |
|---|---|
| **Proprietário** | Tudo, incluindo configurações da empresa, usuários e planos |
| **Administrativo / Financeiro** | Financeiro, clientes, fornecedores, compras, relatórios. Sem edição de patrimônio |
| **Comercial** | Clientes, orçamentos e consulta de disponibilidade. Vê valores, não aprova |
| **Operação / Almoxarife** | Estoque, separação, retirada, devolução, conferência. Sem valores |
| **Separador** | Apenas checklist de separação — o perfil que já existe na POC |
| **Somente leitura** | Consulta e relatórios, sem nenhuma escrita (útil para contador e sócio) |

Duas regras que valem desde o início:

- **Aprovação de orçamento** deve ser permissão própria, separada de "criar orçamento". É a ação que compromete estoque e gera cobrança
- **Desconto acima de X%** deve exigir perfil com alçada, com o limite configurável por empresa
