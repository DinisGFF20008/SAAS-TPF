-- =====================================================================
-- TPF Recyclage - Schema Supabase (tables, contraintes, triggers, RLS)
-- =====================================================================
-- A executer dans l'editeur SQL du projet Supabase (ou via `supabase db push`)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Extensions
-- ---------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------
-- Types enum
-- ---------------------------------------------------------------------
do $$ begin
  create type user_role as enum ('admin', 'responsable_site', 'operateur_bascule', 'lecture_seule');
exception when duplicate_object then null; end $$;

do $$ begin
  create type truck_type as enum ('TPF', 'Exterieur');
exception when duplicate_object then null; end $$;

do $$ begin
  create type ticket_operation as enum ('Entree', 'Sortie', 'Decharge', 'Production');
exception when duplicate_object then null; end $$;

do $$ begin
  create type ticket_source as enum ('manuel', 'import', 'automatique');
exception when duplicate_object then null; end $$;

do $$ begin
  create type machine_type as enum ('Concasseur', 'Cribleur', 'Autre');
exception when duplicate_object then null; end $$;

do $$ begin
  create type production_observation as enum ('Normal', 'Panne', 'Arret', 'Bourrage', 'Entretien', 'Manque_matiere');
exception when duplicate_object then null; end $$;

do $$ begin
  create type stock_movement_type as enum ('entree', 'sortie', 'production', 'correction');
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------------
-- profiles (1-1 avec auth.users)
-- ---------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null,
  role user_role not null default 'lecture_seule',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- clients
-- ---------------------------------------------------------------------
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  contact_name text,
  phone text,
  email text,
  address text,
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- products
-- ---------------------------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  unit text not null default 'kg',
  price_per_ton numeric(10, 2),
  min_stock_kg numeric(12, 2),
  max_stock_kg numeric(12, 2),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- trucks (flotte TPF + camions exterieurs suivis)
-- ---------------------------------------------------------------------
create table if not exists public.trucks (
  id uuid primary key default gen_random_uuid(),
  plate text not null unique,
  type truck_type not null default 'TPF',
  carrier_name text,
  driver_name text,
  capacity_kg numeric(10, 2),
  is_active boolean not null default true,
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- weighbridge_tickets (bons de pesee)
-- ---------------------------------------------------------------------
create table if not exists public.weighbridge_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique,
  ticket_date date not null default current_date,
  ticket_time time not null default current_time,
  client_id uuid references public.clients (id),
  carrier text,
  plate text not null,
  truck_type truck_type not null default 'Exterieur',
  truck_id uuid references public.trucks (id),
  product_id uuid not null references public.products (id),
  operation ticket_operation not null default 'Entree',
  gross_weight_kg numeric(10, 2) not null,
  tare_weight_kg numeric(10, 2) not null,
  net_weight_kg numeric(10, 2),
  price_per_ton numeric(10, 2),
  operator text,
  observations text,
  source ticket_source not null default 'manuel',
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint chk_weights check (gross_weight_kg >= 0 and tare_weight_kg >= 0)
);

create index if not exists idx_tickets_date on public.weighbridge_tickets (ticket_date);
create index if not exists idx_tickets_client on public.weighbridge_tickets (client_id);
create index if not exists idx_tickets_product on public.weighbridge_tickets (product_id);
create index if not exists idx_tickets_truck_type on public.weighbridge_tickets (truck_type);
create index if not exists idx_tickets_operation on public.weighbridge_tickets (operation);

-- Calcul automatique du poids net si non saisi, et du CA si prix renseigne
create or replace function public.compute_ticket_net_weight()
returns trigger
language plpgsql
as $$
begin
  if new.net_weight_kg is null then
    new.net_weight_kg := greatest(new.gross_weight_kg - new.tare_weight_kg, 0);
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_ticket_net_weight on public.weighbridge_tickets;
create trigger trg_ticket_net_weight
  before insert or update on public.weighbridge_tickets
  for each row execute function public.compute_ticket_net_weight();

