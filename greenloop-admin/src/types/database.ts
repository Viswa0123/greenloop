export type UserRole = 'user' | 'admin' | 'delivery_partner';
export type PickupStatus = 'pending' | 'assigned' | 'picked' | 'delivered' | 'cancelled';
export type WasteType = 'plastic' | 'paper' | 'metal' | 'glass' | 'organic' | 'e_waste' | 'textile' | 'mixed';
export type PartnerStatus = 'available' | 'busy' | 'offline';

export interface Profile {
  id: string;
  user_id: string;
  full_name: string | null;
  phone: string | null;
  address: string | null;
  avatar_url: string | null;
  rewards_points: number;
  created_at: string;
  updated_at: string;
}

export interface DeliveryPartner {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  vehicle_type: string | null;
  license_number: string | null;
  status: PartnerStatus;
  total_pickups: number;
  rating: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface RecyclingCompany {
  id: string;
  name: string;
  waste_types: WasteType[];
  capacity: number;
  current_load: number;
  location: string;
  contact_email: string | null;
  contact_phone: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Pickup {
  id: string;
  user_id: string;
  delivery_partner_id: string | null;
  recycling_company_id: string | null;
  waste_type: WasteType;
  estimated_weight: number;
  actual_weight: number | null;
  ai_estimated_price: number | null;
  final_price: number | null;
  address: string;
  latitude: number | null;
  longitude: number | null;
  status: PickupStatus;
  scheduled_date: string | null;
  scheduled_time: string | null;
  picked_at: string | null;
  delivered_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  profiles?: Profile;
  delivery_partners?: DeliveryPartner;
  recycling_companies?: RecyclingCompany;
}

export interface Notification {
  id: string;
  user_id: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

export interface AnalyticsDaily {
  id: string;
  date: string;
  total_pickups: number;
  total_weight: number;
  co2_saved: number;
  landfill_reduction: number;
  created_at: string;
}

export interface DashboardStats {
  totalPickups: number;
  pendingPickups: number;
  completedPickups: number;
  activePartners: number;
  totalWasteCollected: number;
}
