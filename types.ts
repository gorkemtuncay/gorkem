
export interface District {
  name: string;
}

export interface City {
  name: string;
  districts: string[];
}

export interface Dealer {
  id: string;
  name: string;
  city: string;
  selectedDistricts: string[];
  createdAt: string;
  notes?: string;
  createdBy: string; // Tracks which user created the record
}

export type ViewType = 'form' | 'list' | 'analytics' | 'admin';
export type UserRole = 'dealer' | 'admin' | null;

export interface AppState {
  role: UserRole;
  userName: string;
}
