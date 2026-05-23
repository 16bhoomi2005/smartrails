import { create } from 'zustand';
import { getSecureItem } from '../services/secureStore';

interface PassengerProfile {
  id: string;
  phone: string;
  name?: string;
  balance?: number;
}

interface AuthState {
  token: string | null;
  passenger: PassengerProfile | null;
  isOnboardingCompleted: boolean;
  hydrated: boolean;
  setToken: (token: string | null) => void;
  setPassenger: (passenger: PassengerProfile | null) => void;
  setOnboardingCompleted: (completed: boolean) => void;
  logout: () => void;
  hydrate: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set) => ({
  token: null,
  passenger: null,
  isOnboardingCompleted: false,
  hydrated: false,
  setToken: (token) => set({ token }),
  setPassenger: (passenger) => set({ passenger }),
  setOnboardingCompleted: (completed) => set({ isOnboardingCompleted: completed }),
  logout: () => set({ token: null, passenger: null }),
  hydrate: async () => {
    try {
      const savedToken = await getSecureItem('jwt_token');
      const savedPassenger = await getSecureItem('passenger_profile');
      
      if (savedToken) {
        set({ token: savedToken });
      }
      
      if (savedPassenger) {
        try {
          set({ passenger: JSON.parse(savedPassenger) });
        } catch (err) {
          console.warn('Failed to parse saved passenger profile:', err);
        }
      }
    } catch (err) {
      console.warn('Failed to hydrate auth store:', err);
    } finally {
      set({ hydrated: true });
    }
  },
}));
