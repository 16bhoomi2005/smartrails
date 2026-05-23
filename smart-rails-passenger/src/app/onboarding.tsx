import React, { useRef, useState } from 'react';
import { 
  StyleSheet, 
  Text, 
  View, 
  FlatList, 
  TouchableOpacity, 
  SafeAreaView, 
  Dimensions, 
  NativeSyntheticEvent, 
  NativeScrollEvent 
} from 'react-native';
import { useRouter } from 'expo-router';
import { setSecureItem } from '../services/secureStore';
import SlideDot from '../components/SlideDot';

const { width } = Dimensions.get('window');

const SLIDES = [
  {
    id: '1',
    title: 'Smart Rails',
    subtitle: 'Travel Smarter on Mumbai Local Trains',
    description: 'Avoid peak congestion and discover the exact passenger occupancy of every coach layout in real-time.',
    icon: '🚇',
  },
  {
    id: '2',
    title: 'Live Crowd Metrics',
    subtitle: 'Avoid the Platform Congestion',
    description: 'Get live color-coded warnings (Normal, Heavy, Critical) synced globally through IoT gate scanners.',
    icon: '📊',
  },
  {
    id: '3',
    title: 'Dynamic Ticketing',
    subtitle: 'Secure Contactless Access',
    description: 'Generate rotating, high-security QR travel codes directly inside your passenger mobile wallet.',
    icon: '🎫',
  },
];

export default function Onboarding() {
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const router = useRouter();

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const scrollOffset = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollOffset / width);
    setActiveIndex(index);
  };

  const completeOnboarding = async () => {
    try {
      // Save completion flag in Expo SecureStore so it never prompts again
      await setSecureItem('has_launched', 'true');
    } catch (err) {
      console.warn('Error writing to SecureStore:', err);
    }
    router.replace('/auth/phone');
  };

  const handleFastBook = async () => {
    try {
      await setSecureItem('has_launched', 'true');
    } catch (err) {
      console.warn('Error writing to SecureStore:', err);
    }
    router.replace({
      pathname: '/auth/phone',
      params: { redirectTo: 'book' }
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.skipHeader}>
        {activeIndex < SLIDES.length - 1 ? (
          <TouchableOpacity onPress={completeOnboarding}>
            <Text style={styles.skipText}>Skip</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ height: 20 }} />
        )}
      </View>

      <FlatList
        ref={flatListRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        renderItem={({ item }) => (
          <View style={styles.slide}>
            <Text style={styles.icon}>{item.icon}</Text>
            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.subtitle}>{item.subtitle}</Text>
            <Text style={styles.description}>{item.description}</Text>
          </View>
        )}
      />

      <View style={styles.footer}>
        <SlideDot total={SLIDES.length} activeIndex={activeIndex} />

        <View style={styles.buttonGroup}>
          <TouchableOpacity style={styles.primaryBtn} onPress={completeOnboarding}>
            <Text style={styles.primaryBtnText}>Get Started</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.secondaryBtn} onPress={completeOnboarding}>
            <Text style={styles.secondaryBtnText}>Already have an account</Text>
          </TouchableOpacity>

          <TouchableOpacity style={styles.fastBookBtn} onPress={handleFastBook}>
            <Text style={styles.fastBookBtnText}>🎟️ Quick Ticket Booking</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f1117',
  },
  skipHeader: {
    alignItems: 'flex-end',
    paddingHorizontal: 24,
    paddingTop: 16,
    height: 40,
  },
  skipText: {
    color: '#9ca3af',
    fontSize: 14,
    fontWeight: '600',
  },
  slide: {
    width: width,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
    boxSizing: 'border-box',
  },
  icon: {
    fontSize: 96,
    marginBottom: 28,
  },
  title: {
    color: '#e8eaf0',
    fontSize: 28,
    fontWeight: '800',
    textAlign: 'center',
    marginBottom: 8,
  },
  subtitle: {
    color: '#7c8cf8',
    fontSize: 15,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 16,
  },
  description: {
    color: '#9ca3af',
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 20,
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 40,
    alignItems: 'center',
  },
  buttonGroup: {
    width: '100%',
    gap: 12,
    marginTop: 16,
  },
  primaryBtn: {
    width: '100%',
    backgroundColor: '#7c8cf8',
    borderRadius: 12,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  secondaryBtn: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#2d3a5e',
    borderRadius: 12,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: '#9ca3af',
    fontSize: 14,
    fontWeight: '600',
  },
  fastBookBtn: {
    width: '100%',
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#7c8cf8',
    borderRadius: 12,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fastBookBtnText: {
    color: '#7c8cf8',
    fontSize: 14,
    fontWeight: '700',
  },
});
