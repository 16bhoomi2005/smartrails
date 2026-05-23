import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

interface QRDisplayProps {
  token: string | null;
  timeLeft: number;
  onRefresh: () => void;
}

export const QRDisplay: React.FC<QRDisplayProps> = ({ token, timeLeft, onRefresh }) => {
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Digital Travel Ticket</Text>
        <Text style={styles.subtitle}>Scan at the entry gate</Text>

        <View style={styles.qrContainer}>
          {token ? (
            <QRCode
              value={token}
              size={220}
              color="#e8eaf0"
              backgroundColor="#161b27"
              logoSize={30}
              logoMargin={2}
              logoBorderRadius={15}
            />
          ) : (
            <ActivityIndicator size="large" color="#7c8cf8" />
          )}
        </View>

        <View style={styles.timerRow}>
          <View style={styles.indicatorContainer}>
            <View style={[
              styles.indicatorDot,
              { backgroundColor: timeLeft < 10 ? '#ef4444' : '#10b981' }
            ]} />
            <Text style={styles.timerText}>Rotates in {timeLeft}s</Text>
          </View>

          <TouchableOpacity style={styles.refreshButton} onPress={onRefresh}>
            <Text style={styles.refreshText}>🔄 Force Reset</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    marginVertical: 24,
  },
  card: {
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 24,
    padding: 24,
    width: 280,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 12 },
    shadowOpacity: 0.3,
    shadowRadius: 24,
    elevation: 8,
  },
  title: {
    color: '#e8eaf0',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  subtitle: {
    color: '#9ca3af',
    fontSize: 12,
    marginBottom: 20,
  },
  qrContainer: {
    padding: 16,
    backgroundColor: '#161b27',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#2d3a5e',
    marginBottom: 20,
  },
  timerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: '#1e2538',
    paddingTop: 16,
  },
  indicatorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  indicatorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 8,
  },
  timerText: {
    color: '#e8eaf0',
    fontSize: 12,
    fontWeight: '600',
  },
  refreshButton: {
    paddingVertical: 6,
    paddingHorizontal: 12,
    backgroundColor: '#1e2d4d',
    borderRadius: 8,
  },
  refreshText: {
    color: '#7c8cf8',
    fontSize: 11,
    fontWeight: '600',
  },
});
export default QRDisplay;
