import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { Coach } from '../store/stationStore';

interface CoachGridProps {
  coaches: Coach[];
}

export const CoachGrid: React.FC<CoachGridProps> = ({ coaches }) => {
  const getFillColor = (status: 'low' | 'med' | 'high') => {
    switch (status) {
      case 'high':
        return '#ef4444';
      case 'med':
        return '#f59e0b';
      default:
        return '#10b981';
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>ℹ️ Real-time Coach Occupancy</Text>
      
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContainer}
      >
        {coaches.map((c) => (
          <View key={c.id} style={styles.coachBox}>
            {/* Display Coach ID */}
            <Text style={styles.coachId}>C{c.number}</Text>
            <Text style={styles.coachType}>{c.type}</Text>
            
            {/* Visual Fill Percentage bar inside coach */}
            <View style={styles.barContainer}>
              <View style={[
                styles.fillBar,
                { 
                  height: `${(c.currentCount / c.capacity) * 100}%`,
                  backgroundColor: getFillColor(c.status)
                }
              ]} />
            </View>
            <Text style={styles.occupancyVal}>
              {Math.round((c.currentCount / c.capacity) * 100)}%
            </Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 16,
  },
  sectionTitle: {
    color: '#e8eaf0',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 12,
  },
  scrollContainer: {
    paddingRight: 16,
    gap: 8,
  },
  coachBox: {
    width: 72,
    height: 100,
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#2d3a5e',
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 10,
    position: 'relative',
    overflow: 'hidden',
  },
  coachId: {
    color: '#e8eaf0',
    fontSize: 15,
    fontWeight: '700',
    zIndex: 2,
  },
  coachType: {
    color: '#9ca3af',
    fontSize: 8,
    textTransform: 'uppercase',
    fontWeight: '600',
    zIndex: 2,
  },
  barContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    top: 0,
    backgroundColor: 'transparent',
    justifyContent: 'flex-end',
  },
  fillBar: {
    width: '100%',
    opacity: 0.15,
  },
  occupancyVal: {
    color: '#e8eaf0',
    fontSize: 11,
    fontWeight: '700',
    zIndex: 2,
  },
});
export default CoachGrid;
