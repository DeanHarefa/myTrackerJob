-- Supabase/Postgres schema for MyTracker
-- Run this in Supabase SQL Editor.

create extension if not exists pgcrypto;

create table if not exists public.users (
  id text primary key,
  email text not null unique,
  password_hash text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.applications (
  id text primary key default gen_random_uuid()::text,
  company text not null,
  position text not null,
  link text not null default '',
  application_source text not null default 'Other',
  status text not null default 'Sedang diproses',
  bookmarked boolean not null default false,
  notes text not null default '',
  start_date timestamptz null,
  status_updated_at timestamptz null,
  user_id text not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists applications_user_id_updated_at_idx
  on public.applications (user_id, updated_at desc);

create table if not exists public.assets (
  id text primary key default gen_random_uuid()::text,
  name text not null,
  balance numeric not null default 0,
  user_id text not null references public.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists assets_user_id_created_at_idx
  on public.assets (user_id, created_at asc);

create table if not exists public.transactions (
  id text primary key default gen_random_uuid()::text,
  type text not null check (type in ('income', 'expense')),
  description text not null default '',
  amount numeric not null,
  asset_id text not null references public.assets(id) on delete restrict,
  user_id text not null references public.users(id) on delete cascade,
  date timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists transactions_user_id_created_at_idx
  on public.transactions (user_id, created_at desc);

-- Optional: auto-update updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_users_updated_at on public.users;
create trigger set_users_updated_at before update on public.users
for each row execute function public.set_updated_at();

drop trigger if exists set_applications_updated_at on public.applications;
create trigger set_applications_updated_at before update on public.applications
for each row execute function public.set_updated_at();

drop trigger if exists set_assets_updated_at on public.assets;
create trigger set_assets_updated_at before update on public.assets
for each row execute function public.set_updated_at();

drop trigger if exists set_transactions_updated_at on public.transactions;
create trigger set_transactions_updated_at before update on public.transactions
for each row execute function public.set_updated_at();

-- Atomic transaction create/update/delete to keep asset balance consistent.
create or replace function public.create_transaction_and_adjust_balance(
  p_user_id text,
  p_asset_id text,
  p_type text,
  p_amount numeric,
  p_description text,
  p_date timestamptz default now()
) returns public.transactions
language plpgsql
as $$
declare
  v_asset public.assets;
  v_tx public.transactions;
  v_delta numeric;
begin
  if p_type not in ('income', 'expense') then
    raise exception 'Invalid transaction type';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Amount must be greater than zero';
  end if;

  select * into v_asset
  from public.assets
  where id = p_asset_id and user_id = p_user_id
  for update;

  if not found then
    raise exception 'Asset not found';
  end if;

  v_delta := case when p_type = 'income' then p_amount else -p_amount end;

  update public.assets
    set balance = balance + v_delta, updated_at = now()
    where id = v_asset.id;

  insert into public.transactions (user_id, asset_id, type, amount, description, date)
  values (p_user_id, p_asset_id, p_type, p_amount, coalesce(p_description, ''), coalesce(p_date, now()))
  returning * into v_tx;

  return v_tx;
end;
$$;

create or replace function public.update_transaction_and_adjust_balance(
  p_user_id text,
  p_transaction_id text,
  p_asset_id text,
  p_type text,
  p_amount numeric,
  p_description text
) returns public.transactions
language plpgsql
as $$
declare
  v_tx public.transactions;
  v_old_asset public.assets;
  v_new_asset public.assets;
  v_old_delta numeric;
  v_new_delta numeric;
  v_updated public.transactions;
begin
  if p_type not in ('income', 'expense') then
    raise exception 'Invalid transaction type';
  end if;
  if p_amount is null or p_amount <= 0 then
    raise exception 'Amount must be greater than zero';
  end if;

  select * into v_tx
  from public.transactions
  where id = p_transaction_id and user_id = p_user_id
  for update;

  if not found then
    raise exception 'Transaction not found';
  end if;

  select * into v_new_asset
  from public.assets
  where id = p_asset_id and user_id = p_user_id
  for update;

  if not found then
    raise exception 'Asset not found';
  end if;

  v_old_delta := case when v_tx.type = 'income' then v_tx.amount else -v_tx.amount end;
  v_new_delta := case when p_type = 'income' then p_amount else -p_amount end;

  if v_tx.asset_id = p_asset_id then
    update public.assets
      set balance = balance - v_old_delta + v_new_delta, updated_at = now()
      where id = v_new_asset.id;
  else
    select * into v_old_asset
    from public.assets
    where id = v_tx.asset_id and user_id = p_user_id
    for update;

    if found then
      update public.assets
        set balance = balance - v_old_delta, updated_at = now()
        where id = v_old_asset.id;
    end if;

    update public.assets
      set balance = balance + v_new_delta, updated_at = now()
      where id = v_new_asset.id;
  end if;

  update public.transactions
    set type = p_type,
        asset_id = p_asset_id,
        description = coalesce(p_description, ''),
        amount = p_amount,
        updated_at = now()
    where id = v_tx.id
  returning * into v_updated;

  return v_updated;
end;
$$;

create or replace function public.delete_transaction_and_adjust_balance(
  p_user_id text,
  p_transaction_id text
) returns void
language plpgsql
as $$
declare
  v_tx public.transactions;
  v_asset public.assets;
  v_delta numeric;
begin
  select * into v_tx
  from public.transactions
  where id = p_transaction_id and user_id = p_user_id
  for update;

  if not found then
    raise exception 'Transaction not found';
  end if;

  select * into v_asset
  from public.assets
  where id = v_tx.asset_id and user_id = p_user_id
  for update;

  if found then
    v_delta := case when v_tx.type = 'income' then v_tx.amount else -v_tx.amount end;
    update public.assets
      set balance = balance - v_delta, updated_at = now()
      where id = v_asset.id;
  end if;

  delete from public.transactions where id = v_tx.id;
end;
$$;
