import { create } from 'zustand';

export interface Station {
  id: string;
  name: string;
  code: string;
}

export interface Platform {
  id: string;
  number: number;
  capacity: number;
  currentCount: number;
  status: 'NORMAL' | 'MODERATE' | 'CRITICAL';
}

export interface Coach {
  id: string;
  number: number;
  type: string;
  capacity: number;
  currentCount: number;
  status: 'low' | 'med' | 'high';
}

interface StationState {
  stations: Station[];
  selectedStation: Station | null;
  platforms: Platform[];
  coaches: Coach[];
  crowdLevel: 'NORMAL' | 'MODERATE' | 'CRITICAL';
  setStations: (stations: Station[]) => void;
  setSelectedStation: (station: Station | null) => void;
  setPlatforms: (platforms: Platform[]) => void;
  setCoaches: (coaches: Coach[]) => void;
  setCrowdLevel: (level: 'NORMAL' | 'MODERATE' | 'CRITICAL') => void;
}

export const useStationStore = create<StationState>((set) => ({
  stations: [],
  selectedStation: null,
  platforms: [],
  coaches: [],
  crowdLevel: 'NORMAL',
  setStations: (stations) => set({ stations }),
  setSelectedStation: (station) => set({ selectedStation: station }),
  setPlatforms: (platforms) => set({ platforms }),
  setCoaches: (coaches) => set({ coaches }),
  setCrowdLevel: (level) => set({ crowdLevel: level }),
}));
