import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { PackingCycleSummary } from '@bulkbasket/shared-types';
import type { PackingStackParamList } from '../navigation';
import { listMyPackingCycles } from '../api';

type Props = NativeStackScreenProps<PackingStackParamList, 'PackingList'>;

export default function PackingListScreen({ navigation }: Props) {
  const [cycles, setCycles] = useState<PackingCycleSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listMyPackingCycles();
      setCycles(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load packing cycles');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = navigation.addListener('focus', refresh);
    return unsubscribe;
  }, [navigation, refresh]);

  if (loading) {
    return (
      <View style={styles.center}>
        <Text>Loading…</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={cycles}
        keyExtractor={(item) => item.orderCycleId}
        ListEmptyComponent={<Text style={styles.empty}>No awarded cycles to pack right now.</Text>}
        renderItem={({ item }) => (
          <TouchableOpacity
            testID={`packing-cycle-${item.orderCycleId}`}
            style={styles.row}
            onPress={() =>
              navigation.navigate('PackingDetail', {
                orderCycleId: item.orderCycleId,
                societyName: item.societyName,
                cycleMonth: item.cycleMonth,
              })
            }
          >
            <Text style={styles.societyName}>{item.societyName}</Text>
            <Text style={styles.meta}>{item.cycleMonth}</Text>
            <View style={styles.metaRow}>
              <Text style={styles.badge}>
                {item.packedOrders} of {item.totalOrders} packed
              </Text>
              {item.readyForHandoffAt && <Text style={styles.ready}>Ready for handoff</Text>}
            </View>
          </TouchableOpacity>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  error: { color: 'crimson' },
  empty: { color: '#666', textAlign: 'center', marginTop: 24 },
  row: { paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: '#eee' },
  societyName: { fontSize: 17, fontWeight: '600' },
  meta: { color: '#666', marginTop: 2 },
  metaRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  badge: { color: '#2563eb', fontWeight: '600' },
  ready: { color: '#16a34a', fontWeight: '600' },
});
