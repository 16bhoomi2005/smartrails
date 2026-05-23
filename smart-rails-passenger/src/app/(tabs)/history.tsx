import React, { useState, useEffect } from 'react';
import { StyleSheet, Text, View, FlatList, SafeAreaView, ActivityIndicator, ScrollView, TouchableOpacity } from 'react-native';
import JourneyRow, { Journey } from '../../components/JourneyRow';
import { useAuthStore } from '../../store/authStore';
import { api } from '../../services/api';

export default function TravelHistoryScreen() {
  const [page, setPage] = useState<number>(1);
  const [hasMore, setHasMore] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isInfiniteLoading, setIsInfiniteLoading] = useState<boolean>(false);
  const [journeys, setJourneys] = useState<Journey[]>([]);
  
  // Filtering states
  const [stations, setStations] = useState<{ id: string; name: string }[]>([]);
  const [selectedStationId, setSelectedStationId] = useState<string | null>(null);
  const [dateFilter, setDateFilter] = useState<'all' | '7days' | '30days'>('all');
  
  // Aggregate stats
  const [summary, setSummary] = useState<{ monthlyCount: number; avgCrowd: string }>({
    monthlyCount: 0,
    avgCrowd: 'Low'
  });
  
  const [initialLoading, setInitialLoading] = useState<boolean>(true);

  // Fetch stations for filter bar
  useEffect(() => {
    const fetchStations = async () => {
      const token = useAuthStore.getState().token;
      if (!token) return;

      try {
        const res = await api.get('/stations');
        if (res.data?.success) {
          setStations(res.data.data);
        }
      } catch (err: any) {
        if (err.response?.status !== 401) {
          console.error('Error fetching filter stations:', err);
        }
      }
    };
    fetchStations();
  }, []);

  // Fetch paginated and filtered journey logs
  const loadData = async (targetPage: number, refresh: boolean = false) => {
    const token = useAuthStore.getState().token;
    if (!token) return;

    try {
      if (refresh) {
        setIsRefreshing(true);
      } else if (targetPage > 1) {
        setIsInfiniteLoading(true);
      } else {
        setInitialLoading(true);
      }

      let url = `/history?page=${targetPage}&limit=10`;
      
      if (selectedStationId) {
        url += `&station_id=${selectedStationId}`;
      }

      if (dateFilter === '7days') {
        const start = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();
        url += `&start_date=${start}`;
      } else if (dateFilter === '30days') {
        const start = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
        url += `&start_date=${start}`;
      }

      const res = await api.get(url);
      if (res.data?.success) {
        const fetchedJourneys = res.data.journeys;
        setSummary(res.data.summary);

        if (refresh) {
          setJourneys(fetchedJourneys);
        } else {
          setJourneys((prev) => [...prev, ...fetchedJourneys]);
        }

        // If returned journeys count is less than 10, we've loaded all records
        setHasMore(fetchedJourneys.length === 10);
      }
    } catch (err: any) {
      if (err.response?.status !== 401) {
        console.error('Failed to load travel history:', err);
      }
    } finally {
      setInitialLoading(false);
      setIsRefreshing(false);
      setIsInfiniteLoading(false);
    }
  };

  // Trigger reloading whenever filters change
  useEffect(() => {
    setPage(1);
    loadData(1, true);
  }, [selectedStationId, dateFilter]);

  const onRefresh = () => {
    setPage(1);
    loadData(1, true);
  };

  const onEndReached = () => {
    if (hasMore && !isInfiniteLoading && !isRefreshing && !initialLoading) {
      const nextPage = page + 1;
      setPage(nextPage);
      loadData(nextPage, false);
    }
  };

  const getAvgCrowdColor = (level: string) => {
    switch (level) {
      case 'High': return '#ef4444';
      case 'Moderate': return '#f59e0b';
      default: return '#10b981';
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Travel History</Text>
        <Text style={styles.subtitle}>Track your previous scanned journeys</Text>
      </View>

      {/* Aggregate summary card */}
      <View style={styles.summaryCard}>
        <View style={styles.statBox}>
          <Text style={styles.statCount}>{summary.monthlyCount}</Text>
          <Text style={styles.statLabel}>journeys this month</Text>
        </View>
        <View style={styles.dividerLine} />
        <View style={styles.statBox}>
          <Text style={[styles.statCount, { color: getAvgCrowdColor(summary.avgCrowd) }]}>
            {summary.avgCrowd}
          </Text>
          <Text style={styles.statLabel}>avg platform density</Text>
        </View>
      </View>

      {/* Date filters */}
      <View style={styles.filterGroup}>
        <Text style={styles.filterTitle}>TIMELINE</Text>
        <View style={styles.filterRow}>
          {[
            { id: 'all', label: 'All Time' },
            { id: '7days', label: 'Last 7 Days' },
            { id: '30days', label: 'Last 30 Days' }
          ].map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.filterBtn, dateFilter === item.id && styles.activeFilterBtn]}
              onPress={() => setDateFilter(item.id as any)}
            >
              <Text style={[styles.filterBtnText, dateFilter === item.id && styles.activeFilterBtnText]}>
                {item.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      {/* Station filters */}
      <View style={styles.filterGroup}>
        <Text style={styles.filterTitle}>STATION</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stationScroll}>
          <TouchableOpacity
            style={[styles.stationTab, selectedStationId === null && styles.activeStationTab]}
            onPress={() => setSelectedStationId(null)}
          >
            <Text style={[styles.stationTabText, selectedStationId === null && styles.activeStationTabText]}>
              All Stations
            </Text>
          </TouchableOpacity>
          {stations.map((st) => (
            <TouchableOpacity
              key={st.id}
              style={[styles.stationTab, selectedStationId === st.id && styles.activeStationTab]}
              onPress={() => setSelectedStationId(st.id)}
            >
              <Text style={[styles.stationTabText, selectedStationId === st.id && styles.activeStationTabText]}>
                {st.name}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* Paginated logs list */}
      {initialLoading && journeys.length === 0 ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#7c8cf8" />
          <Text style={styles.loadingText}>Loading travels database...</Text>
        </View>
      ) : (
        <FlatList
          data={journeys}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <JourneyRow journey={item} />}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          onRefresh={onRefresh}
          refreshing={isRefreshing}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.15}
          ListFooterComponent={
            isInfiniteLoading ? (
              <ActivityIndicator style={styles.footerLoader} size="small" color="#7c8cf8" />
            ) : null
          }
          ListEmptyComponent={
            <View style={styles.emptyContainer}>
              <Text style={styles.emptyIcon}>🎫</Text>
              <Text style={styles.emptyText}>No journeys fit the active filters.</Text>
            </View>
          }
        />
      )}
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
  summaryCard: {
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 16,
    marginHorizontal: 20,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statCount: {
    color: '#ffffff',
    fontSize: 24,
    fontWeight: '800',
  },
  statLabel: {
    color: '#6b7280',
    fontSize: 10,
    fontWeight: '600',
    marginTop: 4,
    textTransform: 'uppercase',
  },
  dividerLine: {
    width: 1,
    height: '70%',
    backgroundColor: '#1e2538',
  },
  filterGroup: {
    marginBottom: 16,
    paddingHorizontal: 20,
  },
  filterTitle: {
    color: '#6b7280',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.5,
    marginBottom: 8,
  },
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterBtn: {
    flex: 1,
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 10,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeFilterBtn: {
    backgroundColor: '#1e2d4d',
    borderColor: '#7c8cf8',
  },
  filterBtnText: {
    color: '#9ca3af',
    fontSize: 11,
    fontWeight: '600',
  },
  activeFilterBtnText: {
    color: '#7c8cf8',
    fontWeight: '700',
  },
  stationScroll: {
    gap: 8,
    paddingRight: 16,
  },
  stationTab: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 16,
  },
  activeStationTab: {
    backgroundColor: '#1e2d4d',
    borderColor: '#7c8cf8',
  },
  stationTabText: {
    color: '#9ca3af',
    fontSize: 11,
    fontWeight: '600',
  },
  activeStationTabText: {
    color: '#7c8cf8',
    fontWeight: '700',
  },
  listContainer: {
    paddingHorizontal: 20,
    paddingBottom: 24,
  },
  loadingContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: {
    color: '#6b7280',
    fontSize: 13,
    fontWeight: '600',
  },
  footerLoader: {
    marginVertical: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
    gap: 12,
  },
  emptyIcon: {
    fontSize: 36,
  },
  emptyText: {
    color: '#4b5563',
    fontSize: 13,
    fontWeight: '600',
  },
});
