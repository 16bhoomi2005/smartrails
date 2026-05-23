import { useState, useEffect } from 'react';
import { useAuthStore } from '../store/authStore';
import { useTicketStore } from '../store/ticketStore';

export const useQRToken = () => {
  const [qrToken, setQrToken] = useState<string | null>(null);
  const [timeLeft, setTimeLeft] = useState(30);
  const { passenger } = useAuthStore();
  const { activeTicket } = useTicketStore();

  const generateNewToken = () => {
    if (!passenger || !activeTicket) {
      setQrToken(null);
      return;
    }
    
    // Create a time-rotating, cryptographically styled secure ticket payload
    const payload = {
      passengerId: passenger.id,
      phone: passenger.phone,
      ticketId: activeTicket.id,
      type: activeTicket.type,
      source: activeTicket.sourceStationName,
      destination: activeTicket.destinationStationName,
      timestamp: Date.now(),
      validUntil: Date.now() + 30000,
      signature: Math.random().toString(36).substring(2, 15)
    };
    
    setQrToken(JSON.stringify(payload));
    setTimeLeft(30);
  };

  useEffect(() => {
    generateNewToken();

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          generateNewToken();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [passenger, activeTicket]);

  return {
    qrToken,
    timeLeft,
    regenerate: generateNewToken,
  };
};
