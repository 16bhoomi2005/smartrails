import React, { useState } from 'react';
import { StyleSheet, Text, View, SafeAreaView, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../store/authStore';
import { useStationStore } from '../store/stationStore';
import { useTicketStore } from '../store/ticketStore';
import { api } from '../services/api';

export default function BookTicketScreen() {
  const router = useRouter();
  const { passenger } = useAuthStore();
  const { stations, setStations } = useStationStore();
  const { bookTicket } = useTicketStore();

  const [source, setSource] = useState<string>('');
  const [destination, setDestination] = useState<string>('');
  const [ticketType, setTicketType] = useState<'SINGLE' | 'RETURN' | 'PLATFORM'>('SINGLE');
  const [loading, setLoading] = useState(false);

  React.useEffect(() => {
    const loadStationsFromDb = async () => {
      if (stations.length > 0) return;
      try {
        const response = await api.get('/stations');
        if (response.data?.success) {
          const dbStations = response.data.data.map((st: any) => {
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
        console.error('Failed to load stations in booking screen:', err);
      }
    };
    loadStationsFromDb();
  }, [stations.length]);

  // Keep a filtered subset in view for clean, premium styling (e.g., Airoli, Borivali, Thane)
  const availableStations = stations.filter(s => 
    s.name === 'Airoli' || s.name === 'Borivali' || s.name === 'Thane'
  );

  // Calculate fare dynamically
  const calculateFare = () => {
    if (ticketType === 'PLATFORM') return 10.00;
    if (!source || !destination) return 0.00;
    
    // Simulating fare based on index difference
    const sourceIdx = availableStations.findIndex(s => s.id === source);
    const destIdx = availableStations.findIndex(s => s.id === destination);
    const distance = Math.abs(sourceIdx - destIdx);
    
    const baseFare = 15.00;
    const distanceFare = distance * 10.00;
    const total = baseFare + distanceFare;

    return ticketType === 'RETURN' ? total * 1.7 : total; // 30% discount on return
  };

  const currentFare = calculateFare();
  const balance = passenger?.balance ?? 0;

  const handleBook = async () => {
    if (ticketType !== 'PLATFORM') {
      if (!source) {
        Alert.alert('Selection Required', 'Please select a source station.');
        return;
      }
      if (!destination) {
        Alert.alert('Selection Required', 'Please select a destination station.');
        return;
      }
      if (source === destination) {
        Alert.alert('Invalid Journey', 'Source and Destination stations cannot be the same.');
        return;
      }
    } else {
      // For platform pass, we default to the selected source or first station
      if (!source) {
        Alert.alert('Selection Required', 'Please select the station you wish to visit.');
        return;
      }
    }

    setLoading(true);
    
    const sourceStation = availableStations.find(s => s.id === source)!;
    const destStation = ticketType === 'PLATFORM' 
      ? sourceStation 
      : availableStations.find(s => s.id === destination)!;

    try {
      // Call store and await database transaction response
      const result = await bookTicket(
        sourceStation.id,
        sourceStation.name,
        ticketType === 'PLATFORM' ? '' : destStation.id,
        ticketType === 'PLATFORM' ? 'Platform Area' : destStation.name,
        currentFare,
        ticketType
      );

      setLoading(false);
      if (result.success) {
        Alert.alert(
          'Booking Successful! 🎉',
          `Your ${ticketType === 'PLATFORM' ? 'Platform Pass' : 'Journey Ticket'} is booked. Wallet balance deducted: ₹${currentFare.toFixed(2)}.`,
          [
            { 
              text: 'Go to Ticket', 
              onPress: () => router.replace('/(tabs)/home') 
            }
          ]
        );
      } else {
        Alert.alert('Booking Failed', result.error || 'Something went wrong.');
      }
    } catch (err) {
      setLoading(false);
      Alert.alert('Booking Failed', 'A network or database connection error occurred.');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Text style={styles.backText}>✕ Close</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>New Ticket</Text>
        <View style={styles.balanceContainer}>
          <Text style={styles.balanceLabel}>Card Balance</Text>
          <Text style={styles.balanceValue}>₹{balance.toFixed(2)}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Ticket Type Selector */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Select Ticket Type</Text>
          <View style={styles.typeRow}>
            {(['SINGLE', 'RETURN', 'PLATFORM'] as const).map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.typeButton,
                  ticketType === type && styles.typeButtonActive
                ]}
                onPress={() => {
                  setTicketType(type);
                  if (type === 'PLATFORM') {
                    setDestination('');
                  }
                }}
              >
                <Text style={[
                  styles.typeButtonText,
                  ticketType === type && styles.typeButtonTextActive
                ]}>
                  {type === 'SINGLE' ? 'Single' : type === 'RETURN' ? 'Return' : 'Platform'}
                </Text>
                <Text style={[
                  styles.typeSubText,
                  ticketType === type && styles.typeSubTextActive
                ]}>
                  {type === 'SINGLE' ? 'One Way' : type === 'RETURN' ? '30% Off' : 'Flat ₹10'}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Station Selectors */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {ticketType === 'PLATFORM' ? 'Station to Visit' : 'Select Stations'}
          </Text>

          {/* Source Station */}
          <Text style={styles.selectLabel}>Source / Entry Station</Text>
          <View style={styles.stationList}>
            {availableStations.map((station) => (
              <TouchableOpacity
                key={station.id}
                style={[
                  styles.stationButton,
                  source === station.id && styles.stationButtonActive
                ]}
                onPress={() => setSource(station.id)}
              >
                <Text style={[
                  styles.stationCode,
                  source === station.id && styles.stationCodeActive
                ]}>{station.code}</Text>
                <Text style={[
                  styles.stationName,
                  source === station.id && styles.stationNameActive
                ]}>{station.name}</Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* Destination Station (Disabled for Platform Pass) */}
          {ticketType !== 'PLATFORM' && (
            <>
              <Text style={[styles.selectLabel, { marginTop: 16 }]}>Destination Station</Text>
              <View style={styles.stationList}>
                {availableStations.map((station) => (
                  <TouchableOpacity
                    key={station.id}
                    style={[
                      styles.stationButton,
                      destination === station.id && styles.stationButtonActive,
                      source === station.id && styles.stationButtonDisabled
                    ]}
                    disabled={source === station.id}
                    onPress={() => setDestination(station.id)}
                  >
                    <Text style={[
                      styles.stationCode,
                      destination === station.id && styles.stationCodeActive,
                      source === station.id && styles.stationCodeDisabled
                    ]}>{station.code}</Text>
                    <Text style={[
                      styles.stationName,
                      destination === station.id && styles.stationNameActive,
                      source === station.id && styles.stationNameDisabled
                    ]}>{station.name}</Text>
                  </TouchableOpacity>
                ))}
              </View>
            </>
          )}
        </View>

        {/* Fare and Pay Summary */}
        <View style={[styles.card, styles.summaryCard]}>
          <View style={styles.summaryRow}>
            <View>
              <Text style={styles.summaryTitle}>Fare Details</Text>
              <Text style={styles.summarySub}>
                {ticketType === 'PLATFORM'
                  ? 'Access pass valid for 2 hours'
                  : source && destination
                    ? `${availableStations.find(s => s.id === source)?.name} ➔ ${availableStations.find(s => s.id === destination)?.name}`
                    : 'Select journey stations'
                }
              </Text>
            </View>
            <Text style={styles.fareAmount}>₹{currentFare.toFixed(2)}</Text>
          </View>

          <TouchableOpacity
            style={[
              styles.bookButton,
              (ticketType !== 'PLATFORM' && (!source || !destination || source === destination)) && styles.bookButtonDisabled,
              (ticketType === 'PLATFORM' && !source) && styles.bookButtonDisabled,
              balance < currentFare && styles.bookButtonError
            ]}
            disabled={
              loading ||
              (ticketType !== 'PLATFORM' && (!source || !destination || source === destination)) ||
              (ticketType === 'PLATFORM' && !source)
            }
            onPress={handleBook}
          >
            <Text style={styles.bookButtonText}>
              {loading
                ? 'Processing Payment...'
                : balance < currentFare
                  ? '🚨 Insufficient Balance'
                  : `Pay & Generate Ticket`
              }
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f1117',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#1e2538',
  },
  backButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#1c2030',
    borderRadius: 8,
  },
  backText: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '600',
  },
  headerTitle: {
    color: '#e8eaf0',
    fontSize: 16,
    fontWeight: '800',
  },
  balanceContainer: {
    alignItems: 'flex-end',
  },
  balanceLabel: {
    color: '#6b7280',
    fontSize: 8,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  balanceValue: {
    color: '#10b981',
    fontSize: 14,
    fontWeight: '800',
  },
  scrollContent: {
    padding: 20,
    gap: 16,
  },
  card: {
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 16,
    padding: 16,
  },
  cardTitle: {
    color: '#e8eaf0',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  typeButton: {
    flex: 1,
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 12,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  typeButtonActive: {
    backgroundColor: '#2b3563',
    borderColor: '#7c8cf8',
  },
  typeButtonText: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '700',
  },
  typeButtonTextActive: {
    color: '#ffffff',
  },
  typeSubText: {
    color: '#4b5563',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  typeSubTextActive: {
    color: '#7c8cf8',
  },
  selectLabel: {
    color: '#7c8cf8',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  stationList: {
    flexDirection: 'row',
    gap: 8,
  },
  stationButton: {
    flex: 1,
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  stationButtonActive: {
    backgroundColor: '#1e2d4d',
    borderColor: '#3b82f6',
  },
  stationButtonDisabled: {
    backgroundColor: '#111420',
    borderColor: '#111420',
    opacity: 0.3,
  },
  stationCode: {
    color: '#9ca3af',
    fontSize: 14,
    fontWeight: '800',
  },
  stationCodeActive: {
    color: '#3b82f6',
  },
  stationCodeDisabled: {
    color: '#4b5563',
  },
  stationName: {
    color: '#4b5563',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 2,
  },
  stationNameActive: {
    color: '#ffffff',
  },
  stationNameDisabled: {
    color: '#4b5563',
  },
  summaryCard: {
    borderWidth: 1.5,
    borderColor: '#2b3563',
    backgroundColor: '#181e35',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  summaryTitle: {
    color: '#7c8cf8',
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  summarySub: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '600',
    marginTop: 2,
  },
  fareAmount: {
    color: '#10b981',
    fontSize: 24,
    fontWeight: '800',
  },
  bookButton: {
    backgroundColor: '#7c8cf8',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  bookButtonDisabled: {
    backgroundColor: '#374151',
    opacity: 0.5,
  },
  bookButtonError: {
    backgroundColor: '#ef4444',
  },
  bookButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
});
