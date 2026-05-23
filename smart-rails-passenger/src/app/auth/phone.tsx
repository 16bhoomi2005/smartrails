import React, { useState } from 'react';
import { StyleSheet, Text, View, TextInput, TouchableOpacity, ActivityIndicator, SafeAreaView } from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { useAuth } from '../../hooks/useAuth';

export default function PhoneLogin() {
  const [phone, setPhone] = useState('');
  const { sendOTP, loading, error } = useAuth();
  const { redirectTo } = useLocalSearchParams<{ redirectTo?: string }>();
  const router = useRouter();

  const handleSend = async () => {
    if (phone.length < 10) return;
    const success = await sendOTP(phone);
    if (success) {
      router.push({
        pathname: '/auth/otp',
        params: { phone, redirectTo: redirectTo || '' }
      });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Enter your number</Text>
        <Text style={styles.subtitle}>We will send a 6-digit OTP to verify</Text>
      </View>

      <View style={styles.form}>
        <Text style={styles.label}>Phone Number</Text>
        <View style={styles.inputWrap}>
          <Text style={styles.prefix}>+91</Text>
          <TextInput
            style={styles.input}
            placeholder="98765 43210"
            placeholderTextColor="#374151"
            keyboardType="phone-pad"
            maxLength={10}
            value={phone}
            onChangeText={setPhone}
          />
        </View>

        {error && <Text style={styles.errorText}>{error}</Text>}

        <TouchableOpacity 
          style={[styles.button, phone.length < 10 && styles.disabledButton]} 
          onPress={handleSend}
          disabled={phone.length < 10 || loading}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <Text style={styles.buttonText}>Send OTP</Text>
          )}
        </TouchableOpacity>
      </View>

      <Text style={styles.footerNote}>
        By continuing you agree to our terms
      </Text>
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
  },
  form: {
    flex: 1,
    justifyContent: 'center',
  },
  label: {
    color: '#9ca3af',
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  inputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#2d3a5e',
    borderRadius: 12,
    paddingHorizontal: 16,
    height: 56,
  },
  prefix: {
    color: '#e8eaf0',
    fontSize: 16,
    fontWeight: '600',
    marginRight: 12,
  },
  input: {
    flex: 1,
    color: '#e8eaf0',
    fontSize: 16,
    fontWeight: '500',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 13,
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
  footerNote: {
    color: '#4b5563',
    fontSize: 11,
    textAlign: 'center',
    lineHeight: 16,
  },
});
