import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import type { NativeStackScreenProps } from '@react-navigation/native-stack';
import type { Bid, OpenForBiddingItem } from '@bulkbasket/shared-types';
import type { LiveBidsStackParamList } from '../navigation';
import { listMyClosedBids, listOpenForBidding } from '../api';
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

const CLOSED_STATUS_LABEL: Record<Bid['status'], string> = {
  won: 'Awarded to you',
  lost: 'Not awarded',
  submitted: 'Bidding closed',
  in_progress: 'Bidding closed — not submitted',
};

export default function LiveBidsScreen({ navigation }: Props) {
  const { token } = useAuth();
  const [tab, setTab] = useState<'active' | 'closed'>('active');
  const [cycles, setCycles] = useState<OpenForBiddingItem[]>([]);
  const [closedCycleIds, setClosedCycleIds] = useState<Set<string>>(new Set());
  const [closedBids, setClosedBids] = useState<Bid[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refreshActive = useCallback(async () => {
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

  const refreshClosed = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const items = await listMyClosedBids();
      setClosedBids(items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load closed bids');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (tab === 'active') {
      refreshActive();
    } else {
      refreshClosed();
    }
  }, [tab, refreshActive, refreshClosed]);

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

  return (
    <View style={styles.container}>
      <View style={styles.tabBar}>
        <TouchableOpacity
          testID="tab-active"
          style={[styles.tabButton, tab === 'active' && styles.tabButtonActive]}
          onPress={() => setTab('active')}
        >
          <Text style={[styles.tabText, tab === 'active' && styles.tabTextActive]}>Active</Text>
        </TouchableOpacity>
        <TouchableOpacity
          testID="tab-closed"
          style={[styles.tabButton, tab === 'closed' && styles.tabButtonActive]}
          onPress={() => setTab('closed')}
        >
          <Text style={[styles.tabText, tab === 'closed' && styles.tabTextActive]}>Closed</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={styles.center}>
          <Text>Loading…</Text>
        </View>
      ) : error ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : tab === 'active' ? (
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
      ) : (
        <FlatList
          data={closedBids}
          keyExtractor={(item) => item.id}
          ListEmptyComponent={<Text style={styles.empty}>No closed bids yet.</Text>}
          renderItem={({ item }) => (
            <TouchableOpacity
              testID={`closed-bid-${item.id}`}
              style={styles.row}
              onPress={() =>
                navigation.navigate('BidDetails', {
                  orderCycleId: item.orderCycleId,
                  societyName: item.orderCycle.society?.name ?? '',
                  cycleMonth: item.orderCycle.cycleMonth,
                  closedBid: item,
                })
              }
            >
              <Text style={styles.societyName}>{item.orderCycle.society?.name}</Text>
              <Text style={styles.meta}>{item.orderCycle.cycleMonth}</Text>
              <View style={styles.metaRow}>
                <Text style={styles.badge}>{CLOSED_STATUS_LABEL[item.status]}</Text>
                <Text style={styles.meta}>Total: {item.totalAmount}</Text>
              </View>
            </TouchableOpacity>
          )}
        />
      )}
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
  tabBar: { flexDirection: 'row', marginBottom: 12, backgroundColor: '#f1f5f9', borderRadius: 8, padding: 4 },
  tabButton: { flex: 1, paddingVertical: 8, alignItems: 'center', borderRadius: 6 },
  tabButtonActive: { backgroundColor: '#fff' },
  tabText: { color: '#666', fontWeight: '600' },
  tabTextActive: { color: '#111' },
});
