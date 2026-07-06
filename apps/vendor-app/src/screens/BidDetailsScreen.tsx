import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Bid } from '@bulkbasket/shared-types';
import type { LiveBidsStackParamList } from '../navigation';
import { getCurrentBid, submitBid, upsertBidItemPrice } from '../api';
import { useAuth } from '../AuthContext';
import { connectSocket } from '../socket';

type Props = NativeStackScreenProps<LiveBidsStackParamList, 'BidDetails'>;

function timeLeft(deadline: string | null | undefined): string {
  if (!deadline) return 'unknown';
  const diffMs = new Date(deadline).getTime() - Date.now();
  if (diffMs <= 0) return 'closed';
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  if (days > 0) return `${days}d ${hours}h left`;
  return `${hours}h left`;
}

export default function BidDetailsScreen({ route }: Props) {
  const { orderCycleId, societyName, cycleMonth, closedBid } = route.params;
  const { token } = useAuth();
  const [bid, setBid] = useState<Bid | null>(closedBid ?? null);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(!closedBid);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [closedEvent, setClosedEvent] = useState(false);
  const requestChains = useRef<Record<string, Promise<unknown>>>({});

  // Opened from the Closed tab with a bid we already have in full — the
  // "current bid" endpoint below is only for cycles still open for bidding
  // and would reject this one, so skip fetching entirely.
  const refresh = useCallback(async () => {
    if (closedBid) {
      const seeded: Record<string, string> = {};
      for (const li of closedBid.lineItems) {
        seeded[li.itemVariantId] = li.unitPrice > 0 ? String(li.unitPrice) : '';
      }
      setPrices(seeded);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const current = await getCurrentBid(orderCycleId);
      setBid(current);
      const seeded: Record<string, string> = {};
      for (const li of current.lineItems) {
        seeded[li.itemVariantId] = li.unitPrice > 0 ? String(li.unitPrice) : '';
      }
      setPrices(seeded);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bid');
    } finally {
      setLoading(false);
    }
  }, [orderCycleId, closedBid]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!token || closedBid) return;
    const socket = connectSocket(token);
    socket.emit('join-order-cycle', { orderCycleId });

    function handleBiddingClosed(payload: { orderCycleId: string }) {
      if (payload.orderCycleId === orderCycleId) {
        setClosedEvent(true);
      }
    }
    socket.on('bidding-closed', handleBiddingClosed);
    return () => {
      socket.off('bidding-closed', handleBiddingClosed);
    };
  }, [token, orderCycleId, closedBid]);

  function changePrice(itemVariantId: string, text: string) {
    setPrices((prev) => ({ ...prev, [itemVariantId]: text }));
    const unitPrice = Number(text);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      return;
    }
    const priorRequest = requestChains.current[itemVariantId] ?? Promise.resolve();
    requestChains.current[itemVariantId] = priorRequest
      .then(() => upsertBidItemPrice(orderCycleId, itemVariantId, unitPrice))
      .then((updated) => setBid(updated))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to update price'));
  }

  async function handleSubmit() {
    setSubmitting(true);
    setError(null);
    try {
      const updated = await submitBid(orderCycleId);
      setBid(updated);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit bid');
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

  const isSubmitted = bid?.status === 'submitted';
  const allPriced = (bid?.lineItems ?? []).every((li) => Number(prices[li.itemVariantId]) > 0);
  const deadlinePassed =
    !!bid?.orderCycle?.biddingDeadlineAt &&
    new Date(bid.orderCycle.biddingDeadlineAt).getTime() <= Date.now();
  const closed =
    !!closedBid || closedEvent || bid?.orderCycle?.status !== 'bidding' || deadlinePassed;
  const canEdit = !closed;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>{societyName}</Text>
      <Text style={styles.subtitle}>{cycleMonth}</Text>
      {!closed && bid?.orderCycle?.biddingDeadlineAt && (
        <Text style={styles.countdown}>{timeLeft(bid.orderCycle.biddingDeadlineAt)} to submit</Text>
      )}
      {closed && <Text style={styles.notice}>Bidding has closed for this cycle.</Text>}
      {isSubmitted && !closed && (
        <Text style={styles.notice}>Submitted — you can still edit and resubmit until the deadline.</Text>
      )}
      <FlatList
        data={bid?.lineItems ?? []}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <View style={styles.itemInfo}>
              <Text style={styles.itemName}>{item.itemVariant.name}</Text>
              <Text style={styles.itemMeta}>
                {item.quantity} {item.itemVariant.unit}
              </Text>
            </View>
            <TextInput
              testID={`price-${item.itemVariantId}`}
              style={styles.priceInput}
              placeholder="Price"
              keyboardType="decimal-pad"
              editable={canEdit}
              value={prices[item.itemVariantId] ?? ''}
              onChangeText={(text) => changePrice(item.itemVariantId, text)}
            />
          </View>
        )}
      />
      {error && <Text style={styles.error}>{error}</Text>}
      <Text style={styles.total}>Total: {bid?.totalAmount ?? 0}</Text>
      {canEdit && (
        <TouchableOpacity
          testID="bid-submit"
          style={styles.button}
          onPress={handleSubmit}
          disabled={submitting || !allPriced}
        >
          <Text style={styles.buttonText}>{submitting ? 'Submitting…' : 'Submit bid'}</Text>
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 16 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  title: { fontSize: 20, fontWeight: 'bold' },
  subtitle: { color: '#666', marginBottom: 8 },
  countdown: { color: '#2563eb', fontWeight: '600', marginBottom: 8 },
  notice: { color: '#b45309', marginVertical: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 15, fontWeight: '600' },
  itemMeta: { color: '#666', fontSize: 13 },
  priceInput: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 8, width: 90, textAlign: 'right' },
  total: { fontSize: 16, fontWeight: '700', marginTop: 12 },
  button: { backgroundColor: '#16a34a', paddingVertical: 14, borderRadius: 8, alignItems: 'center', marginTop: 12 },
  buttonText: { color: '#fff', fontWeight: '600' },
  error: { color: 'crimson', marginTop: 8 },
});
