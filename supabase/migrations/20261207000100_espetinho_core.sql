begin;

create type public.app_role as enum ('admin', 'moderator', 'user', 'ecopontos');
create type public.user_type as enum ('cliente', 'produtor', 'entregador', 'restaurante');
create type public.order_status as enum ('preparando', 'pronto', 'a_caminho', 'chegou', 'entregue');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null default '',
  name text not null,
  avatar_url text,
  user_type public.user_type not null default 'cliente',
  eco_points integer not null default 0,
  xp integer not null default 0,
  active_coupon integer,
  delivery_scope text not null default 'varejo',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_roles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.app_role not null,
  unique (user_id, role)
);

create table public.producer_profiles (
  id uuid primary key default gen_random_uuid(),
  producer_id uuid not null unique references public.profiles(id) on delete cascade,
  farm_name text not null,
  description text,
  phone text not null default '',
  address text not null default '',
  city text not null default '',
  state text not null default '',
  latitude double precision check (latitude between -90 and 90),
  longitude double precision check (longitude between -180 and 180),
  photo_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.products (
  id uuid primary key default gen_random_uuid(),
  producer_id uuid not null references public.profiles(id) on delete cascade,
  name text not null check (length(btrim(name)) > 0),
  category text not null,
  price numeric(12,2) not null check (price > 0),
  stock integer not null default 0 check (stock >= 0),
  unit text not null default 'un',
  icon text not null default '',
  image_url text,
  is_organic boolean not null default false,
  eco_tag text,
  expires_at timestamptz,
  wholesale_min_qty integer,
  wholesale_price numeric(12,2),
  created_at timestamptz not null default now()
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number integer generated always as identity unique,
  client_id uuid not null references public.profiles(id) on delete restrict,
  producer_id uuid not null references public.profiles(id) on delete restrict,
  customer_name text not null,
  customer_note text check (length(customer_note) <= 300),
  items jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) > 0),
  fulfillment_type text not null default 'retirada' check (fulfillment_type = 'retirada'),
  method text not null check (method in ('Pix', 'Cartão', 'Dinheiro')),
  status public.order_status not null default 'preparando'
    check (status in ('preparando', 'pronto', 'entregue')),
  total numeric(14,2) not null check (total > 0),
  address text not null default 'Retirada na barraquinha',
  buyer_type text not null default 'cliente',
  created_at timestamptz not null default now(),
  queue_started_at timestamptz,
  ready_at timestamptz,
  delivered_at timestamptz,
  arrived_at timestamptz,
  delivery_id uuid,
  delivery_latitude double precision,
  delivery_longitude double precision,
  on_way_at timestamptz,
  quote_id uuid,
  shipping_details jsonb,
  shipping_fee numeric(12,2) not null default 0,
  is_reward boolean not null default false
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  msg text not null,
  read boolean not null default false,
  category text not null default 'orders',
  event_type text not null default 'order_ready',
  event_key text,
  icon text not null default '',
  critical boolean not null default false,
  special boolean not null default false,
  deliver_at timestamptz,
  delivery_state text not null default 'delivered',
  digest text not null default 'off',
  created_at timestamptz not null default now(),
  unique (user_id, event_key)
);

create table public.notification_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  enabled boolean not null default true,
  app_channel boolean not null default true,
  email_channel boolean not null default false,
  push_channel boolean not null default false,
  orders_frequency text not null default 'all' check (orders_frequency in ('all', 'important', 'daily')),
  order_confirmed boolean not null default true,
  order_preparation boolean not null default true,
  order_sent boolean not null default true,
  order_delivered boolean not null default true,
  achievements_scope text not null default 'all' check (achievements_scope in ('all', 'special')),
  level_up boolean not null default true,
  mission_completed boolean not null default true,
  achievements_frequency text not null default 'immediate',
  shop_gifts boolean not null default true,
  shop_rewards boolean not null default true,
  shop_specials boolean not null default true,
  shop_news boolean not null default true,
  shop_frequency text not null default 'immediate',
  activity_digest text not null default 'off',
  receive_window boolean not null default false,
  receive_start text not null default '08:00',
  receive_end text not null default '22:00',
  silent boolean not null default false,
  silent_start text not null default '22:00',
  silent_end text not null default '08:00',
  timezone text not null default 'America/Sao_Paulo',
  language text not null default 'pt-br' check (language in ('pt-br', 'en-us', 'es-es')),
  updated_at timestamptz not null default now()
);

create index products_producer_idx on public.products (producer_id);
create index orders_client_idx on public.orders (client_id, created_at desc);
create index orders_queue_idx on public.orders (producer_id, order_number)
  where status = 'preparando' and queue_started_at is null;
create index notifications_user_idx on public.notifications (user_id, created_at desc);

create function public.bootstrap_espetinho_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, email, name, avatar_url)
  values (new.id, coalesce(new.email, ''),
    coalesce(nullif(btrim(new.raw_user_meta_data->>'name'), ''),
             nullif(split_part(new.email, '@', 1), ''), 'Cliente'),
    new.raw_user_meta_data->>'avatar_url');
  insert into public.user_roles (user_id, role) values (new.id, 'user');
  return new;
end;
$$;

create trigger bootstrap_espetinho_user after insert on auth.users
for each row execute function public.bootstrap_espetinho_user();

