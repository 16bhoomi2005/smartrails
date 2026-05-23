import { useEffect } from 'react';
import { useStationStore, Station, Platform, Coach } from '../store/stationStore';
import { socketService } from '../services/socket';
import { useAuthStore } from '../store/authStore';
import { api } from '../services/api';

export const useCrowdLevel = () => {
  const { token } = useAuthStore();
  const { 
    selectedStation, 
    setStations, 
    setPlatforms, 
    setCoaches, 
    setCrowdLevel 
  } = useStationStore();

  useEffect(() => {
    // Fetch real stations from PostgreSQL database
    const fetchInitialData = async () => {
      try {
        const response = await api.get('/stations');
        if (response.data?.success) {
          // Map to Station interface, generating short uppercase codes for visual indicators
          const dbStations: Station[] = response.data.data.map((st: any) => {
            // Generate standard short visual codes
            let code = st.name.substring(0, 3).toUpperCase();
            if (st.name.includes('Airoli')) code = 'AIR';
            else if (st.name.includes('Borivali')) code = 'BVI';
            else if (st.name.includes('Thane')) code = 'TNA';
            
            return {
              id: st.id,
              name: st.name,
              code
            };
          });
          setStations(dbStations);
        }
      } catch (err) {
        console.error('Error fetching stations from DB:', err);
      }
    };

    fetchInitialData();
  }, []);

  useEffect(() => {
    if (!selectedStation) return;

    // Simulate/Fetch dynamic platforms and coach data based on selected station
    const loadStationData = () => {
      const demoPlatforms: Platform[] = [
        { id: 'p1', number: 1, capacity: 500, currentCount: Math.floor(Math.random() * 200) + 50, status: 'NORMAL' },
        { id: 'p2', number: 2, capacity: 600, currentCount: Math.floor(Math.random() * 300) + 250, status: 'MODERATE' },
        { id: 'p3', number: 3, capacity: 400, currentCount: Math.floor(Math.random() * 350) + 50, status: 'NORMAL' },
        { id: 'p4', number: 4, capacity: 500, currentCount: Math.floor(Math.random() * 100) + 400, status: 'CRITICAL' },
      ];

      const demoCoaches: Coach[] = [
        { id: 'c1', number: 1, type: 'General', capacity: 100, currentCount: 20, status: 'low' },
        { id: 'c2', number: 2, type: 'Ladies', capacity: 100, currentCount: 65, status: 'med' },
        { id: 'c3', number: 3, type: 'General', capacity: 100, currentCount: 88, status: 'high' },
        { id: 'c4', number: 4, type: 'First Class', capacity: 80, currentCount: 15, status: 'low' },
        { id: 'c5', number: 5, type: 'General', capacity: 100, currentCount: 72, status: 'med' },
      ];

      setPlatforms(demoPlatforms);
      setCoaches(demoCoaches);
      setCrowdLevel('MODERATE');
    };

    loadStationData();

    // Setup Socket connection for real-time scans
    const socket = socketService.connect(token || undefined);
    
    // Listen for WebSocket broadcasts
    socket.on('scan_update', (data: any) => {
      console.log('⚡ Crowd Update Received:', data);
      
      // Retrieve current platforms from store state and update them directly
      const currentPlatforms = useStationStore.getState().platforms;
      const updatedPlatforms = currentPlatforms.map((p) => {
        const shift = Math.floor(Math.random() * 15) - 7;
        const newCount = Math.max(0, Math.min(p.capacity, p.currentCount + shift));
        const newStatus: 'NORMAL' | 'MODERATE' | 'CRITICAL' = 
          newCount > p.capacity * 0.8 ? 'CRITICAL' : newCount > p.capacity * 0.5 ? 'MODERATE' : 'NORMAL';
        return {
          ...p,
          currentCount: newCount,
          status: newStatus
        };
      });
      setPlatforms(updatedPlatforms);
    });

    return () => {
      socket.off('scan_update');
    };
  }, [selectedStation]);
};
