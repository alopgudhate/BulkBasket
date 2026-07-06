import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../navigation';

type Props = NativeStackScreenProps<AuthStackParamList, 'Welcome'>;

export default function WelcomeScreen({ navigation }: Props) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>BulkBasket</Text>
      <Text style={styles.subtitle}>Bulk-buy groceries with your building</Text>
      <TouchableOpacity testID="welcome-login" style={styles.button} onPress={() => navigation.navigate('Login')}>
        <Text style={styles.buttonText}>Log in</Text>
      </TouchableOpacity>
      <TouchableOpacity
        testID="welcome-signup"
        style={[styles.button, styles.secondaryButton]}
        onPress={() => navigation.navigate('Pincode')}
      >
        <Text style={styles.buttonText}>Sign up</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24, gap: 12 },
  title: { fontSize: 32, fontWeight: 'bold' },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 24 },
  button: { backgroundColor: '#2563eb', paddingVertical: 12, paddingHorizontal: 32, borderRadius: 8, width: 200, alignItems: 'center' },
  secondaryButton: { backgroundColor: '#6b7280' },
  buttonText: { color: '#fff', fontWeight: '600' },
});