create function public.is_stall_owner() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.user_roles
    where user_id = (select auth.uid()) and role = 'admin'
  );
$$;

create function public.update_espetinho_timestamp() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger profiles_timestamp before update on public.profiles
for each row execute function public.update_espetinho_timestamp();
create trigger producer_profiles_timestamp before update on public.producer_profiles
for each row execute function public.update_espetinho_timestamp();
create trigger notification_preferences_timestamp before update on public.notification_preferences
for each row execute function public.update_espetinho_timestamp();

create function public.place_pickup_order(_items jsonb, _method text, _note text default null)
returns table (id uuid, order_number integer)
language plpgsql security definer set search_path = '' as $$
declare
  caller uuid := auth.uid();
  buyer_name text;
  stall_id uuid;
  product public.products%rowtype;
  line record;
  requested jsonb := '[]'::jsonb;
  snapshot jsonb := '[]'::jsonb;
  order_total numeric := 0;
begin
  select p.name into buyer_name from public.profiles p where p.id = caller;
  if not found then raise exception 'Entre na sua conta para fazer um pedido.'; end if;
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
    if product.stock < line.qty then
      raise exception '%: restam apenas % unidades.', product.name, product.stock;
    end if;
    if stall_id is null then stall_id := product.producer_id; end if;
    if stall_id <> product.producer_id then
      raise exception 'Escolha itens de uma única barraquinha por pedido.';
    end if;
    update public.products p set stock = p.stock - line.qty where p.id = product.id;
    order_total := order_total + product.price * line.qty;
    snapshot := snapshot || jsonb_build_object(
      'id', product.id, 'name', product.name, 'icon', product.icon,
      'image_url', product.image_url, 'qty', line.qty, 'price', product.price, 'unit', product.unit
    );
  end loop;

  return query
  insert into public.orders as o (client_id, producer_id, customer_name, customer_note, method, items, total)
  values (caller, stall_id, buyer_name, nullif(btrim(_note), ''), _method, snapshot, order_total)
  returning o.id, o.order_number;
end;
$$;

create function public.get_order_queue_position(_order_id uuid) returns integer
language sql stable security definer set search_path = '' as $$
  select (1 + (
    select count(*) from public.orders q
    where q.producer_id = o.producer_id and q.order_number < o.order_number
      and q.status = 'preparando' and q.queue_started_at is null
  ))::integer
  from public.orders o
  where o.id = _order_id and o.status = 'preparando' and o.queue_started_at is null
    and (o.client_id = (select auth.uid())
         or (o.producer_id = (select auth.uid()) and (select public.is_stall_owner())));
$$;

create function public.advance_pickup_order() returns trigger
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
    where not exists (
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

create trigger advance_pickup_order before update on public.orders
for each row execute function public.advance_pickup_order();

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;
alter table public.producer_profiles enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_preferences enable row level security;

revoke all on public.profiles, public.user_roles, public.producer_profiles, public.products,
  public.orders, public.notifications, public.notification_preferences from public, anon, authenticated;
grant select on public.profiles, public.user_roles, public.orders, public.notifications to authenticated;
grant update (name, avatar_url) on public.profiles to authenticated;
grant select on public.products to anon, authenticated;
grant insert, update, delete on public.products to authenticated;
grant select, insert, update on public.producer_profiles, public.notification_preferences to authenticated;
grant update (status, queue_started_at, ready_at, delivered_at) on public.orders to authenticated;
grant update (read) on public.notifications to authenticated;

create policy profiles_read on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy profiles_update on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy user_roles_read on public.user_roles for select to authenticated using (user_id = (select auth.uid()));

create policy products_read on public.products for select to anon, authenticated using (true);
create policy products_manage on public.products for all to authenticated
  using (producer_id = (select auth.uid()) and (select public.is_stall_owner()))
  with check (producer_id = (select auth.uid()) and (select public.is_stall_owner()));

create policy producer_profiles_manage on public.producer_profiles for all to authenticated
  using (producer_id = (select auth.uid()) and (select public.is_stall_owner()))
  with check (producer_id = (select auth.uid()) and (select public.is_stall_owner()));

create policy orders_read on public.orders for select to authenticated
  using (client_id = (select auth.uid()) or
    (producer_id = (select auth.uid()) and (select public.is_stall_owner())));
create policy orders_update on public.orders for update to authenticated
  using (producer_id = (select auth.uid()) and (select public.is_stall_owner()))
  with check (producer_id = (select auth.uid()) and (select public.is_stall_owner()));

create policy notifications_read on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy notifications_update on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notification_preferences_manage on public.notification_preferences for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

revoke execute on function public.bootstrap_espetinho_user(), public.update_espetinho_timestamp(),
  public.advance_pickup_order(), public.is_stall_owner(), public.place_pickup_order(jsonb, text, text),
  public.get_order_queue_position(uuid) from public, anon, authenticated;
grant execute on function public.is_stall_owner(), public.place_pickup_order(jsonb, text, text),
  public.get_order_queue_position(uuid) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880,
        array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

create policy product_images_owner_upload on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and (storage.foldername(name))[1] = (select auth.uid())::text
    and (select public.is_stall_owner()));

alter publication supabase_realtime add table public.orders, public.notifications;

commit;
