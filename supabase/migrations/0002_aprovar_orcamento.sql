-- Aprovação de orçamento (RN-11 a RN-14) como função de banco, atômica.
--
-- Faz o que a POC fazia em `aprovarOrcamento()`, em uma única transação:
--   1. Muda o orçamento para 'aprovado' (RN-11) — só a partir de 'rascunho'
--   2. Cria o Pedido com valor_total congelado (RN-14)
--   3. Aloca, por item, as unidades 'disponivel' do modelo pedido, em ordem
--      de cadastro (RN-12); o que faltar vira linha pendente com
--      equipamento_id nulo, sem bloquear a aprovação (RN-13)
--   4. Cria a Conta a Receber com vencimento na data de retirada (RN-22)
--
-- security definer porque o Separador não tem escrita direta em pedidos/
-- equipamentos fora do fluxo de separação — mas só quem passa por
-- requireAdmin() no server action chama esta função, e a própria função
-- confere is_admin() de novo aqui (RLS não se aplica dentro de uma função
-- security definer, então a checagem precisa ser explícita).
create function aprovar_orcamento(p_orcamento_id uuid)
returns uuid
language plpgsql
security definer set search_path = public
as $$
declare
  v_orcamento orcamentos%rowtype;
  v_pedido_id uuid;
  v_total numeric(12, 2);
  v_item record;
  v_equipamento_id uuid;
  v_alocados integer;
  v_faltantes integer;
begin
  if not is_admin() then
    raise exception 'Somente administradores podem aprovar orçamentos.';
  end if;

  select * into v_orcamento from orcamentos where id = p_orcamento_id for update;
  if not found then
    raise exception 'Orçamento não encontrado.';
  end if;
  if v_orcamento.status <> 'rascunho' then
    raise exception 'Somente orçamentos em rascunho podem ser aprovados.';
  end if;

  select coalesce(sum(subtotal), 0) into v_total
  from orcamento_itens
  where orcamento_id = p_orcamento_id;

  if v_total = 0 then
    raise exception 'Orçamento sem itens não pode ser aprovado.';
  end if;

  v_total := v_total + v_orcamento.valor_frete - v_orcamento.desconto;

  update orcamentos set status = 'aprovado', aprovado_em = now() where id = p_orcamento_id;

  insert into pedidos (orcamento_id, cliente_id, data_retirada, data_devolucao_prevista, status, valor_total)
  values (
    p_orcamento_id,
    v_orcamento.cliente_id,
    v_orcamento.data_retirada,
    v_orcamento.data_devolucao_prevista,
    'separacao',
    v_total
  )
  returning id into v_pedido_id;

  for v_item in select * from orcamento_itens where orcamento_id = p_orcamento_id loop
    v_alocados := 0;

    for v_equipamento_id in
      select id from equipamentos
      where modelo_id = v_item.modelo_id and status = 'disponivel'
      order by criado_em
      limit v_item.quantidade
      for update skip locked
    loop
      insert into pedido_alocacoes (pedido_id, modelo_id, equipamento_id)
      values (v_pedido_id, v_item.modelo_id, v_equipamento_id);

      update equipamentos set status = 'reservado' where id = v_equipamento_id;
      v_alocados := v_alocados + 1;
    end loop;

    -- RN-13: o que não coube em estoque vira linha pendente, sem bloquear
    v_faltantes := v_item.quantidade - v_alocados;
    if v_faltantes > 0 then
      insert into pedido_alocacoes (pedido_id, modelo_id, equipamento_id)
      select v_pedido_id, v_item.modelo_id, null
      from generate_series(1, v_faltantes);
    end if;
  end loop;

  insert into contas_receber (pedido_id, cliente_id, valor, vencimento)
  values (v_pedido_id, v_orcamento.cliente_id, v_total, v_orcamento.data_retirada);

  insert into log_eventos (usuario_id, entidade, entidade_id, acao, dados_depois)
  values (auth.uid(), 'orcamentos', p_orcamento_id, 'aprovar', jsonb_build_object('pedido_id', v_pedido_id, 'valor_total', v_total));

  return v_pedido_id;
end;
$$;

grant execute on function aprovar_orcamento(uuid) to authenticated;
