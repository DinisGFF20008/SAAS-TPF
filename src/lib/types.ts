export type UserRole =
  | "admin"
  | "responsable_site"
  | "operateur_bascule"
  | "lecture_seule";

export type TruckType = "TPF" | "Exterieur";

export type TicketOperation = "Entree" | "Sortie" | "Decharge" | "Production";

export type TicketSource = "manuel" | "import" | "automatique";

export type MachineType = "Concasseur" | "Cribleur" | "Autre";

export type ProductionObservation =
  | "Normal"
  | "Panne"
  | "Arret"
  | "Bourrage"
  | "Entretien"
  | "Manque_matiere";

export type StockMovementType = "entree" | "sortie" | "production" | "correction";

export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  name: string;
  contact_name: string | null;
  phone: string | null;
  email: string | null;
  address: string | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  unit: string;
  price_per_ton: number | null;
  min_stock_kg: number | null;
  max_stock_kg: number | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Truck {
  id: string;
  plate: string;
  type: TruckType;
  carrier_name: string | null;
  driver_name: string | null;
  capacity_kg: number | null;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface WeighbridgeTicket {
  id: string;
  ticket_number: string;
  ticket_date: string;
  ticket_time: string;
  client_id: string | null;
  carrier: string | null;
  plate: string;
  truck_type: TruckType;
  truck_id: string | null;
  product_id: string;
  operation: TicketOperation;
  gross_weight_kg: number;
  tare_weight_kg: number;
  net_weight_kg: number;
  price_per_ton: number | null;
  operator: string | null;
  observations: string | null;
  source: TicketSource;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  clients?: Pick<Client, "id" | "name"> | null;
  products?: Pick<Product, "id" | "name" | "unit"> | null;
}

export interface ProductionLog {
  id: string;
  production_date: string;
  machine: MachineType;
  start_time: string;
  end_time: string;
  hours_worked: number;
  product_id: string;
  tonnage_declared_kg: number;
  stops_count: number;
  downtime_minutes: number;
  downtime_cause: string | null;
  operator: string | null;
  observation: ProductionObservation;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  products?: Pick<Product, "id" | "name" | "unit"> | null;
}

export interface StockLevel {
  id: string;
  product_id: string;
  initial_stock_kg: number;
  current_stock_kg: number;
  last_correction_kg: number | null;
  last_correction_at: string | null;
  last_correction_by: string | null;
  updated_at: string;
  products?: Pick<Product, "id" | "name" | "unit"> | null;
}

export interface StockMovement {
  id: string;
  product_id: string;
  movement_date: string;
  movement_type: StockMovementType;
  quantity_kg: number;
  reference_type: string | null;
  reference_id: string | null;
  notes: string | null;
  created_by: string | null;
  created_at: string;
  products?: Pick<Product, "id" | "name" | "unit"> | null;
}

export const ROLE_LABELS: Record<UserRole, string> = {
  admin: "Administrateur",
  responsable_site: "Responsable site",
  operateur_bascule: "Operateur bascule",
  lecture_seule: "Lecture seule",
};

export const WRITE_ROLES: UserRole[] = ["admin", "responsable_site", "operateur_bascule"];
export const ADMIN_ROLES: UserRole[] = ["admin", "responsable_site"];
