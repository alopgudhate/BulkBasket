import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { ItemCategory, ItemVariant, ResidentOrder } from '@bulkbasket/shared-types';
import { getCurrentOrder, listItemCategories, upsertOrderItem } from '../api';

function daysRemaining(cutoffAt: string): number {
  const diffMs = new Date(cutoffAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

export default function HomeScreen() {
  const [categories, setCategories] = useState<ItemCategory[]>([]);
  const [order, setOrder] = useState<ResidentOrder | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [gatedMessage, setGatedMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // One promise chain per variant so rapid taps hit the server in order,
  // instead of two concurrent requests racing and overwriting each other.
  const requestChains = useRef<Record<string, Promise<unknown>>>({});

  const refresh = useCallback(async () => {
    setLoading(true);
    setGatedMessage(null);
    try {
      const [cats, currentOrder] = await Promise.all([listItemCategories(), getCurrentOrder()]);
      setCategories(cats);
      setOrder(currentOrder);
      const seeded: Record<string, number> = {};
      for (const li of currentOrder.lineItems) {
        // API may return decimal columns as numeric strings — cast explicitly
        // (same convention already used for bid price fields).
        seeded[li.itemVariantId] = Number(li.quantity);
      }
      setQuantities(seeded);
    } catch (err) {
      setGatedMessage(err instanceof Error ? err.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  function changeQuantity(variant: ItemVariant, direction: 1 | -1) {
    const itemVariantId = variant.id;
    const step = Number(variant.step);
    setQuantities((prev) => {
      const rawNext = (prev[itemVariantId] ?? 0) + direction * step;
      // Round to guard against float drift from repeated fractional steps
      // (e.g. 0.1 + 0.1 + 0.1 !== 0.3 in floating point).
      const next = Math.max(0, Math.round(rawNext * 1000) / 1000);
      const priorRequest = requestChains.current[itemVariantId] ?? Promise.resolve();
      requestChains.current[itemVariantId] = priorRequest
        .then(() => upsertOrderItem(itemVariantId, next))
        .then((updated) => setOrder(updated))
        .catch((err) => setGatedMessage(err instanceof Error ? err.message : 'Failed to update cart'));
      return { ...prev, [itemVariantId]: next };
    });
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <Text>Loading…</Text>
      </View>
    );
  }

  if (gatedMessage) {
    return (
      <View style={styles.center}>
        <Text style={styles.gatedText}>{gatedMessage}</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {order?.orderCycle && (
        <Text style={styles.cutoff}>
          {daysRemaining(order.orderCycle.cutoffAt)} days left to close this month&apos;s order
        </Text>
      )}
      <FlatList
        data={categories}
        keyExtractor={(item) => item.id}
        renderItem={({ item: category }) => (
          <View style={styles.categoryBlock}>
            <Text style={styles.categoryName}>{category.name}</Text>
            {category.variants.map((variant) => (
              <View key={variant.id} style={styles.variantRow}>
                <Text style={styles.variantName}>
                  {variant.name} ({variant.unit})
                </Text>
                <View style={styles.stepper}>
                  <TouchableOpacity
                    testID={`decrement-${variant.id}`}
                    onPress={() => changeQuantity(variant, -1)}
                    style={styles.stepButton}
                  >
                    <Text style={styles.stepButtonText}>-</Text>
                  </TouchableOpacity>
                  <Text testID={`qty-${variant.id}`} style={styles.qty}>
                    {quantities[variant.id] ?? 0}
                  </Text>
                  <TouchableOpacity
                    testID={`increment-${variant.id}`}
                    onPress={() => changeQuantity(variant, 1)}
                    style={styles.stepButton}
                  >
                    <Text style={styles.stepButtonText}>+</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  gatedText: { textAlign: 'center', color: '#666' },
  cutoff: { fontWeight: '600', marginBottom: 12, color: '#2563eb' },
  categoryBlock: { marginBottom: 16 },
  categoryName: { fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
  variantRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  variantName: { fontSize: 15 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepButton: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#e5e7eb', alignItems: 'center', justifyContent: 'center' },
  stepButtonText: { fontSize: 16, fontWeight: 'bold' },
  qty: { minWidth: 24, textAlign: 'center' },
});
