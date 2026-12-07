create schema shop_private;
revoke all on schema shop_private from public;
grant usage on schema shop_private to anon, authenticated, service_role;

create table public.products (
    id text primary key check (id = btrim(id) and length(id) between 1 and 128),
    name text not null check (btrim(name) <> ''),
    cover_url text not null check (cover_url ~ '^https://[^[:space:]]+$'),
    description text not null default '',
    original_price numeric(12,2) not null check (original_price > 0),
    sale_price numeric(12,2) check (sale_price > 0),
    is_new_arrival boolean not null default false,
    is_best_seller boolean not null default false,
    is_on_sale boolean not null default false,
    is_sold_out boolean not null default false,
    published boolean not null default true,
    sort_order integer not null default 0,
    check (not is_on_sale or (sale_price is not null and sale_price < original_price))
);

create table public.product_media (
    id uuid primary key default gen_random_uuid(),
    product_id text not null references public.products(id) on delete cascade,
    kind text not null default 'image' check (kind in ('image', 'video')),
    url text not null check (url ~ '^https://[^[:space:]]+$'),
    alt_text text not null default '',
    sort_order integer not null default 0,
    unique (product_id, url)
);
create unique index product_media_one_video on public.product_media (product_id) where kind = 'video';

-- The dashboard can moderate these rows. The Data API exposes only the public schema.
create table shop_private.product_ratings (
    id uuid primary key,
    product_id text not null references public.products(id) on delete cascade,
    stars smallint not null check (stars between 1 and 5),
    comment text not null default '' check (length(comment) <= 500),
    approved boolean not null default false,
    created_at timestamptz not null default now(),
    network_key text not null check (network_key ~ '^[a-f0-9]{64}$')
);
create index product_ratings_product on shop_private.product_ratings (product_id);
create index product_ratings_network on shop_private.product_ratings (network_key);

alter table public.products enable row level security;
alter table public.product_media enable row level security;
alter table shop_private.product_ratings enable row level security;
revoke all on public.products, public.product_media, shop_private.product_ratings from public, anon, authenticated;
grant select on public.products, public.product_media to anon, authenticated;
grant select (product_id, stars, approved) on shop_private.product_ratings to anon, authenticated;
grant all on public.products, public.product_media, shop_private.product_ratings to service_role;

create policy "Browse published products" on public.products for select to anon, authenticated
    using (published);
create policy "Browse published product media" on public.product_media for select to anon, authenticated
    using (exists (select 1 from public.products p where p.id = product_id and p.published));
create policy "Count approved ratings" on shop_private.product_ratings for select to anon, authenticated
    using (approved and exists (select 1 from public.products p where p.id = product_id and p.published));

create view public.shop_catalogue with (security_invoker = true) as
    select p.id, p.name, p.cover_url, p.description, p.original_price, p.sale_price,
           p.is_new_arrival, p.is_best_seller, p.is_on_sale, p.is_sold_out, p.sort_order,
           coalesce(r.rating_count, 0) as rating_count, r.rating_average
    from public.products p
    left join (
        select product_id, count(stars)::integer as rating_count, round(avg(stars), 1) as rating_average
        from shop_private.product_ratings where approved group by product_id
    ) r on r.product_id = p.id
    where p.published;
revoke all on public.shop_catalogue from public, anon, authenticated;
grant select on public.shop_catalogue to anon, authenticated, service_role;

-- Only the ratings Edge Function supplies the daily network key. A transaction lock keeps
-- concurrent submissions within the same limit. Replaying a receipt is idempotent.
create function public.record_shop_rating(
    p_request_id uuid, p_product_id text, p_stars smallint, p_comment text, p_network_key text
) returns text
language plpgsql security invoker set search_path = '' as $$
begin
    if not exists (select 1 from public.products where id = p_product_id and published) then
        return 'unavailable';
    end if;
    perform pg_advisory_xact_lock(hashtextextended(p_network_key, 0));
    if exists (select 1 from shop_private.product_ratings where id = p_request_id and product_id = p_product_id) then
        return 'received';
    end if;
    if (select count(*) from shop_private.product_ratings where network_key = p_network_key) >= 5 then
        return 'limited';
    end if;
    insert into shop_private.product_ratings (id, product_id, stars, comment, network_key)
        values (p_request_id, p_product_id, p_stars, p_comment, p_network_key)
        on conflict (id) do nothing;
    return 'received';
end;
$$;
revoke all on function public.record_shop_rating(uuid, text, smallint, text, text) from public, anon, authenticated;
grant execute on function public.record_shop_rating(uuid, text, smallint, text, text) to service_role;
