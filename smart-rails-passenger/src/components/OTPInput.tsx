import React, { useRef, useState } from 'react';
import { View, TextInput, StyleSheet } from 'react-native';

interface OTPInputProps {
  codeLength?: number;
  onCodeChange: (code: string) => void;
}

export const OTPInput: React.FC<OTPInputProps> = ({ codeLength = 6, onCodeChange }) => {
  const [digits, setDigits] = useState<string[]>(Array(codeLength).fill(''));
  const inputsRef = useRef<Array<TextInput | null>>([]);

  const handleChangeText = (text: string, index: number) => {
    const newDigits = [...digits];
    // Keep only the last character entered
    newDigits[index] = text.slice(-1);
    setDigits(newDigits);
    onCodeChange(newDigits.join(''));

    // Auto-focus next box if typing
    if (text && index < codeLength - 1) {
      inputsRef.current[index + 1]?.focus();
    }
  };

  const handleKeyPress = (e: any, index: number) => {
    // Backspace handling to go backward
    if (e.nativeEvent.key === 'Backspace' && !digits[index] && index > 0) {
      inputsRef.current[index - 1]?.focus();
    }
  };

  return (
    <View style={styles.container}>
      {Array(codeLength).fill(0).map((_, index) => (
        <TextInput
          key={index}
          ref={(ref) => {
            inputsRef.current[index] = ref;
          }}
          style={styles.box}
          keyboardType="number-pad"
          maxLength={1}
          value={digits[index]}
          onChangeText={(text) => handleChangeText(text, index)}
          onKeyPress={(e) => handleKeyPress(e, index)}
          placeholder="-"
          placeholderTextColor="#374151"
          selectTextOnFocus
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
    marginVertical: 18,
  },
  box: {
    width: 44,
    height: 52,
    backgroundColor: '#0d1117',
    borderWidth: 1,
    borderColor: '#2d3a5e',
    borderRadius: 10,
    color: '#e8eaf0',
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
});
export default OTPInput;
