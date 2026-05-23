import React from 'react';
import { View, StyleSheet } from 'react-native';

interface SlideDotProps {
  total: number;
  activeIndex: number;
}

export const SlideDot: React.FC<SlideDotProps> = ({ total, activeIndex }) => {
  return (
    <View style={styles.container}>
      {Array(total).fill(0).map((_, index) => (
        <View 
          key={index} 
          style={[
            styles.dot,
            index === activeIndex ? styles.activeDot : styles.inactiveDot
          ]} 
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 8,
    marginVertical: 16,
  },
  dot: {
    height: 8,
    borderRadius: 4,
  },
  activeDot: {
    width: 20,
    backgroundColor: '#7c8cf8',
  },
  inactiveDot: {
    width: 8,
    backgroundColor: '#2d3a5e',
  },
});
export default SlideDot;
