import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../navigation';
import { verifyOtp } from '../api';
import { useAuth } from '../AuthContext';

type Props = NativeStackScreenProps<AuthStackParamList, 'VerifyOtp'>;

export default function VerifyOtpScreen({ route }: Props) {
  const { mobile, otpForDev } = route.params;
  const { signIn } = useAuth();
  const [otp, setOtp] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleVerify() {
    setSubmitting(true);
    setError(null);
    try {
      const res = await verifyOtp({ mobile, otp });
      await signIn(res.accessToken);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid OTP');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Enter OTP</Text>
      <Text style={styles.subtitle}>Sent to {mobile}</Text>
      {/* Dev-only shortcut: no real SMS provider is configured in this environment. */}
      <Text testID="otp-dev-hint" style={styles.devHint}>
        Dev OTP: {otpForDev}
      </Text>
      <TextInput
        style={styles.input}
        placeholder="6-digit OTP"
        value={otp}
        onChangeText={setOtp}
        keyboardType="number-pad"
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <TouchableOpacity
        testID="verify-otp-submit"
        style={styles.button}
        onPress={handleVerify}
        disabled={submitting}
      >
        <Text style={styles.buttonText}>{submitting ? 'Verifying…' : 'Verify'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12, justifyContent: 'center' },
  title: { fontSize: 24, fontWeight: 'bold' },
  subtitle: { fontSize: 14, color: '#666' },
  devHint: { fontSize: 13, color: '#b45309', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
  button: { backgroundColor: '#2563eb', paddingVertical: 12, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: '600' },
  error: { color: 'crimson' },
});
