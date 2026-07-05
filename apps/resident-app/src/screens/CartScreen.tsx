import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { ResidentOrder } from '@bulkbasket/shared-types';
import { getCurrentOrder, submitOrder } from '../api';

export default function CartScreen() {
  const [order, setOrder] = useState<ResidentOrder | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setOrder(await getCurrentOrder());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load cart');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      const updated = await submitOrder();
      setOrder(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit order');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <Text>Loading…</Text>
      </View>
    );
  }

  if (error && !order) {
    return (
      <View style={styles.center}>
        <Text style={styles.error}>{error}</Text>
      </View>
    );
  }

  const isDraft = order?.status === 'draft';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Your cart</Text>
      {order?.status === 'submitted' && <Text style={styles.notice}>This order has been submitted and is locked.</Text>}
      <FlatList
        data={order?.lineItems ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Text>{item.itemVariant?.name}</Text>
            <Text>
              {item.quantity} {item.itemVariant?.unit}
            </Text>
          </View>
        )}
        ListEmptyComponent={<Text style={styles.notice}>Your cart is empty — add items from Home.</Text>}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      {isDraft && (
        <TouchableOpacity
          testID="cart-submit"
          style={styles.button}
          onPress={handleSubmit}
          disabled={submitting || (order?.lineItems.length ?? 0) === 0}
        >
          <Text style={styles.buttonText}>{submitting ? 'Submitting…' : 'Submit order'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 20, fontWeight: 'bold', marginBottom: 12 },
  notice: { color: '#666', marginVertical: 12, textAlign: 'center' },
  row: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: '#eee' },
  button: { backgroundColor: '#16a34a', paddingVertical: 14, borderRadius: 8, alignItems: 'center', marginTop: 16 },
  buttonText: { color: '#fff', fontWeight: '600' },
  error: { color: 'crimson', marginTop: 8 },
});
