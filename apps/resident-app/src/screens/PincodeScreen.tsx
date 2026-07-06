import { useState } from 'react';
import { StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import { findServiceableSocieties } from '../api';
import type { AuthStackParamList } from '../navigation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Pincode'>;

export default function PincodeScreen({ navigation }: Props) {
  const [pincode, setPincode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checking, setChecking] = useState(false);

  async function handleCheck() {
    setChecking(true);
    setError(null);
    try {
      const societies = await findServiceableSocieties(pincode);
      navigation.navigate('SocietyPicker', { pincode, societies });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to check pincode');
    } finally {
      setChecking(false);
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>What&apos;s your pincode?</Text>
      <TextInput
        style={styles.input}
        placeholder="e.g. 411001"
        value={pincode}
        onChangeText={setPincode}
        keyboardType="number-pad"
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <TouchableOpacity
        testID="pincode-continue"
        style={styles.button}
        onPress={handleCheck}
        disabled={checking || !pincode}
      >
        <Text style={styles.buttonText}>{checking ? 'Checking…' : 'Continue'}</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12, justifyContent: 'center' },
  title: { fontSize: 22, fontWeight: 'bold', marginBottom: 12 },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 12 },
  button: { backgroundColor: '#2563eb', paddingVertical: 12, borderRadius: 8, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontWeight: '600' },
  error: { color: 'crimson' },
});
