import React from 'react';
import { StyleSheet, Text, View, SafeAreaView, TouchableOpacity, ScrollView } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { useTicketStore } from '../../store/ticketStore';
import { useQRToken } from '../../hooks/useQRToken';
import QRDisplay from '../../components/QRDisplay';
import { api } from '../../services/api';

export default function TicketHomeScreen() {
  const router = useRouter();
  const { passenger, setPassenger } = useAuthStore();
  const { activeTicket, fetchActiveTicket } = useTicketStore();
  const { qrToken, timeLeft, regenerate } = useQRToken();

  React.useEffect(() => {
    const syncDatabaseState = async () => {
      const token = useAuthStore.getState().token;
      if (!token) return;

      try {
        await fetchActiveTicket();
        const profileRes = await api.get('/passenger/profile');
        if (profileRes.data?.success) {
          setPassenger(profileRes.data.passenger);
        }
      } catch (err: any) {
        if (err.response?.status !== 401) {
          console.warn('Failed to sync passenger database state on mount:', err);
        }
      }
    };

    syncDatabaseState();
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      {/* Top Header Card */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeText}>Hello,</Text>
          <Text style={styles.nameText}>{passenger?.name || 'Passenger'}</Text>
        </View>
        <View style={styles.balanceCard}>
          <Text style={styles.balanceLabel}>Card Balance</Text>
          <Text style={styles.balanceValue}>₹{passenger?.balance?.toFixed(2) || '0.00'}</Text>
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {activeTicket ? (
          /* ACTIVE TICKET SCREEN STATE */
          <View style={styles.ticketSection}>
            <View style={styles.journeyBadgeCard}>
              <View style={styles.journeyRow}>
                <View style={styles.stationBadge}>
                  <Text style={styles.stationLabel}>From</Text>
                  <Text style={styles.stationText}>{activeTicket.sourceStationName}</Text>
                </View>
                <Text style={styles.arrowIcon}>➔</Text>
                <View style={[styles.stationBadge, { alignItems: 'flex-end' }]}>
                  <Text style={styles.stationLabel}>To</Text>
                  <Text style={styles.stationText}>{activeTicket.destinationStationName}</Text>
                </View>
              </View>

              <View style={styles.ticketMetaRow}>
                <View style={styles.metaBadge}>
                  <Text style={styles.metaText}>
                    {activeTicket.type === 'SINGLE' ? '🎟️ Single Journey' : activeTicket.type === 'RETURN' ? '🎫 Return Journey' : '🎟️ Platform Pass'}
                  </Text>
                </View>
                <View style={styles.metaBadge}>
                  <Text style={[styles.metaText, styles.greenText]}>● Hashed & Active</Text>
                </View>
              </View>
            </View>

            <QRDisplay 
              token={qrToken} 
              timeLeft={timeLeft} 
              onRefresh={regenerate} 
            />

            <View style={styles.ticketDetailsCard}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Ticket ID</Text>
                <Text style={styles.detailValue}>{activeTicket.id}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Fare Paid</Text>
                <Text style={styles.detailValue}>₹{activeTicket.fare.toFixed(2)}</Text>
              </View>
              <View style={[styles.detailRow, { borderBottomWidth: 0, paddingBottom: 0 }]}>
                <Text style={styles.detailLabel}>Expires At</Text>
                <Text style={styles.detailValue}>
                  {new Date(activeTicket.expiresAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
              </View>
            </View>
          </View>
        ) : (
          /* NO ACTIVE TICKET SCREEN STATE */
          <View style={styles.noTicketSection}>
            <View style={styles.heroCard}>
              <Text style={styles.heroTitle}>No Active Journey</Text>
              <Text style={styles.heroDescription}>
                You currently do not have a booked journey. Select your stations or buy a platform pass to get entry gates QR access.
              </Text>
              
              <TouchableOpacity 
                style={styles.primaryBookButton} 
                onPress={() => router.push('/book')}
              >
                <Text style={styles.primaryBookButtonText}>🎟️ Book New Ticket</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.quickActionsCard}>
              <Text style={styles.quickActionsTitle}>Quick Purchase</Text>
              <TouchableOpacity 
                style={styles.quickActionItem}
                onPress={() => router.push('/book')}
              >
                <View>
                  <Text style={styles.quickActionName}>Platform Entry Pass</Text>
                  <Text style={styles.quickActionDesc}>Valid for 2 hours platform visit</Text>
                </View>
                <Text style={styles.quickActionPrice}>₹10.00</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        <View style={styles.bottomInfo}>
          <Text style={styles.infoTitle}>✨ Pro Travel Tip</Text>
          <Text style={styles.infoText}>
            Always keep your card balance topped up. You can easily recharge your transit wallet in the Profile section.
          </Text>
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
    paddingHorizontal: 24,
    paddingTop: 20,
    marginBottom: 12,
  },
  welcomeText: {
    color: '#9ca3af',
    fontSize: 14,
    fontWeight: '500',
  },
  nameText: {
    color: '#e8eaf0',
    fontSize: 20,
    fontWeight: '800',
    marginTop: 2,
  },
  balanceCard: {
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 14,
    paddingVertical: 8,
    paddingHorizontal: 16,
    alignItems: 'flex-end',
  },
  balanceLabel: {
    color: '#6b7280',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  balanceValue: {
    color: '#10b981',
    fontSize: 16,
    fontWeight: '800',
    marginTop: 2,
  },
  scrollContent: {
    paddingHorizontal: 24,
    paddingTop: 12,
    paddingBottom: 24,
  },
  ticketSection: {
    alignItems: 'center',
  },
  journeyBadgeCard: {
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 20,
    padding: 16,
    width: '100%',
    marginBottom: 8,
  },
  journeyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  stationBadge: {
    flex: 1,
  },
  stationLabel: {
    color: '#7c8cf8',
    fontSize: 10,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  stationText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '800',
    marginTop: 4,
  },
  arrowIcon: {
    color: '#4b5563',
    fontSize: 20,
    fontWeight: '800',
    paddingHorizontal: 12,
  },
  ticketMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: '#1e2538',
    paddingTop: 12,
    marginTop: 12,
  },
  metaBadge: {
    backgroundColor: '#0f1117',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 8,
    paddingVertical: 4,
    paddingHorizontal: 8,
  },
  metaText: {
    color: '#9ca3af',
    fontSize: 10,
    fontWeight: '700',
  },
  greenText: {
    color: '#10b981',
  },
  ticketDetailsCard: {
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 20,
    padding: 16,
    width: '100%',
    marginTop: 8,
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#1e2538',
    paddingBottom: 10,
    marginBottom: 10,
  },
  detailLabel: {
    color: '#6b7280',
    fontSize: 12,
    fontWeight: '600',
  },
  detailValue: {
    color: '#e8eaf0',
    fontSize: 13,
    fontWeight: '800',
  },
  noTicketSection: {
    width: '100%',
    gap: 16,
    marginBottom: 16,
  },
  heroCard: {
    backgroundColor: '#181e35',
    borderWidth: 1.5,
    borderColor: '#2b3563',
    borderRadius: 24,
    padding: 24,
    alignItems: 'center',
  },
  heroTitle: {
    color: '#ffffff',
    fontSize: 22,
    fontWeight: '800',
    textAlign: 'center',
  },
  heroDescription: {
    color: '#9ca3af',
    fontSize: 13,
    lineHeight: 18,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 20,
  },
  primaryBookButton: {
    backgroundColor: '#7c8cf8',
    borderRadius: 14,
    paddingVertical: 14,
    paddingHorizontal: 28,
    width: '100%',
    alignItems: 'center',
    shadowColor: '#7c8cf8',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 4,
  },
  primaryBookButtonText: {
    color: '#ffffff',
    fontSize: 15,
    fontWeight: '700',
  },
  quickActionsCard: {
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 20,
    padding: 16,
  },
  quickActionsTitle: {
    color: '#e8eaf0',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 12,
  },
  quickActionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0f1117',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 14,
    padding: 14,
  },
  quickActionName: {
    color: '#e8eaf0',
    fontSize: 13,
    fontWeight: '700',
  },
  quickActionDesc: {
    color: '#4b5563',
    fontSize: 11,
    fontWeight: '500',
    marginTop: 2,
  },
  quickActionPrice: {
    color: '#10b981',
    fontSize: 15,
    fontWeight: '800',
  },
  bottomInfo: {
    backgroundColor: '#1e2d4d',
    borderRadius: 16,
    padding: 16,
    width: '100%',
  },
  infoTitle: {
    color: '#7c8cf8',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  infoText: {
    color: '#9ca3af',
    fontSize: 11,
    lineHeight: 16,
  },
});
