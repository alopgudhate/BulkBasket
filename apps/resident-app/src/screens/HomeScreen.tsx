import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import type { ItemCategory, ItemVariant, ResidentOrder, Society } from '@bulkbasket/shared-types';
import { findServiceableSocieties, getCurrentOrder, listItemCategories, selectFlat, upsertOrderItem } from '../api';

function daysRemaining(cutoffAt: string): number {
  const diffMs = new Date(cutoffAt).getTime() - Date.now();
  return Math.max(0, Math.ceil(diffMs / (1000 * 60 * 60 * 24)));
}

// Must match the message ResidentOrderService throws for an UNMAPPED
// resident (resident-order.service.ts) — lets us show a proper form
// instead of just static gated text.
const UNMAPPED_MESSAGE = 'Your flat mapping was removed — please select your flat again';

function SelectFlatForm({ onDone }: { onDone: () => void }) {
  const [pincode, setPincode] = useState('');
  const [societies, setSocieties] = useState<Society[]>([]);
  const [societyId, setSocietyId] = useState<string | null>(null);
  const [flatNumber, setFlatNumber] = useState('');
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSearch() {
    setSearching(true);
    setError(null);
    try {
      setSocieties(await findServiceableSocieties(pincode));
      setSocietyId(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to search societies');
    } finally {
      setSearching(false);
    }
  }

  async function handleSubmit() {
    if (!societyId) return;
    setSubmitting(true);
    setError(null);
    try {
      await selectFlat({ societyId, flatNumber });
      onDone();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to select flat');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={styles.selectFlatContainer}>
      <Text style={styles.gatedText}>{UNMAPPED_MESSAGE}</Text>
      <TextInput
        testID="select-flat-pincode"
        style={styles.search}
        placeholder="Pincode"
        keyboardType="number-pad"
        value={pincode}
        onChangeText={setPincode}
      />
      <TouchableOpacity testID="select-flat-search" style={styles.secondaryButton} onPress={handleSearch} disabled={searching || !pincode}>
        <Text style={styles.secondaryButtonText}>{searching ? 'Searching…' : 'Find societies'}</Text>
      </TouchableOpacity>
      {societies.map((society) => (
        <TouchableOpacity
          key={society.id}
          testID={`select-flat-society-${society.id}`}
          style={[styles.societyRow, societyId === society.id && styles.chipSelected]}
          onPress={() => setSocietyId(society.id)}
        >
          <Text style={societyId === society.id ? styles.chipTextSelected : undefined}>{society.name}</Text>
        </TouchableOpacity>
      ))}
      {societyId && (
        <>
          <TextInput
            testID="select-flat-number"
            style={styles.search}
            placeholder="Flat number (e.g. A-101)"
            value={flatNumber}
            onChangeText={setFlatNumber}
          />
          <TouchableOpacity
            testID="select-flat-submit"
            style={styles.button}
            onPress={handleSubmit}
            disabled={submitting || !flatNumber}
          >
            <Text style={styles.buttonText}>{submitting ? 'Submitting…' : 'Submit'}</Text>
          </TouchableOpacity>
        </>
      )}
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

export default function HomeScreen() {
  const [categories, setCategories] = useState<ItemCategory[]>([]);
  const [order, setOrder] = useState<ResidentOrder | null>(null);
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [gatedMessage, setGatedMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);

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

  const filteredCategories = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return categories
      .filter((category) => !selectedCategoryId || category.id === selectedCategoryId)
      .map((category) => ({
        ...category,
        variants: category.variants.filter((variant) =>
          variant.name.toLowerCase().includes(query),
        ),
      }))
      .filter((category) => category.variants.length > 0);
  }, [categories, searchQuery, selectedCategoryId]);

  if (loading) {
    return (
      <View style={styles.center}>
        <Text>Loading…</Text>
      </View>
    );
  }

  if (gatedMessage === UNMAPPED_MESSAGE) {
    return (
      <View style={styles.center}>
        <SelectFlatForm onDone={refresh} />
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
      <TextInput
        testID="catalog-search"
        style={styles.search}
        placeholder="Search items…"
        value={searchQuery}
        onChangeText={setSearchQuery}
      />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chipRow}>
        <TouchableOpacity
          testID="category-chip-all"
          style={[styles.chip, selectedCategoryId === null && styles.chipSelected]}
          onPress={() => setSelectedCategoryId(null)}
        >
          <Text style={[styles.chipText, selectedCategoryId === null && styles.chipTextSelected]}>All</Text>
        </TouchableOpacity>
        {categories.map((category) => (
          <TouchableOpacity
            key={category.id}
            testID={`category-chip-${category.id}`}
            style={[styles.chip, selectedCategoryId === category.id && styles.chipSelected]}
            onPress={() => setSelectedCategoryId(category.id)}
          >
            <Text style={[styles.chipText, selectedCategoryId === category.id && styles.chipTextSelected]}>
              {category.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
      <FlatList
        data={filteredCategories}
        keyExtractor={(item) => item.id}
        ListEmptyComponent={<Text style={styles.gatedText}>No items match your search.</Text>}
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
  search: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, marginBottom: 10 },
  chipRow: { marginBottom: 12, flexGrow: 0 },
  chip: { paddingVertical: 6, paddingHorizontal: 14, borderRadius: 16, backgroundColor: '#e5e7eb', marginRight: 8 },
  chipSelected: { backgroundColor: '#2563eb' },
  chipText: { color: '#333', fontSize: 13, fontWeight: '600' },
  chipTextSelected: { color: '#fff' },
  categoryBlock: { marginBottom: 16 },
  categoryName: { fontSize: 18, fontWeight: 'bold', marginBottom: 8 },
  variantRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  variantName: { fontSize: 15 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  stepButton: { width: 28, height: 28, borderRadius: 14, backgroundColor: '#e5e7eb', alignItems: 'center', justifyContent: 'center' },
  stepButtonText: { fontSize: 16, fontWeight: 'bold' },
  qty: { minWidth: 24, textAlign: 'center' },
  selectFlatContainer: { width: '100%', paddingHorizontal: 8 },
  secondaryButton: { backgroundColor: '#e5e7eb', paddingVertical: 10, borderRadius: 8, alignItems: 'center', marginBottom: 12 },
  secondaryButtonText: { color: '#111', fontWeight: '600' },
  societyRow: { paddingVertical: 10, paddingHorizontal: 12, borderRadius: 8, backgroundColor: '#f3f4f6', marginBottom: 8 },
  button: { backgroundColor: '#16a34a', paddingVertical: 14, borderRadius: 8, alignItems: 'center', marginTop: 4 },
  buttonText: { color: '#fff', fontWeight: '600' },
  error: { color: 'crimson', marginTop: 8, textAlign: 'center' },
});
