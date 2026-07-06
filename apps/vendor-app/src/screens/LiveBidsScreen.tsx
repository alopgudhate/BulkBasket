import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { OpenForBiddingItem } from '@bulkbasket/shared-types';
import type { LiveBidsStackParamList } from '../navigation';
import { listOpenForBidding } from '../api';
import { useAuth } from '../AuthContext';
import { connectSocket } from '../socket';

type Props = NativeStackScreenProps<LiveBidsStackParamList, 'LiveBids'>;

function daysLeft(deadline: string | null): string {
  if (!deadline) return 'unknown';
  const diffMs = new Date(deadline).getTime() - Date.now();
  if (diffMs <= 0) return 'closed';
  return `${Math.max(1, Math.ceil(diffMs / (1000 * 60 * 60 * 24)))}d left`;
}

const STATUS_LABEL: Record<OpenForBiddingItem['myBidStatus'], string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  submitted: 'Submitted',
};

export default function LiveBidsScreen({ navigation }: Props) {
  const { token } = useAuth();
  const [cycles, setCycles] = useState<OpenForBiddingItem[]>([]);
  const [closedCycleIds, setClosedCycleIds] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listOpenForBidding();
      setCycles(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bids');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    if (!token) return;
    const socket = connectSocket(token);

    function handleBiddingClosed(payload: { orderCycleId: string }) {
      setClosedCycleIds((prev) => new Set(prev).add(payload.orderCycleId));
    }
    socket.on('bidding-closed', handleBiddingClosed);

    return () => {
      socket.off('bidding-closed', handleBiddingClosed);
    };
  }, [token]);

  useEffect(() => {
    if (!token) return;
    const socket = connectSocket(token);
    for (const cycle of cycles) {
      socket.emit('join-order-cycle', { orderCycleId: cycle.orderCycleId });
    }
  }, [token, cycles]);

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
        ListEmptyComponent={<Text style={styles.empty}>No cycles open for bidding right now.</Text>}
        renderItem={({ item }) => {
          const isClosed = closedCycleIds.has(item.orderCycleId);
          return (
            <TouchableOpacity
              testID={`cycle-${item.orderCycleId}`}
              style={styles.row}
              onPress={() =>
                navigation.navigate('BidDetails', {
                  orderCycleId: item.orderCycleId,
                  societyName: item.societyName,
                  cycleMonth: item.cycleMonth,
                })
              }
            >
              <Text style={styles.societyName}>{item.societyName}</Text>
              <Text style={styles.meta}>{item.cycleMonth}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.badge}>{STATUS_LABEL[item.myBidStatus]}</Text>
                <Text style={styles.meta}>
                  {isClosed ? 'closed' : daysLeft(item.biddingDeadlineAt)}
                </Text>
              </View>
            </TouchableOpacity>
          );
        }}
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
});
