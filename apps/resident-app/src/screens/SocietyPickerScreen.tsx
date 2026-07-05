import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { AuthStackParamList } from '../navigation';

type Props = NativeStackScreenProps<AuthStackParamList, 'SocietyPicker'>;

export default function SocietyPickerScreen({ route, navigation }: Props) {
  const { pincode, societies } = route.params;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Societies near {pincode}</Text>
      {societies.length === 0 ? (
        <Text style={styles.notice}>
          This pincode isn&apos;t serviceable yet, and we couldn&apos;t find your society.
        </Text>
      ) : (
        <FlatList
          data={societies}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              testID={`society-${item.id}`}
              style={styles.societyRow}
              onPress={() => navigation.navigate('Signup', { societyId: item.id, societyName: item.name })}
            >
              <Text style={styles.societyName}>{item.name}</Text>
              <Text style={styles.societyAddress}>{item.address}</Text>
            </TouchableOpacity>
          )}
        />
      )}
      <TouchableOpacity
        style={styles.button}
        onPress={() => navigation.navigate('RequestOnboarding', { pincode })}
      >
        <Text style={styles.buttonText}>Can&apos;t find your society? Request onboarding</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 24, gap: 12 },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 12 },
  notice: { color: '#666', marginBottom: 24 },
  societyRow: { padding: 16, borderWidth: 1, borderColor: '#ddd', borderRadius: 8, marginBottom: 8 },
  societyName: { fontWeight: '600', fontSize: 16 },
  societyAddress: { color: '#666' },
  button: { backgroundColor: '#6b7280', paddingVertical: 12, borderRadius: 8, alignItems: 'center', marginTop: 16 },
  buttonText: { color: '#fff', fontWeight: '600', textAlign: 'center' },
});