-- ---------------------------------------------------------------------
-- production_logs (production journaliere declaree)
-- ---------------------------------------------------------------------
create table if not exists public.production_logs (
  id uuid primary key default gen_random_uuid(),
  production_date date not null default current_date,
  machine machine_type not null default 'Concasseur',
  start_time time not null,
  end_time time not null,
  hours_worked numeric(6, 2),
  product_id uuid not null references public.products (id),
  tonnage_declared_kg numeric(10, 2) not null,
  stops_count integer not null default 0,
  downtime_minutes numeric(6, 2) not null default 0,
  downtime_cause text,
  operator text,
  observation production_observation not null default 'Normal',
  notes text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_production_date on public.production_logs (production_date);
create index if not exists idx_production_machine on public.production_logs (machine);

-- Calcul automatique des heures travaillees (gere le passage minuit)
create or replace function public.compute_production_hours()
returns trigger
language plpgsql
as $$
declare
  diff_minutes numeric;
begin
  diff_minutes := (extract(epoch from (new.end_time - new.start_time)) / 60);
  if diff_minutes < 0 then
    diff_minutes := diff_minutes + (24 * 60);
  end if;
  new.hours_worked := round((diff_minutes / 60.0)::numeric, 2);
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_production_hours on public.production_logs;
create trigger trg_production_hours
  before insert or update on public.production_logs
  for each row execute function public.compute_production_hours();

-- ---------------------------------------------------------------------
-- stock_levels (stock theorique par produit)
-- ---------------------------------------------------------------------
create table if not exists public.stock_levels (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null unique references public.products (id),
  initial_stock_kg numeric(12, 2) not null default 0,
  current_stock_kg numeric(12, 2) not null default 0,
  last_correction_kg numeric(12, 2),
  last_correction_at timestamptz,
  last_correction_by uuid references public.profiles (id),
  updated_at timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- stock_movements (historique des mouvements)
-- ---------------------------------------------------------------------
create table if not exists public.stock_movements (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products (id),
  movement_date date not null default current_date,
  movement_type stock_movement_type not null,
  quantity_kg numeric(12, 2) not null,
  reference_type text,
  reference_id uuid,
  notes text,
  created_by uuid references public.profiles (id),
  created_at timestamptz not null default now()
);

create index if not exists idx_stock_movements_product on public.stock_movements (product_id);
create index if not exists idx_stock_movements_date on public.stock_movements (movement_date);

-- Met a jour stock_levels.current_stock_kg a chaque mouvement
create or replace function public.apply_stock_movement()
returns trigger
language plpgsql
as $$
begin
  insert into public.stock_levels (product_id, initial_stock_kg, current_stock_kg)
  values (new.product_id, 0, 0)
  on conflict (product_id) do nothing;

  update public.stock_levels
  set current_stock_kg = current_stock_kg + new.quantity_kg,
      updated_at = now(),
      last_correction_kg = case when new.movement_type = 'correction' then new.quantity_kg else last_correction_kg end,
      last_correction_at = case when new.movement_type = 'correction' then now() else last_correction_at end,
      last_correction_by = case when new.movement_type = 'correction' then new.created_by else last_correction_by end
  where product_id = new.product_id;

  return new;
end;
$$;

drop trigger if exists trg_apply_stock_movement on public.stock_movements;
create trigger trg_apply_stock_movement
  after insert on public.stock_movements
  for each row execute function public.apply_stock_movement();

-- Ajustement du stock quand un mouvement existant est modifie (permet de
-- corriger un bon de pesee sans passer par une suppression + recreation)
create or replace function public.adjust_stock_movement_update()
returns trigger
language plpgsql
as $$
begin
  if new.product_id = old.product_id then
    update public.stock_levels
    set current_stock_kg = current_stock_kg + (new.quantity_kg - old.quantity_kg),
        updated_at = now()
    where product_id = new.product_id;
  else
    update public.stock_levels
    set current_stock_kg = current_stock_kg - old.quantity_kg,
        updated_at = now()
    where product_id = old.product_id;

    insert into public.stock_levels (product_id, initial_stock_kg, current_stock_kg)
    values (new.product_id, 0, 0)
    on conflict (product_id) do nothing;

    update public.stock_levels
    set current_stock_kg = current_stock_kg + new.quantity_kg,
        updated_at = now()
    where product_id = new.product_id;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_adjust_stock_movement_update on public.stock_movements;
create trigger trg_adjust_stock_movement_update
  after update on public.stock_movements
  for each row execute function public.adjust_stock_movement_update();

-- Reversion du stock quand un mouvement est supprime (permet de modifier /
-- supprimer un bon de pesee sans desynchroniser le stock theorique)
create or replace function public.reverse_stock_movement()
returns trigger
language plpgsql
as $$
begin
  update public.stock_levels
  set current_stock_kg = current_stock_kg - old.quantity_kg,
      updated_at = now()
  where product_id = old.product_id;

  return old;
end;
$$;

drop trigger if exists trg_reverse_stock_movement on public.stock_movements;
create trigger trg_reverse_stock_movement
  after delete on public.stock_movements
  for each row execute function public.reverse_stock_movement();

-- Fonction de recalcul complet du stock (apres inventaire / verification)
create or replace function public.recalculate_stock(p_product_id uuid)
returns numeric
language plpgsql
as $$
declare
  v_initial numeric;
  v_sum numeric;
begin
  select initial_stock_kg into v_initial from public.stock_levels where product_id = p_product_id;
  select coalesce(sum(quantity_kg), 0) into v_sum from public.stock_movements where product_id = p_product_id;

  update public.stock_levels
  set current_stock_kg = coalesce(v_initial, 0) + v_sum,
      updated_at = now()
  where product_id = p_product_id;

  return coalesce(v_initial, 0) + v_sum;
end;
$$;

-- ---------------------------------------------------------------------
-- reports (historique des rapports generes)
-- ---------------------------------------------------------------------
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  report_type text not null,
  format text not null default 'pdf',
  period_start date,
  period_end date,
  params jsonb,
  generated_by uuid references public.profiles (id),
  generated_at timestamptz not null default now()
);

-- =====================================================================
-- Row Level Security
-- =====================================================================
alter table public.profiles enable row level security;
alter table public.clients enable row level security;
alter table public.products enable row level security;
alter table public.trucks enable row level security;
alter table public.weighbridge_tickets enable row level security;
alter table public.production_logs enable row level security;
alter table public.stock_levels enable row level security;
alter table public.stock_movements enable row level security;
alter table public.reports enable row level security;

-- Fonction utilitaire : role de l'utilisateur courant
create or replace function public.current_role_name()
returns user_role
language sql
security definer
set search_path = public
stable
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_write_role()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    (select role from public.profiles where id = auth.uid())
      in ('admin', 'responsable_site', 'operateur_bascule'),
    false
  );
