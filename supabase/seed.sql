-- =====================================================================
-- TPF Recyclage - Donnees fictives pour tester une journee complete
-- =====================================================================
-- A executer APRES schema.sql (et 0002_v2.sql si mise a jour d'une base
-- existante). Toutes les dates sont relatives a CURRENT_DATE : executez ce
-- script le jour ou vous voulez simuler/tester l'exploitation.
--
-- Ce script est idempotent : le rejouer plusieurs fois le meme jour ne
-- duplique ni les clients/camions, ni les bons (numero de bon date du jour),
-- ni la production, ni la correction de stock.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Clients fictifs
-- ---------------------------------------------------------------------
-- (pas de contrainte unique sur le nom : on insere seulement s'il n'existe
-- pas deja un client du meme nom, pour rester idempotent)
insert into public.clients (name, contact_name, phone, email, address, is_active)
select v.name, v.contact_name, v.phone, v.email, v.address, true
from (values
  ('BTP Construction Sud', 'Marc Lefevre', '0600000001', 'contact@btpsud.fr', 'ZI des Ecrevisses, 13000 Marseille'),
  ('Travaux Publics Rhone', 'Sophie Martin', '0600000002', 'contact@tprhone.fr', '12 route de Lyon, 69000 Lyon'),
  ('Demolition Provence', 'Karim Belkacem', '0600000003', 'contact@demo-provence.fr', '5 chemin des Carrieres, 13400 Aubagne')
) as v(name, contact_name, phone, email, address)
where not exists (select 1 from public.clients c where c.name = v.name);

-- ---------------------------------------------------------------------
-- Camions (flotte TPF + exterieurs suivis)
-- ---------------------------------------------------------------------
insert into public.trucks (plate, type, carrier_name, driver_name, capacity_kg, is_active)
values
  ('TPF-001', 'TPF', 'TPF Recyclage', 'Jean Dupont', 25000, true),
  ('TPF-002', 'TPF', 'TPF Recyclage', 'Ali Yildiz', 25000, true),
  ('TPF-003', 'TPF', 'TPF Recyclage', 'Marie Petit', 19000, true),
  ('EXT-777-AA', 'Exterieur', 'Transport Sud Est', 'Paul Girard', 32000, true),
  ('EXT-888-BB', 'Exterieur', 'BTP Construction Sud', 'Nadia Cherif', 26000, true)
on conflict (plate) do nothing;

-- ---------------------------------------------------------------------
-- Seuils de stock (au cas ou le produit existe deja sans seuils)
-- ---------------------------------------------------------------------
update public.products set min_stock_kg = 200000, max_stock_kg = 2000000 where name = 'Grave 0/31.5 recyclee' and min_stock_kg is null;
update public.products set min_stock_kg = 150000, max_stock_kg = 1500000 where name = 'Beton concasse 0/80' and min_stock_kg is null;
update public.products set min_stock_kg = 100000, max_stock_kg = 1000000 where name = 'Sable recycle 0/4' and min_stock_kg is null;
update public.products set min_stock_kg = 100000, max_stock_kg = 1200000 where name = 'Tout venant' and min_stock_kg is null;

