import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, ScrollView, SafeAreaView, TouchableOpacity, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

interface Coach {
  name: string;
  count: number;
}

export default function GuidanceScreen() {
  const [selectedPlatform, setSelectedPlatform] = useState<number>(2); // Default to Platform 2
  const [etaTime, setEtaTime] = useState<number>(180); // 180 seconds = 3 minutes

  // Pre-populated initial mock data matching user's exact specification
  const [coachesData, setCoachesData] = useState<{[key: number]: Coach[]}>({
    1: [
      { name: 'A1', count: 42 },
      { name: 'A2', count: 58 },
      { name: 'B1', count: 25 },
      { name: 'B2', count: 35 },
      { name: 'C1', count: 82 },
      { name: 'C2', count: 50 },
    ],
    2: [
      { name: 'A1', count: 32 },
      { name: 'A2', count: 71 },
      { name: 'B1', count: 18 },
      { name: 'B2', count: 29 },
      { name: 'C1', count: 94 },
      { name: 'C2', count: 67 },
    ],
    3: [
      { name: 'A1', count: 60 },
      { name: 'A2', count: 45 },
      { name: 'B1', count: 38 },
      { name: 'B2', count: 12 },
      { name: 'C1', count: 77 },
      { name: 'C2', count: 85 },
    ]
  });

  // Dynamic countdown timer for next train ETA (updates every 30 seconds)
  useEffect(() => {
    const timer = setInterval(() => {
      setEtaTime((prev) => {
        const next = prev <= 30 ? 180 : prev - 30; // resets or counts down
        return next;
      });
    }, 30000);
    return () => clearInterval(timer);
  }, []);

  // Simulated live API poll updating coach crowd densities every 30 seconds
  useEffect(() => {
    const apiPoll = setInterval(() => {
      setCoachesData((prev) => {
        const updated = { ...prev };
        Object.keys(updated).forEach((platKey) => {
          const platNum = Number(platKey);
          updated[platNum] = updated[platNum].map((coach) => {
            // Apply slight crowd density shifts representing IoT gates scans
            const shift = Math.floor(Math.random() * 7) - 3; // -3 to +3
            // Keep counts within reasonable bounds
            const newCount = Math.max(8, Math.min(115, coach.count + shift));
            return { ...coach, count: newCount };
          });
        });
        return updated;
      });
    }, 30000);
    return () => clearInterval(apiPoll);
  }, []);

  // Format dynamic ETA label
  const formatEta = () => {
    const minutes = Math.floor(etaTime / 60);
    const seconds = etaTime % 60;
    return `Next train in ${minutes} min${seconds > 0 ? ` ${seconds} sec` : ''}`;
  };

  // Get current selected coaches
  const currentCoaches = coachesData[selectedPlatform] || [];

  // Determine least crowded coach dynamically
  const leastCrowded = currentCoaches.reduce((min, c) => c.count < min.count ? c : min, currentCoaches[0] || { name: 'A1', count: 100 });

  // Get color code and label based on crowd occupancy count
  const getCoachStatus = (count: number) => {
    if (count <= 35) {
      return {
        label: 'Low Crowding',
        color: '#10b981',
        bg: 'rgba(16, 185, 129, 0.15)',
        border: 'rgba(16, 185, 129, 0.3)',
      };
    } else if (count <= 75) {
      return {
        label: 'Moderate Crowding',
        color: '#f59e0b',
        bg: 'rgba(245, 158, 11, 0.15)',
        border: 'rgba(245, 158, 11, 0.3)',
      };
    } else {
      return {
        label: 'Heavy Crowding',
        color: '#ef4444',
        bg: 'rgba(239, 68, 68, 0.15)',
        border: 'rgba(239, 68, 68, 0.3)',
      };
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Coach Guidance</Text>
        <Text style={styles.subtitle}>Avoid boarding crowded local train sections</Text>
      </View>

      {/* Platform selector tabs */}
      <View style={styles.tabContainer}>
        {[1, 2, 3].map((platNum) => (
          <TouchableOpacity
            key={platNum}
            style={[
              styles.tab,
              selectedPlatform === platNum && styles.activeTab
            ]}
            onPress={() => setSelectedPlatform(platNum)}
          >
            <Text style={[
              styles.tabText,
              selectedPlatform === platNum && styles.activeTabText
            ]}>
              Platform {platNum}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Dynamic Train ETA Banner */}
      <View style={styles.etaBanner}>
        <Text style={styles.etaText}>
          📍 Platform {selectedPlatform}  •  <Text style={styles.etaHighlight}>{formatEta()}</Text>
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
        {/* Dynamic Coach Grid */}
        <View style={styles.gridContainer}>
          {currentCoaches.map((coach) => {
            const status = getCoachStatus(coach.count);
            const isLeast = coach.name === leastCrowded.name;

            return (
              <View
                key={coach.name}
                style={[
                  styles.coachCard,
                  { backgroundColor: status.bg, borderColor: isLeast ? '#7c8cf8' : status.border },
                  isLeast && styles.starredCard
                ]}
              >
                <View style={styles.cardHeader}>
                  <Text style={[styles.coachName, { color: isLeast ? '#7c8cf8' : '#e8eaf0' }]}>
                    {coach.name}{isLeast ? '★' : ''}
                  </Text>
                  {isLeast && (
                    <View style={styles.starBadge}>
                      <Text style={styles.starBadgeText}>LEAST CROWDED</Text>
                    </View>
                  )}
                </View>

                <View style={styles.cardBody}>
                  <Text style={styles.countNumber}>{coach.count}</Text>
                  <Text style={styles.countLabel}>estimated passengers</Text>
                </View>

                <View style={[styles.statusIndicator, { backgroundColor: status.color }]}>
                  <Text style={styles.statusText}>{status.label}</Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Dynamic guidance recommendation block */}
        <View style={styles.recommendationCard}>
          <Text style={styles.recIcon}>📢</Text>
          <View style={styles.recContent}>
            <Text style={styles.recTitle}>Recommended Action</Text>
            <Text style={styles.recMessage}>
              Walk to coach <Text style={styles.boldText}>{leastCrowded.name}</Text> — least crowded segment at current platform gates.
            </Text>
          </View>
        </View>

        {/* Informative tips */}
        <View style={styles.tipCard}>
          <Text style={styles.tipTitle}>💡 How Coach Guidance Works</Text>
          <Text style={styles.tipText}>
            Our high-accuracy smart cameras and entry gate scanner data estimate local train platform boarding weights, providing you with real-time green zones before your local train pulls into the station.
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
    paddingTop: 16,
  },
  header: {
    paddingHorizontal: 20,
    marginBottom: 16,
  },
  title: {
    color: '#e8eaf0',
    fontSize: 24,
    fontWeight: '800',
  },
  subtitle: {
    color: '#9ca3af',
    fontSize: 13,
    marginTop: 4,
  },
  tabContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    gap: 8,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 12,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeTab: {
    backgroundColor: '#2b3563',
    borderColor: '#7c8cf8',
  },
  tabText: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '600',
  },
  activeTabText: {
    color: '#ffffff',
    fontWeight: '700',
  },
  etaBanner: {
    backgroundColor: '#1e2538',
    marginHorizontal: 20,
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#2d3a5e',
  },
  etaText: {
    color: '#9ca3af',
    fontSize: 13,
    fontWeight: '600',
  },
  etaHighlight: {
    color: '#7c8cf8',
    fontWeight: '700',
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingBottom: 40,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: 12,
    marginBottom: 20,
  },
  coachCard: {
    width: (width - 52) / 2,
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'space-between',
    height: 140,
  },
  starredCard: {
    borderWidth: 1.8,
    shadowColor: '#7c8cf8',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  coachName: {
    fontSize: 20,
    fontWeight: '800',
  },
  starBadge: {
    backgroundColor: '#7c8cf8',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  starBadgeText: {
    color: '#0f1117',
    fontSize: 7,
    fontWeight: '900',
  },
  cardBody: {
    marginVertical: 12,
  },
  countNumber: {
    color: '#ffffff',
    fontSize: 28,
    fontWeight: '800',
  },
  countLabel: {
    color: '#9ca3af',
    fontSize: 10,
    fontWeight: '500',
  },
  statusIndicator: {
    borderRadius: 8,
    paddingVertical: 3,
    alignItems: 'center',
  },
  statusText: {
    color: '#ffffff',
    fontSize: 9,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  recommendationCard: {
    backgroundColor: '#1b1d36',
    borderWidth: 1.5,
    borderColor: '#7c8cf8',
    borderRadius: 16,
    padding: 16,
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  recIcon: {
    fontSize: 24,
  },
  recContent: {
    flex: 1,
  },
  recTitle: {
    color: '#7c8cf8',
    fontSize: 12,
    fontWeight: '800',
    textTransform: 'uppercase',
  },
  recMessage: {
    color: '#e8eaf0',
    fontSize: 13,
    marginTop: 4,
    lineHeight: 18,
  },
  boldText: {
    fontWeight: '800',
    color: '#7c8cf8',
  },
  tipCard: {
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 16,
    padding: 16,
  },
  tipTitle: {
    color: '#e8eaf0',
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
  },
  tipText: {
    color: '#9ca3af',
    fontSize: 11,
    lineHeight: 16,
  },
});
