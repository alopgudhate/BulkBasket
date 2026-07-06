import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../navigation';
import { requestOtp } from '../api';

type Props = NativeStackScreenProps<AuthStackParamList, 'RequestOtp'>;

export default function RequestOtpScreen({ navigation }: Props) {
  const [mobile, setMobile] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleRequestOtp() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await requestOtp({ mobile });
      navigation.navigate('VerifyOtp', { mobile, otpForDev: res.otpForDev });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request OTP');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Vendor login</Text>
      <Text style={styles.subtitle}>Enter your registered mobile number</Text>
      <TextInput
        style={styles.input}
        placeholder="Mobile number"
        value={mobile}
        onChangeText={setMobile}
        keyboardType="phone-pad"
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <TouchableOpacity
        testID="request-otp-submit"
        style={styles.button}
        onPress={handleRequestOtp}
        disabled={submitting}
      >
        <Text style={styles.buttonText}>{submitting ? 'Sending…' : 'Send OTP'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: 'bold' },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
  button: { backgroundColor: '#2563eb', paddingVertical: 12, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: '600' },
  error: { color: 'crimson' },
});
