import axios from 'axios';
import { useAuthStore } from '../store/authStore';

// We default to localhost, but support Android emulator loopback if running in emulator
const API_URL = 'http://10.0.2.2:3000/api/v1'; // Falls back to localhost in hooks if needed

import { router } from 'expo-router';

import { deleteSecureItem } from './secureStore';
import { socketService } from './socket';

export const api = axios.create({
  baseURL: 'http://localhost:3000/api/v1',
  timeout: 10000,
});

api.interceptors.request.use(async (config) => {
  const token = useAuthStore.getState().token;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
}, (error) => {
  return Promise.reject(error);
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response && error.response.status === 401) {
      console.warn('⚡ Session invalid or expired. Performing auto-logout redirection...');
      
      // Clear token and passenger profile from secure store
      try {
        await deleteSecureItem('jwt_token');
        await deleteSecureItem('passenger_profile');
      } catch (err) {
        console.warn('SecureStore delete error in interceptor:', err);
      }

      // Disconnect socket connection
      socketService.disconnect();

      // Reset ticket store to prevent leaking state between logins
      try {
        const { useTicketStore } = require('../store/ticketStore');
        useTicketStore.setState({ activeTicket: null, ticketsHistory: [] });
      } catch (err) {
        console.warn('Failed to clear ticket store on auto-logout:', err);
      }

      // Clear token and passenger profile from Zustand state
      const { logout } = useAuthStore.getState();
      logout();
      
      // Cleanly redirect passenger to verification screen
      router.replace('/auth/phone');
    }
    return Promise.reject(error);
  }
);
