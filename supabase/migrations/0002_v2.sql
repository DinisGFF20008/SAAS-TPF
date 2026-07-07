-- =====================================================================
-- TPF Recyclage - Migration V2
-- =====================================================================
-- A executer APRES supabase/schema.sql sur une base V1 existante.
-- (Idempotent : peut etre rejoue sans erreur.)
-- =====================================================================

-- ---------------------------------------------------------------------
-- Seuils de stock (min / max) pour les cartes stock et les alertes
-- ---------------------------------------------------------------------
alter table public.products
  add column if not exists min_stock_kg numeric(12, 2),
  add column if not exists max_stock_kg numeric(12, 2);

-- ---------------------------------------------------------------------
-- Suivi des arrets machine sur la production
-- ---------------------------------------------------------------------
alter table public.production_logs
  add column if not exists stops_count integer not null default 0,
  add column if not exists downtime_minutes numeric(6, 2) not null default 0,
  add column if not exists downtime_cause text;

-- ---------------------------------------------------------------------
-- Ajustement du stock quand un mouvement existant est modifie (edition
-- d'un bon de pesee sans passer par une suppression + recreation)
-- ---------------------------------------------------------------------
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

drop policy if exists "stock_movements_update" on public.stock_movements;
create policy "stock_movements_update" on public.stock_movements for update using (public.is_write_role());

-- ---------------------------------------------------------------------
-- Reversion des mouvements de stock supprimes (necessaire pour permettre
-- la suppression d'un bon de pesee sans desynchroniser le
-- stock theorique)
-- ---------------------------------------------------------------------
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

-- Autorise la suppression des mouvements de stock (necessaire pour la
-- modification/suppression des bons de pesee), reservee aux roles admin.
drop policy if exists "stock_movements_delete" on public.stock_movements;
create policy "stock_movements_delete" on public.stock_movements for delete using (public.is_admin_role());

-- ---------------------------------------------------------------------
-- Valeurs par defaut de seuils pour les produits de demarrage (si presents)
-- ---------------------------------------------------------------------
update public.products set min_stock_kg = 200000, max_stock_kg = 2000000
where name = 'Grave 0/31.5 recyclee' and min_stock_kg is null;

update public.products set min_stock_kg = 150000, max_stock_kg = 1500000
where name = 'Beton concasse 0/80' and min_stock_kg is null;

update public.products set min_stock_kg = 100000, max_stock_kg = 1000000
where name = 'Sable recycle 0/4' and min_stock_kg is null;

update public.products set min_stock_kg = 100000, max_stock_kg = 1200000
where name = 'Tout venant' and min_stock_kg is null;
