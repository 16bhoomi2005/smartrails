import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

interface CrowdBadgeProps {
  status: 'NORMAL' | 'MODERATE' | 'CRITICAL';
}

export const CrowdBadge: React.FC<CrowdBadgeProps> = ({ status }) => {
  const getStyle = () => {
    switch (status) {
      case 'CRITICAL':
        return {
          bg: 'rgba(239, 68, 68, 0.15)',
          text: '#ef4444',
          label: 'CRITICAL'
        };
      case 'MODERATE':
        return {
          bg: 'rgba(245, 158, 11, 0.15)',
          text: '#f59e0b',
          label: 'HEAVY'
        };
      default:
        return {
          bg: 'rgba(16, 185, 129, 0.15)',
          text: '#10b981',
          label: 'NORMAL'
        };
    }
  };

  const badge = getStyle();

  return (
    <View style={[styles.badge, { backgroundColor: badge.bg }]}>
      <Text style={[styles.text, { color: badge.text }]}>{badge.label}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: 12,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'transparent',
  },
  text: {
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
export default CrowdBadge;
