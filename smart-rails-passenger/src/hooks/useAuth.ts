import { useState } from 'react';
import { api } from '../services/api';
import { setSecureItem, deleteSecureItem } from '../services/secureStore';
import { useAuthStore } from '../store/authStore';
import { socketService } from '../services/socket';

export const useAuth = () => {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [attempts, setAttempts] = useState(0);
  const [isLocked, setIsLocked] = useState(false);
  const { setToken, setPassenger, logout: storeLogout } = useAuthStore();

  const sendOTP = async (phone: string): Promise<boolean> => {
    setLoading(true);
    setError(null);
    try {
      // Validate phone format (+91 XXXXXXXXXX format, i.e., 10 digits)
      if (phone.length !== 10 || !/^\d+$/.test(phone)) {
        throw new Error('Invalid format. Please enter a valid 10-digit mobile number.');
      }
      
      // Perform live API call to POST /api/v1/passenger/otp/request
      const response = await api.post('/passenger/otp/request', { phone });
      
      setLoading(false);
      return true;
    } catch (err: any) {
      const errMsg = err?.response?.data?.error?.message || err?.message || 'Failed to send OTP.';
      setError(errMsg);
      setLoading(false);
      return false;
    }
  };

  const verifyOTP = async (phone: string, otp: string): Promise<boolean> => {
    if (isLocked) {
      setError('Account temporarily locked. Too many failed attempts.');
      return false;
    }

    setLoading(true);
    setError(null);
    try {
      // Perform live API call to POST /api/v1/passenger/otp/verify
      const response = await api.post('/passenger/otp/verify', { phone, otp });
      
      const { token: jwtToken, passenger: passengerProfile } = response.data;

      // Store in Zustand
      setToken(jwtToken);
      setPassenger(passengerProfile);

      // Persist JWT token and passenger profile to SecureStore (with localstorage fallback)
      await setSecureItem('jwt_token', jwtToken);
      await setSecureItem('passenger_profile', JSON.stringify(passengerProfile));

      // Connect real-time sockets
      socketService.connect(jwtToken);

      setLoading(false);
      return true;
    } catch (err: any) {
      const nextAttempts = attempts + 1;
      setAttempts(nextAttempts);

      if (nextAttempts >= 3) {
        setIsLocked(true);
        setError('Wrong OTP. Attempt limit exceeded! You have been locked out.');
      } else {
        const errMsg = err?.response?.data?.error?.message || err?.message || 'Invalid verification code.';
        setError(`${errMsg} (${nextAttempts}/3 attempts)`);
      }
      
      setLoading(false);
      return false;
    }
  };

  const logout = async () => {
    try {
      await deleteSecureItem('jwt_token');
      await deleteSecureItem('passenger_profile');
    } catch (err) {
      console.warn('SecureStore delete error:', err);
    }
    socketService.disconnect();
    
    // Reset ticket store to prevent leaking state between logins
    try {
      const { useTicketStore } = require('../store/ticketStore');
      useTicketStore.setState({ activeTicket: null, ticketsHistory: [] });
    } catch (err) {
      console.warn('Failed to clear ticket store on logout:', err);
    }

    storeLogout();
  };

  return {
    loading,
    error,
    isLocked,
    attempts,
    sendOTP,
    verifyOTP,
    logout,
  };
};
