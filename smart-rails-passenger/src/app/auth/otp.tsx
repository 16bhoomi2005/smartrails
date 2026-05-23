import React, { useState } from 'react';
import { StyleSheet, Text, View, TouchableOpacity, ActivityIndicator, SafeAreaView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../hooks/useAuth';
import OTPInput from '../../components/OTPInput';

export default function OTPVerify() {
  const { phone, redirectTo } = useLocalSearchParams<{ phone: string; redirectTo?: string }>();
  const [code, setCode] = useState('');
  const { verifyOTP, loading, error, isLocked, attempts } = useAuth();
  const router = useRouter();

  const handleVerify = async () => {
    if (code.length < 6 || isLocked) return;
    const success = await verifyOTP(phone, code);
    if (success) {
      if (redirectTo === 'book') {
        router.replace('/book');
      } else {
        router.replace('/(tabs)/home');
      }
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Enter OTP Code</Text>
        <Text style={styles.subtitle}>We sent a verification code to +91 {phone}</Text>
        <View style={styles.demoBanner}>
          <Text style={styles.demoBannerText}>💡 Testing Mode: Enter 123456 to verify</Text>
        </View>
      </View>

      <View style={styles.form}>
        <OTPInput onCodeChange={setCode} />

        {attempts > 0 && !isLocked && (
          <Text style={styles.attemptText}>Remaining attempts: {3 - attempts}/3</Text>
        )}

        {error && <Text style={styles.errorText}>{error}</Text>}

        <TouchableOpacity 
          style={[
            styles.button, 
            (code.length < 6 || loading || isLocked) && styles.disabledButton
          ]} 
          onPress={handleVerify}
          disabled={code.length < 6 || loading || isLocked}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>
              {isLocked ? 'Form Locked' : 'Verify & Continue'}
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity style={styles.resendRow}>
          <Text style={styles.resendText}>Didn't receive code? </Text>
          <Text style={styles.resendLink}>Resend OTP</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
        <Text style={styles.backBtnText}>⬅️ Back to phone number entry</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f1117',
    paddingHorizontal: 24,
    justifyContent: 'space-between',
    paddingBottom: 40,
  },
  header: {
    marginTop: 64,
  },
  title: {
    color: '#e8eaf0',
    fontSize: 28,
    fontWeight: '800',
    marginBottom: 8,
  },
  subtitle: {
    color: '#9ca3af',
    fontSize: 14,
    lineHeight: 20,
    marginBottom: 12,
  },
  demoBanner: {
    backgroundColor: 'rgba(124, 140, 248, 0.15)',
    borderWidth: 1,
    borderColor: 'rgba(124, 140, 248, 0.3)',
    borderRadius: 8,
    paddingVertical: 8,
    paddingHorizontal: 12,
    marginTop: 8,
  },
  demoBannerText: {
    color: '#7c8cf8',
    fontSize: 12,
    fontWeight: '700',
  },
  form: {
    flex: 1,
    justifyContent: 'center',
  },
  attemptText: {
    color: '#f59e0b',
    fontSize: 13,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 12,
  },
  errorText: {
    color: '#ef4444',
    fontSize: 13,
    textAlign: 'center',
    marginTop: 12,
  },
  button: {
    backgroundColor: '#7c8cf8',
    borderRadius: 12,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 24,
  },
  disabledButton: {
    backgroundColor: '#1e2d4d',
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '700',
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 20,
  },
  resendText: {
    color: '#9ca3af',
    fontSize: 13,
  },
  resendLink: {
    color: '#7c8cf8',
    fontSize: 13,
    fontWeight: '600',
  },
  backBtn: {
    alignItems: 'center',
  },
  backBtnText: {
    color: '#4b5563',
    fontSize: 12,
    fontWeight: '600',
  },
});
