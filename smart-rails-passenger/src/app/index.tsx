import React, { useEffect, useState } from 'react';
import { StyleSheet, View, ActivityIndicator } from 'react-native';
import { useRouter } from 'expo-router';
import { getSecureItem } from '../services/secureStore';
import { useAuthStore } from '../store/authStore';
import { socketService } from '../services/socket';

export default function Index() {
  const router = useRouter();
  const { setToken, setPassenger, setOnboardingCompleted } = useAuthStore();
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    const checkState = async () => {
      try {
        // 1. Check if onboarding completed
        const hasLaunched = await getSecureItem('has_launched');
        if (hasLaunched === 'true') {
          setOnboardingCompleted(true);
          
          // 2. Check for persistent JWT session
          const savedToken = await getSecureItem('jwt_token');
          const savedProfileStr = await getSecureItem('passenger_profile');

          if (savedToken && savedProfileStr) {
            const savedProfile = JSON.parse(savedProfileStr);
            setToken(savedToken);
            setPassenger(savedProfile);
            
            // Connect to real-time socket broadcaster
            socketService.connect(savedToken);
            
            router.replace('/(tabs)/home');
          } else {
            router.replace('/auth/phone');
          }
        } else {
          router.replace('/onboarding');
        }
      } catch (err) {
        console.warn('SecureStore boot checking error:', err);
        router.replace('/onboarding');
      } finally {
        setChecking(false);
      }
    };

    checkState();
  }, []);

  return (
    <View style={styles.loadingContainer}>
      <ActivityIndicator size="large" color="#7c8cf8" />
    </View>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#0f1117',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
