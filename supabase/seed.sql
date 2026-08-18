-- Dados de demonstração — mesmo catálogo de exemplo da POC (poc/index.html),
-- adaptado ao schema relacional. Rode depois de 0001_init.sql.
--
-- Não inclui orçamentos/pedidos de exemplo: a lógica de aprovação (alocação
-- de estoque, geração de pedido + conta a receber) ainda não existe como
-- função no banco — é a próxima etapa. Por ora, popula só o cadastro base
-- (categorias, modelos, patrimônio, clientes, fornecedores) para já dar
-- para navegar Estoque/Clientes/Fornecedores assim que a UI existir.

insert into categorias (nome) values ('Som'), ('Imagem'), ('Estrutura');

do $$
declare
  modelos jsonb := '[
    {"categoria":"Som","nome":"Caixa Ativa JBL 15\"","valor_dia":150,"custo":900,"qtd":4},
    {"categoria":"Som","nome":"Mesa de Som Behringer X32","valor_dia":900,"custo":5400,"qtd":2},
    {"categoria":"Som","nome":"Microfone Sem Fio Shure SM58","valor_dia":60,"custo":360,"qtd":6},
    {"categoria":"Som","nome":"Subwoofer 18\" Ativo","valor_dia":220,"custo":1400,"qtd":3},
    {"categoria":"Imagem","nome":"Telão LED P3 3x2m","valor_dia":3200,"custo":19000,"qtd":1},
    {"categoria":"Imagem","nome":"Projetor Epson 6000 lumens","valor_dia":1400,"custo":8000,"qtd":2},
    {"categoria":"Imagem","nome":"TV LED 55\" Suporte Móvel","valor_dia":650,"custo":3500,"qtd":3},
    {"categoria":"Imagem","nome":"Tela de Projeção 120\"","valor_dia":180,"custo":900,"qtd":4},
    {"categoria":"Estrutura","nome":"Treliça Q30 2m","valor_dia":340,"custo":1800,"qtd":4},
    {"categoria":"Estrutura","nome":"Praticável 2x1m","valor_dia":280,"custo":1500,"qtd":5},
    {"categoria":"Estrutura","nome":"Truss Box Truss 3m","valor_dia":410,"custo":2200,"qtd":3},
    {"categoria":"Estrutura","nome":"Iluminação Par LED RGB","valor_dia":95,"custo":450,"qtd":8}
  ]'::jsonb;
  m jsonb;
  cat_id uuid;
  novo_modelo_id uuid;
  categoria_atual text := '';
  contador int;
  prefixo text;
  i int;
begin
  for m in select * from jsonb_array_elements(modelos) loop
    if m ->> 'categoria' is distinct from categoria_atual then
      categoria_atual := m ->> 'categoria';
      contador := 0;
    end if;

    select id into cat_id from categorias where nome = m ->> 'categoria';
    prefixo := upper(left(m ->> 'categoria', 3));

    insert into modelos_equipamento (categoria_id, nome, valor_dia_padrao, valor_custo_referencia)
    values (cat_id, m ->> 'nome', (m ->> 'valor_dia')::numeric, (m ->> 'custo')::numeric)
    returning id into novo_modelo_id;

    for i in 1..(m ->> 'qtd')::int loop
      contador := contador + 1;
      insert into equipamentos (modelo_id, patrimonio, status, valor_custo, valor_dia)
      values (
        novo_modelo_id,
        prefixo || '-' || lpad(contador::text, 3, '0'),
        'disponivel',
        (m ->> 'custo')::numeric,
        (m ->> 'valor_dia')::numeric
      );
    end loop;
  end loop;
end $$;

insert into clientes (tipo_pessoa, nome, documento, telefone, email, contato_nome, endereco) values
  ('juridica', 'Buffet Jardim das Rosas', '12.345.678/0001-90', '(11) 4321-0099', 'contato@jardimdasrosas.com.br', 'Fernanda Lima', 'Av. das Nações, 500 - São Paulo/SP'),
  ('juridica', 'Igreja Comunidade Viva', '98.765.432/0001-11', '(11) 3344-5566', 'eventos@comunidadeviva.org', 'Pastor Ricardo Alves', 'Rua da Paz, 120 - São Paulo/SP'),
  ('fisica', 'Marcos Produções de Eventos', '321.654.987-00', '(11) 98888-1122', 'marcos@mprodutora.com', 'Marcos Pereira', 'Rua Augusta, 900 - São Paulo/SP');

insert into fornecedores (nome, documento, categoria_id, telefone, contato_nome)
select 'AudioTech Distribuidora', '11.222.333/0001-44', id, '(11) 3222-1100', 'Carla Souza' from categorias where nome = 'Som'
union all
select 'VisualMax Equipamentos', '22.333.444/0001-55', id, '(11) 3555-2200', 'Rodrigo Nunes' from categorias where nome = 'Imagem'
union all
select 'Estruturas Metálicas Silva', '33.444.555/0001-66', id, '(11) 3999-4400', 'Paulo Silva' from categorias where nome = 'Estrutura';
