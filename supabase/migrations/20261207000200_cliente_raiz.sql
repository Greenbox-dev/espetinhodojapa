begin;

-- Pedidos de balcão não estão vinculados a uma conta de cliente.
alter table public.orders alter column client_id drop not null;

create function public.create_pickup_order(
  _items jsonb, _method text, _note text, _client_id uuid,
  _customer_name text, _producer_id uuid, _request_id uuid
)
returns table (id uuid, order_number integer)
language plpgsql security definer set search_path = '' as $$
declare
  stall_id uuid := _producer_id;
  product public.products%rowtype;
  line record;
  requested jsonb := '[]'::jsonb;
  snapshot jsonb := '[]'::jsonb;
  order_total numeric := 0;
begin
  if _method is null or _method not in ('Pix', 'Cartão', 'Dinheiro') then
    raise exception 'Selecione um método de pagamento válido.';
  end if;
  if jsonb_typeof(_items) is distinct from 'array' then
    raise exception 'Informe os itens do pedido.';
  end if;
  if jsonb_array_length(_items) not between 1 and 100 then
    raise exception 'Informe de 1 a 100 itens.';
  end if;

  for line in select * from jsonb_to_recordset(_items) as x(product_id uuid, qty integer)
  loop
    if line.product_id is null or line.qty is null or line.qty not between 1 and 1000 then
      raise exception 'Item ou quantidade inválida.';
    end if;
    requested := requested || jsonb_build_object('product_id', line.product_id, 'qty', line.qty);
  end loop;

  -- A ordem de bloqueio é a mesma para todos os pedidos concorrentes.
  for line in
    select x.product_id, sum(x.qty)::integer as qty
    from jsonb_to_recordset(requested) as x(product_id uuid, qty integer)
    group by x.product_id order by x.product_id
  loop
    select p.* into product from public.products p where p.id = line.product_id for update;
    if not found then raise exception 'Um item saiu do cardápio.'; end if;
    if stall_id is null then stall_id := product.producer_id; end if;
    if stall_id <> product.producer_id then
      raise exception 'Escolha itens de uma única barraquinha por pedido.';
    end if;
    if product.stock < line.qty then
      raise exception '%: restam apenas % unidades.', product.name, product.stock;
    end if;
    update public.products p set stock = p.stock - line.qty where p.id = product.id;
    order_total := order_total + product.price * line.qty;
    snapshot := snapshot || jsonb_build_object(
      'id', product.id, 'name', product.name, 'icon', product.icon,
      'image_url', product.image_url, 'qty', line.qty, 'price', product.price, 'unit', product.unit
    );
  end loop;

  return query
  insert into public.orders as o (id, client_id, producer_id, customer_name, customer_note, method, items, total)
  values (coalesce(_request_id, gen_random_uuid()), _client_id, stall_id, _customer_name, nullif(btrim(_note), ''), _method, snapshot, order_total)
  returning o.id, o.order_number;
end;
$$;

create or replace function public.place_pickup_order(_items jsonb, _method text, _note text default null)
returns table (id uuid, order_number integer)
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  buyer_name text;
begin
  select p.name into buyer_name from public.profiles p where p.id = caller;
  if not found then raise exception 'Entre na sua conta para fazer um pedido.'; end if;

  return query select * from public.create_pickup_order(
    _items, _method, _note, caller, buyer_name, null, null
  );
end;
$$;

create function public.place_counter_order(
  _customer_name text, _items jsonb, _method text, _request_id uuid, _note text default null
)
returns table (id uuid, order_number integer)
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  buyer_name text := nullif(btrim(_customer_name), '');
begin
  if not public.is_stall_owner() then
    raise exception 'Apenas o dono pode registrar um pedido de balcão.' using errcode = '42501';
  end if;
  if buyer_name is null or length(buyer_name) > 100 then
    raise exception 'Informe o nome do cliente com até 100 caracteres.';
  end if;
  if _request_id is null then raise exception 'Identificador do pedido inválido.'; end if;

  -- A mesma tentativa pode ser reenviada sem duplicar o pedido nem baixar o estoque de novo.
  perform pg_advisory_xact_lock(hashtextextended(_request_id::text, 0));
  return query
  select o.id, o.order_number from public.orders o
  where o.id = _request_id and o.producer_id = caller and o.client_id is null;
  if found then return; end if;

  return query select * from public.create_pickup_order(
    _items, _method, _note, null, buyer_name, caller, _request_id
  );
end;
$$;

create or replace function public.advance_pickup_order() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.status = 'preparando' and old.queue_started_at is null
      and new.status = 'preparando' and new.queue_started_at is not null
      and new.ready_at is null and new.delivered_at is null then
    if exists (select 1 from public.orders q where q.producer_id = old.producer_id
      and q.order_number < old.order_number and q.status = 'preparando'
      and q.queue_started_at is null) then
      raise exception 'Inicie primeiro o pedido que chegou antes.';
    end if;
    new.queue_started_at := now();
  elsif old.status = 'preparando' and old.queue_started_at is not null and new.status = 'pronto'
      and new.queue_started_at = old.queue_started_at and new.ready_at is not null
      and new.delivered_at is null then
    new.ready_at := now();
    insert into public.notifications (user_id, title, msg, event_key)
    select old.client_id, 'Pedido pronto!',
      format('O pedido #%s está pronto para retirada.', lpad(old.order_number::text, greatest(3, length(old.order_number::text)), '0')),
      'order-ready:' || old.id
    where old.client_id is not null and not exists (
      select 1 from public.notification_preferences p
      where p.user_id = old.client_id and (not p.enabled or not p.app_channel)
    )
    on conflict (user_id, event_key) do nothing;
  elsif old.status = 'pronto' and new.status = 'entregue'
      and new.queue_started_at = old.queue_started_at and new.ready_at = old.ready_at
      and new.delivered_at is not null then
    new.delivered_at := now();
  else
    raise exception 'Transição de pedido inválida.';
  end if;
  return new;
end;
$$;

revoke execute on function public.create_pickup_order(jsonb, text, text, uuid, text, uuid, uuid)
  from public, anon, authenticated;
revoke execute on function public.place_counter_order(text, jsonb, text, uuid, text)
  from public, anon, authenticated;
grant execute on function public.place_counter_order(text, jsonb, text, uuid, text) to authenticated;

commit;
