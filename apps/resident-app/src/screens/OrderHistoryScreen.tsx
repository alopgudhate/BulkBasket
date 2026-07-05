import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, View } from 'react-native';
import type { ResidentOrder } from '@bulkbasket/shared-types';
import { listMyOrders } from '../api';

export default function OrderHistoryScreen() {
  const [orders, setOrders] = useState<ResidentOrder[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      setOrders(await listMyOrders());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load orders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  if (loading) {
    return (
      <View style={styles.center}>
        <Text>Loading…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Order history</Text>
      {error && <Text style={styles.error}>{error}</Text>}
      <FlatList
        data={orders}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text style={styles.month}>{item.orderCycle?.cycleMonth}</Text>
            <Text style={styles.status}>{item.status}</Text>
            <Text style={styles.items}>{item.lineItems.length} item(s)</Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.notice}>No orders yet.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 12 },
  notice: { color: '#666', textAlign: 'center', marginTop: 24 },
  row: { paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: '#eee' },
  month: { fontWeight: '600', fontSize: 16 },
  status: { color: '#2563eb' },
  items: { color: '#666' },
  error: { color: 'crimson' },
});
