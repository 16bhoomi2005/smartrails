import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

export interface Journey {
  id: string;
  stationName: string;
  platformNumber: number;
  coachName: string;
  crowdLevel: 'Low' | 'Moderate' | 'High';
  scannedAt: string;
}

interface JourneyRowProps {
  journey: Journey;
}

export const JourneyRow: React.FC<JourneyRowProps> = ({ journey }) => {
  // Intelligent date formatter helper
  const formatJourneyDate = (isoString: string) => {
    try {
      const d = new Date(isoString);
      const now = new Date();
      
      const dDate = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      const nowDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      
      const diffTime = nowDate.getTime() - dDate.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      
      const timeStr = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
      
      if (diffDays === 0) {
        return `Today · ${timeStr}`;
      } else if (diffDays === 1) {
        return `Yesterday · ${timeStr}`;
      } else if (diffDays > 0 && diffDays < 7) {
        const daysOfWeek = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
        return `${daysOfWeek[d.getDay()]} · ${timeStr}`;
      } else {
        const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${d.getDate()} ${months[d.getMonth()]} · ${timeStr}`;
      }
    } catch (e) {
      return 'Completed';
    }
  };

  const getCrowdStyles = (level: string) => {
    switch (level) {
      case 'High':
        return {
          color: '#ef4444',
          bg: 'rgba(239, 68, 68, 0.15)',
          border: 'rgba(239, 68, 68, 0.3)'
        };
      case 'Moderate':
        return {
          color: '#f59e0b',
          bg: 'rgba(245, 158, 11, 0.15)',
          border: 'rgba(245, 158, 11, 0.3)'
        };
      default:
        return {
          color: '#10b981',
          bg: 'rgba(16, 185, 129, 0.15)',
          border: 'rgba(16, 185, 129, 0.3)'
        };
    }
  };

  const crowd = getCrowdStyles(journey.crowdLevel);

  return (
    <View style={styles.card}>
      <View style={styles.topRow}>
        <Text style={styles.timeText}>{formatJourneyDate(journey.scannedAt)}</Text>
        <View style={[styles.badge, { backgroundColor: crowd.bg, borderColor: crowd.border }]}>
          <Text style={[styles.badgeText, { color: crowd.color }]}>{journey.crowdLevel}</Text>
        </View>
      </View>

      <View style={styles.bottomRow}>
        <Text style={styles.descriptionText}>
          {journey.stationName} <Text style={styles.divider}>·</Text> Platform {journey.platformNumber} <Text style={styles.divider}>·</Text> Coach {journey.coachName}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 16,
    padding: 16,
    marginBottom: 12,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  timeText: {
    color: '#e8eaf0',
    fontSize: 14,
    fontWeight: '700',
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 10,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  descriptionText: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '600',
  },
  divider: {
    color: '#4b5563',
    fontWeight: '900',
  },
});

export default JourneyRow;
