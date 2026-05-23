import { create } from 'zustand';
import { useAuthStore } from './authStore';
import { api } from '../services/api';

export interface Ticket {
  id: string;
  sourceStationId: string;
  sourceStationName: string;
  destinationStationId: string;
  destinationStationName: string;
  fare: number;
  status: 'ACTIVE' | 'USED' | 'EXPIRED';
  timestamp: string;
  qrToken: string;
  type: 'SINGLE' | 'RETURN' | 'PLATFORM';
  expiresAt: string;
}

interface TicketState {
  activeTicket: Ticket | null;
  ticketsHistory: Ticket[];
  loading: boolean;
  fetchActiveTicket: () => Promise<Ticket | null>;
  fetchTicketsHistory: () => Promise<Ticket[]>;
  bookTicket: (
    sourceId: string,
    sourceName: string,
    destId: string,
    destName: string,
    fare: number,
    type: 'SINGLE' | 'RETURN' | 'PLATFORM'
  ) => Promise<{ success: boolean; error?: string }>;
  clearActiveTicket: () => void;
}

export const useTicketStore = create<TicketState>((set, get) => ({
  activeTicket: null,
  ticketsHistory: [],
  loading: false,

  fetchActiveTicket: async () => {
    if (!useAuthStore.getState().token) return null;
    try {
      set({ loading: true });
      const response = await api.get('/passenger/tickets/active');
      const ticket = response.data?.ticket || null;
      set({ activeTicket: ticket });
      return ticket;
    } catch (err: any) {
      if (err.response?.status !== 401) {
        console.error('Error fetching active ticket from DB:', err.message);
      }
      return null;
    } finally {
      set({ loading: false });
    }
  },

  fetchTicketsHistory: async () => {
    if (!useAuthStore.getState().token) return [];
    try {
      set({ loading: true });
      const response = await api.get('/passenger/tickets/history');
      const history = response.data?.history || [];
      set({ ticketsHistory: history });
      return history;
    } catch (err: any) {
      if (err.response?.status !== 401) {
        console.error('Error fetching tickets history from DB:', err.message);
      }
      return [];
    } finally {
      set({ loading: false });
    }
  },

  bookTicket: async (sourceId, sourceName, destId, destName, fare, type) => {
    const { passenger, setPassenger } = useAuthStore.getState();

    if (!passenger) {
      return { success: false, error: 'User session not found. Please log in again.' };
    }

    const currentBalance = passenger.balance ?? 0;
    if (currentBalance < fare) {
      return { success: false, error: `Insufficient card balance! Card balance is ₹${currentBalance.toFixed(2)}, but the ticket costs ₹${fare.toFixed(2)}.` };
    }

    try {
      // Calculate expiresAt locally to pass to backend
      const validityHours = type === 'PLATFORM' ? 2 : 3;
      const expiresAt = new Date(Date.now() + validityHours * 60 * 60 * 1000).toISOString();

      // Create dynamic temporary QR token payload
      const tempTicketId = 'tkt_temp_' + Math.random().toString(36).substring(2, 9);
      const timestamp = new Date().toISOString();
      const qrToken = JSON.stringify({
        ticketId: tempTicketId,
        phone: passenger.phone,
        type,
        source: sourceName,
        destination: destName,
        timestamp,
      });

      // POST to backend database
      const response = await api.post('/passenger/tickets/book', {
        sourceStationId: sourceId,
        destinationStationId: destId === '' ? null : destId,
        fare,
        type,
        expiresAt,
        qrToken
      });

      if (response.data?.success) {
        const { id, status, createdAt, updatedBalance, qrToken: backendQrToken } = response.data.ticket;

        // Update passenger balance dynamically in frontend auth store
        setPassenger({
          ...passenger,
          balance: parseFloat(updatedBalance)
        });

        const newTicket: Ticket = {
          id,
          sourceStationId: sourceId,
          sourceStationName: sourceName,
          destinationStationId: destId,
          destinationStationName: destName,
          fare,
          status,
          timestamp: createdAt,
          qrToken: backendQrToken || qrToken,
          type,
          expiresAt,
        };

        set((state) => ({
          activeTicket: newTicket,
          ticketsHistory: [newTicket, ...state.ticketsHistory],
        }));

        return { success: true };
      } else {
        return { success: false, error: response.data?.error?.message || 'Failed to complete transaction.' };
      }
    } catch (err: any) {
      console.error('Error booking ticket via backend DB:', err.message);
      return {
        success: false,
        error: err.response?.data?.error?.message || 'Database transaction error occurred.'
      };
    }
  },

  clearActiveTicket: () => {
    set({ activeTicket: null });
  },
}));