-- ---------------------------------------------------------------------
-- Stock initial (uniquement si aucun stock n'existe encore pour le produit)
-- ---------------------------------------------------------------------
insert into public.stock_levels (product_id, initial_stock_kg, current_stock_kg)
select id, 300000, 300000 from public.products where name = 'Grave 0/31.5 recyclee'
on conflict (product_id) do nothing;

insert into public.stock_levels (product_id, initial_stock_kg, current_stock_kg)
select id, 180000, 180000 from public.products where name = 'Beton concasse 0/80'
on conflict (product_id) do nothing;

insert into public.stock_levels (product_id, initial_stock_kg, current_stock_kg)
select id, 15000, 15000 from public.products where name = 'Sable recycle 0/4'
on conflict (product_id) do nothing;

insert into public.stock_levels (product_id, initial_stock_kg, current_stock_kg)
select id, 400000, 400000 from public.products where name = 'Tout venant'
on conflict (product_id) do nothing;

-- ---------------------------------------------------------------------
-- Bons de pesee : simulation d'une journee complete (8h - 17h)
-- Le numero de bon integre la date du jour : le script peut donc etre
-- rejoue sur un nouveau jour sans entrer en conflit avec les bons deja
-- crees precedemment.
-- ---------------------------------------------------------------------
insert into public.weighbridge_tickets (
  ticket_number, ticket_date, ticket_time, client_id, carrier, plate, truck_type,
  product_id, operation, gross_weight_kg, tare_weight_kg, operator, observations, source
)
select
  'SEED-' || to_char(current_date, 'YYYYMMDD') || '-' || v.suffix,
  current_date,
  v.ticket_time::time,
  (select id from public.clients where name = v.client_name),
  v.carrier,
  v.plate,
  v.truck_type::truck_type,
  (select id from public.products where name = v.product_name),
  v.operation::ticket_operation,
  v.gross_weight_kg,
  v.tare_weight_kg,
  'Operateur Test',
  v.observations,
  'manuel'
from (values
  ('0001', '08:05', 'Demolition Provence',      'Demolition Provence',  'EXT-888-BB', 'Exterieur', 'Tout venant',            'Decharge', 28400, 14200, 'Gravats de demolition'),
  ('0002', '08:32', null,                        'TPF Recyclage',        'TPF-001',    'TPF',       'Grave 0/31.5 recyclee', 'Sortie',   26100, 13800, null),
  ('0003', '09:10', 'BTP Construction Sud',       'Transport Sud Est',    'EXT-777-AA', 'Exterieur', 'Beton concasse 0/80',   'Entree',   31200, 13500, 'Beton de demolition propre'),
  ('0004', '10:05', 'Travaux Publics Rhone',      'TPF Recyclage',        'TPF-002',    'TPF',       'Grave 0/31.5 recyclee', 'Sortie',   24800, 13800, null),
  ('0005', '11:15', null,                         'TPF Recyclage',        'TPF-003',    'TPF',       'Sable recycle 0/4',     'Sortie',   19500, 12000, null),
  ('0006', '13:40', 'Demolition Provence',        'Demolition Provence',  'EXT-888-BB', 'Exterieur', 'Tout venant',           'Decharge', 27900, 14200, null),
  ('0007', '14:20', 'BTP Construction Sud',       'Transport Sud Est',    'EXT-777-AA', 'Exterieur', 'Grave 0/31.5 recyclee', 'Sortie',   30500, 13500, null),
  ('0008', '15:45', null,                         'TPF Recyclage',        'TPF-001',    'TPF',       'Beton concasse 0/80',   'Sortie',   25600, 13800, null),
  ('0009', '16:30', 'Travaux Publics Rhone',      'TPF Recyclage',        'TPF-002',    'TPF',       'Sable recycle 0/4',     'Sortie',   18200, 12000, 'Fin de journee')
) as v(suffix, ticket_time, client_name, carrier, plate, truck_type, product_name, operation, gross_weight_kg, tare_weight_kg, observations)
on conflict (ticket_number) do nothing;

-- Cree le mouvement de stock correspondant a chaque bon inseré ci-dessus
insert into public.stock_movements (product_id, movement_date, movement_type, quantity_kg, reference_type, reference_id, notes)
select
  t.product_id,
  t.ticket_date,
  (case when t.operation = 'Sortie' then 'sortie' else 'entree' end)::stock_movement_type,
  case when t.operation = 'Sortie' then -t.net_weight_kg else t.net_weight_kg end,
  'ticket',
  t.id,
  'Mouvement genere par supabase/seed.sql'
from public.weighbridge_tickets t
where t.ticket_number like 'SEED-%'
  and not exists (
    select 1 from public.stock_movements m
    where m.reference_type = 'ticket' and m.reference_id = t.id
  );

-- ---------------------------------------------------------------------
-- Production journaliere (concasseur le matin, cribleur l'apres-midi,
-- avec un arret de 45 minutes sur le concasseur pour illustrer les alertes)
-- ---------------------------------------------------------------------
-- (pas de contrainte unique naturelle : on n'insere que si aucune production
-- de test n'existe deja pour cette machine a la date du jour)
insert into public.production_logs (
  production_date, machine, start_time, end_time, product_id, tonnage_declared_kg,
  stops_count, downtime_minutes, downtime_cause, operator, observation, notes
)
select
  current_date, v.machine::machine_type, v.start_time::time, v.end_time::time,
  (select id from public.products where name = v.product_name),
  v.tonnage_declared_kg, v.stops_count, v.downtime_minutes, v.downtime_cause,
  'Operateur Test', v.observation::production_observation, v.notes
from (values
  ('Concasseur', '07:30', '12:00', 'Grave 0/31.5 recyclee', 38000, 1, 45, 'Bourrage tapis d''alimentation', 'Bourrage', 'Redemarrage apres deblocage manuel'),
  ('Cribleur', '13:00', '17:00', 'Sable recycle 0/4', 21000, 0, 0, null, 'Normal', null)
) as v(machine, start_time, end_time, product_name, tonnage_declared_kg, stops_count, downtime_minutes, downtime_cause, observation, notes)
where not exists (
  select 1 from public.production_logs p
  where p.production_date = current_date and p.machine = v.machine::machine_type and p.operator = 'Operateur Test'
);

-- Mouvements de stock correspondant a la production declaree ci-dessus
-- (chaque execution du script recree ses propres production_logs, donc pas
-- besoin de garde anti-doublon ici : voir l'avertissement en tete de fichier)
insert into public.stock_movements (product_id, movement_date, movement_type, quantity_kg, reference_type, reference_id, notes)
select
  p.product_id,
  p.production_date,
  'production',
  p.tonnage_declared_kg,
  'production_log',
  p.id,
  'Mouvement genere par supabase/seed.sql'
from public.production_logs p
where p.production_date = current_date
  and p.operator = 'Operateur Test'
  and not exists (
    select 1 from public.stock_movements m
    where m.reference_type = 'production_log' and m.reference_id = p.id
  );

-- ---------------------------------------------------------------------
-- Correction de stock (exemple d'inventaire) sur le sable, pour tester
-- l'historique des corrections et l'alerte "stock faible"
-- ---------------------------------------------------------------------
insert into public.stock_movements (product_id, movement_date, movement_type, quantity_kg, reference_type, notes)
select
  p.id,
  current_date,
  'correction',
  -2000,
  'inventaire',
  'Ecart constate lors de l''inventaire hebdomadaire (seed de test)'
from public.products p
where p.name = 'Sable recycle 0/4'
  and not exists (
    select 1 from public.stock_movements m
    where m.product_id = p.id and m.movement_date = current_date and m.reference_type = 'inventaire'
  );
