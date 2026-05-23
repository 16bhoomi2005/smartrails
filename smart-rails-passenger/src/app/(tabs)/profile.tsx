import React from 'react';
import { StyleSheet, Text, View, TouchableOpacity, SafeAreaView, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { useAuthStore } from '../../store/authStore';
import { useAuth } from '../../hooks/useAuth';

export default function ProfileScreen() {
  const { passenger } = useAuthStore();
  const { logout } = useAuth();
  const router = useRouter();

  const handleSignOut = () => {
    const performLogout = async () => {
      await logout();
      router.replace('/auth/phone');
    };

    if (Platform.OS === 'web') {
      const confirmLogout = window.confirm('Are you sure you want to log out of Smart Rails?');
      if (confirmLogout) {
        performLogout();
      }
    } else {
      Alert.alert(
        'Sign Out',
        'Are you sure you want to log out of Smart Rails?',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'Log Out', 
            style: 'destructive',
            onPress: performLogout
          }
        ]
      );
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <Text style={styles.title}>Account Settings</Text>

      <View style={styles.profileSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {passenger?.phone ? passenger.phone.substring(passenger.phone.length - 2) : 'SR'}
          </Text>
        </View>
        <Text style={styles.nameText}>{passenger?.name || 'Smart Rails Passenger'}</Text>
        <Text style={styles.phoneText}>+91 {passenger?.phone || '9999999999'}</Text>
      </View>

      <View style={styles.menuSection}>
        <TouchableOpacity style={styles.menuItem}>
          <Text style={styles.menuItemText}>💳 Payment Methods</Text>
          <Text style={styles.menuItemSub}>Manage digital wallet & passes</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem}>
          <Text style={styles.menuItemText}>🔔 Notifications</Text>
          <Text style={styles.menuItemSub}>Configure crowd alerts & advisories</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem}>
          <Text style={styles.menuItemText}>🛡️ Security & Privacy</Text>
          <Text style={styles.menuItemSub}>Authorized devices & biometric key</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.menuItem}>
          <Text style={styles.menuItemText}>❓ Help & Support</Text>
          <Text style={styles.menuItemSub}>Contact passenger authority helpline</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity style={styles.logoutButton} onPress={handleSignOut}>
        <Text style={styles.logoutButtonText}>Secure Sign Out</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f1117',
    paddingHorizontal: 24,
    paddingTop: 20,
    justifyContent: 'space-between',
    paddingBottom: 40,
  },
  title: {
    color: '#e8eaf0',
    fontSize: 24,
    fontWeight: '800',
    marginBottom: 20,
  },
  profileSection: {
    alignItems: 'center',
    marginVertical: 12,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#1e2d4d',
    borderWidth: 2,
    borderColor: '#7c8cf8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  avatarText: {
    color: '#7c8cf8',
    fontSize: 24,
    fontWeight: '800',
  },
  nameText: {
    color: '#e8eaf0',
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  phoneText: {
    color: '#9ca3af',
    fontSize: 13,
  },
  menuSection: {
    flex: 1,
    justifyContent: 'center',
    marginVertical: 24,
    gap: 16,
  },
  menuItem: {
    backgroundColor: '#161b27',
    borderWidth: 1,
    borderColor: '#1e2538',
    borderRadius: 16,
    padding: 16,
  },
  menuItemText: {
    color: '#e8eaf0',
    fontSize: 14,
    fontWeight: '700',
    marginBottom: 4,
  },
  menuItemSub: {
    color: '#6b7280',
    fontSize: 11,
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: '#ef4444',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#ef4444',
    fontSize: 14,
    fontWeight: '700',
  },
});
