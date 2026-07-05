import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { requestSocietyOnboarding } from '../api';
import type { AuthStackParamList } from '../navigation';

type Props = NativeStackScreenProps<AuthStackParamList, 'RequestOnboarding'>;

export default function RequestOnboardingScreen({ route, navigation }: Props) {
  const { pincode } = route.params;
  const [form, setForm] = useState({
    societyName: '',
    societyAddress: '',
    requesterName: '',
    requesterMobile: '',
    requesterEmail: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      await requestSocietyOnboarding({ pincode, ...form });
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit request');
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Request submitted</Text>
        <Text style={styles.notice}>
          Our team will review your request and reach out to onboard your society. Once approved,
          come back and sign up.
        </Text>
        <TouchableOpacity style={styles.button} onPress={() => navigation.navigate('Welcome')}>
          <Text style={styles.buttonText}>Back to start</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Request onboarding</Text>
      <TextInput
        style={styles.input}
        placeholder="Society name"
        value={form.societyName}
        onChangeText={(v) => setForm({ ...form, societyName: v })}
      />
      <TextInput
        style={styles.input}
        placeholder="Society address"
        value={form.societyAddress}
        onChangeText={(v) => setForm({ ...form, societyAddress: v })}
      />
      <TextInput
        style={styles.input}
        placeholder="Your name"
        value={form.requesterName}
        onChangeText={(v) => setForm({ ...form, requesterName: v })}
      />
      <TextInput
        style={styles.input}
        placeholder="Your mobile"
        value={form.requesterMobile}
        onChangeText={(v) => setForm({ ...form, requesterMobile: v })}
        keyboardType="phone-pad"
      />
      <TextInput
        style={styles.input}
        placeholder="Your email"
        value={form.requesterEmail}
        onChangeText={(v) => setForm({ ...form, requesterEmail: v })}
        keyboardType="email-address"
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <TouchableOpacity style={styles.button} onPress={handleSubmit} disabled={submitting}>
        <Text style={styles.buttonText}>{submitting ? 'Submitting…' : 'Submit request'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12, justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 12 },
  notice: { color: '#666', marginBottom: 24 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
  button: { backgroundColor: '#2563eb', paddingVertical: 12, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: '600', textAlign: 'center' },
  error: { color: 'crimson' },
});
