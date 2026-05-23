import React from 'react';
import { Tabs } from 'expo-router';
import { StyleSheet, View } from 'react-native';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: '#7c8cf8',
        tabBarInactiveTintColor: '#4b5563',
        tabBarStyle: styles.tabBar,
        tabBarLabelStyle: styles.label,
      }}
    >
      <Tabs.Screen
        name="home"
        options={{
          title: 'Ticket',
          tabBarIcon: ({ color }) => <View style={[styles.iconDot, { backgroundColor: color }]} />,
        }}
      />
      <Tabs.Screen
        name="guidance"
        options={{
          title: 'Guidance',
          tabBarIcon: ({ color }) => <View style={[styles.iconDot, { backgroundColor: color }]} />,
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: 'History',
          tabBarIcon: ({ color }) => <View style={[styles.iconDot, { backgroundColor: color }]} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profile',
          tabBarIcon: ({ color }) => <View style={[styles.iconDot, { backgroundColor: color }]} />,
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: '#161b27',
    borderTopWidth: 1,
    borderTopColor: '#1e2538',
    height: 64,
    paddingBottom: 8,
    paddingTop: 8,
  },
  label: {
    fontSize: 11,
    fontWeight: '600',
  },
  iconDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
});
