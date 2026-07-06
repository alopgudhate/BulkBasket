import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { PackingOrderItem } from '@bulkbasket/shared-types';
import type { PackingStackParamList } from '../navigation';
import { getPackingList, setOrderPacked } from '../api';

type Props = NativeStackScreenProps<PackingStackParamList, 'PackingDetail'>;

export default function PackingDetailScreen({ route }: Props) {
  const { orderCycleId, societyName, cycleMonth } = route.params;
  const [orders, setOrders] = useState<PackingOrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingId, setTogglingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await getPackingList(orderCycleId);
      setOrders(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load packing list');
    } finally {
      setLoading(false);
    }
  }, [orderCycleId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function toggle(order: PackingOrderItem) {
    setTogglingId(order.residentOrderId);
    setError(null);
    try {
      const updated = await setOrderPacked(orderCycleId, order.residentOrderId, !order.packed);
      setOrders(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update packing status');
    } finally {
      setTogglingId(null);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <Text>Loading…</Text>
      </View>
    );
  }

  const allPacked = orders.length > 0 && orders.every((order) => order.packed);

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{societyName}</Text>
      <Text style={styles.subtitle}>{cycleMonth}</Text>
      {allPacked && <Text style={styles.notice}>All orders packed — ready for handoff.</Text>}
      {error && <Text style={styles.error}>{error}</Text>}
      <FlatList
        data={orders}
        keyExtractor={(item) => item.residentOrderId}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.orderInfo}>
              <Text style={styles.orderName}>Order {item.sequenceNumber}</Text>
              {item.items.map((line) => (
                <Text key={line.itemVariantId} style={styles.itemLine}>
                  {line.quantity} {line.unit} — {line.name}
                </Text>
              ))}
            </View>
            <TouchableOpacity
              testID={`toggle-packed-${item.residentOrderId}`}
              style={[styles.toggleButton, item.packed && styles.toggleButtonPacked]}
              onPress={() => toggle(item)}
              disabled={togglingId === item.residentOrderId}
            >
              <Text style={item.packed ? styles.toggleTextPacked : styles.toggleText}>
                {item.packed ? 'Packed ✓' : 'Mark packed'}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 20, fontWeight: 'bold' },
  subtitle: { color: '#666', marginBottom: 8 },
  notice: { color: '#16a34a', marginBottom: 8, fontWeight: '600' },
  error: { color: 'crimson', marginBottom: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  orderInfo: { flex: 1 },
  orderName: { fontSize: 15, fontWeight: '600', marginBottom: 4 },
  itemLine: { color: '#666', fontSize: 13 },
  toggleButton: { backgroundColor: '#e5e7eb', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  toggleButtonPacked: { backgroundColor: '#16a34a' },
  toggleText: { color: '#111', fontWeight: '600' },
  toggleTextPacked: { color: '#fff', fontWeight: '600' },
});