$$;

create or replace function public.is_admin_role()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select coalesce(
    (select role from public.profiles where id = auth.uid()) in ('admin', 'responsable_site'),
    false
  );
$$;

-- profiles : chacun voit son propre profil, admin/responsable voient tout le monde
create policy "profiles_select" on public.profiles
  for select using (id = auth.uid() or public.is_admin_role());

create policy "profiles_update_self" on public.profiles
  for update using (id = auth.uid() or public.is_admin_role());

create policy "profiles_insert_admin" on public.profiles
  for insert with check (id = auth.uid() or public.is_admin_role());

-- Tables de reference : lecture pour tous les authentifies, ecriture pour roles habilites
create policy "clients_select" on public.clients for select using (auth.role() = 'authenticated');
create policy "clients_write" on public.clients for insert with check (public.is_write_role());
create policy "clients_update" on public.clients for update using (public.is_write_role());
create policy "clients_delete" on public.clients for delete using (public.is_admin_role());

create policy "products_select" on public.products for select using (auth.role() = 'authenticated');
create policy "products_write" on public.products for insert with check (public.is_write_role());
create policy "products_update" on public.products for update using (public.is_write_role());
create policy "products_delete" on public.products for delete using (public.is_admin_role());

create policy "trucks_select" on public.trucks for select using (auth.role() = 'authenticated');
create policy "trucks_write" on public.trucks for insert with check (public.is_write_role());
create policy "trucks_update" on public.trucks for update using (public.is_write_role());
create policy "trucks_delete" on public.trucks for delete using (public.is_admin_role());

-- Bons de pesee : lecture pour tous, ecriture pour operateur/responsable/admin
create policy "tickets_select" on public.weighbridge_tickets for select using (auth.role() = 'authenticated');
create policy "tickets_insert" on public.weighbridge_tickets for insert with check (public.is_write_role());
create policy "tickets_update" on public.weighbridge_tickets for update using (public.is_write_role());
create policy "tickets_delete" on public.weighbridge_tickets for delete using (public.is_admin_role());

-- Production
create policy "production_select" on public.production_logs for select using (auth.role() = 'authenticated');
create policy "production_insert" on public.production_logs for insert with check (public.is_write_role());
create policy "production_update" on public.production_logs for update using (public.is_write_role());
create policy "production_delete" on public.production_logs for delete using (public.is_admin_role());

-- Stocks
create policy "stock_levels_select" on public.stock_levels for select using (auth.role() = 'authenticated');
create policy "stock_levels_update" on public.stock_levels for update using (public.is_write_role());

create policy "stock_movements_select" on public.stock_movements for select using (auth.role() = 'authenticated');
create policy "stock_movements_insert" on public.stock_movements for insert with check (public.is_write_role());
create policy "stock_movements_update" on public.stock_movements for update using (public.is_write_role());
create policy "stock_movements_delete" on public.stock_movements for delete using (public.is_admin_role());

-- Rapports
create policy "reports_select" on public.reports for select using (auth.role() = 'authenticated');
create policy "reports_insert" on public.reports for insert with check (auth.role() = 'authenticated');

-- ---------------------------------------------------------------------
-- Creation automatique du profil a l'inscription d'un utilisateur
-- ---------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.email),
    coalesce((new.raw_user_meta_data ->> 'role')::user_role, 'lecture_seule')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =====================================================================
-- Donnees de demarrage (optionnel)
-- =====================================================================
insert into public.products (name, unit, price_per_ton, min_stock_kg, max_stock_kg)
values
  ('Grave 0/31.5 recyclee', 'kg', 8.5, 200000, 2000000),
  ('Beton concasse 0/80', 'kg', 6.0, 150000, 1500000),
  ('Sable recycle 0/4', 'kg', 9.0, 100000, 1000000),
  ('Tout venant', 'kg', 4.5, 100000, 1200000)
on conflict (name) do nothing;
