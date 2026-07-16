import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { PackingOrderItem } from '@bulkbasket/shared-types';
import type { PackingStackParamList } from '../navigation';
import { getPackingList, setItemPacked } from '../api';

type Props = NativeStackScreenProps<PackingStackParamList, 'PackingDetail'>;

export default function PackingDetailScreen({ route }: Props) {
  const { orderCycleId, societyName, cycleMonth } = route.params;
  const [orders, setOrders] = useState<PackingOrderItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [togglingLineItemId, setTogglingLineItemId] = useState<string | null>(null);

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

  async function toggle(order: PackingOrderItem, lineItemId: string, packed: boolean) {
    setTogglingLineItemId(lineItemId);
    setError(null);
    try {
      const updated = await setItemPacked(orderCycleId, order.residentOrderId, lineItemId, !packed);
      setOrders(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update packing status');
    } finally {
      setTogglingLineItemId(null);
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
        renderItem={({ item }) => {
          const packedCount = item.items.filter((line) => line.packed).length;
          return (
            <View style={styles.orderBlock}>
              <View style={styles.orderHeader}>
                <Text style={styles.orderName}>Order {item.sequenceNumber}</Text>
                <Text style={[styles.orderBadge, item.packed && styles.orderBadgePacked]}>
                  {packedCount}/{item.items.length} packed
                </Text>
              </View>
              {item.items.map((line) => (
                <View key={line.lineItemId} style={styles.row}>
                  <Text style={styles.itemLine}>
                    {line.quantity} {line.unit} — {line.name}
                  </Text>
                  <TouchableOpacity
                    testID={`toggle-packed-${line.lineItemId}`}
                    style={[styles.toggleButton, line.packed && styles.toggleButtonPacked]}
                    onPress={() => toggle(item, line.lineItemId, line.packed)}
                    disabled={togglingLineItemId === line.lineItemId}
                  >
                    <Text style={line.packed ? styles.toggleTextPacked : styles.toggleText}>
                      {line.packed ? 'Packed ✓' : 'Mark packed'}
                    </Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>
          );
        }}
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
  orderBlock: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#ddd' },
  orderHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  orderName: { fontSize: 15, fontWeight: '600' },
  orderBadge: { color: '#2563eb', fontWeight: '600', fontSize: 13 },
  orderBadgePacked: { color: '#16a34a' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  itemLine: { color: '#666', fontSize: 13, flex: 1, marginRight: 8 },
  toggleButton: { backgroundColor: '#e5e7eb', paddingVertical: 8, paddingHorizontal: 12, borderRadius: 8 },
  toggleButtonPacked: { backgroundColor: '#16a34a' },
  toggleText: { color: '#111', fontWeight: '600' },
  toggleTextPacked: { color: '#fff', fontWeight: '600' },
});
