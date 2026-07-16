'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { io } from 'socket.io-client';
import type { ActivityEvent, RankedBid } from '@bulkbasket/shared-types';
import { awardBid, getToken, listRankedBids } from '@/lib/api';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1';
const SOCKET_URL = API_BASE_URL.replace(/\/api\/v1\/?$/, '');

export default function AdminOrderCycleBidsPage() {
  const router = useRouter();
  const params = useParams<{ id: string }>();
  const orderCycleId = params.id;

  const [bids, setBids] = useState<RankedBid[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [overrideReasonByVendor, setOverrideReasonByVendor] = useState<Record<string, string>>({});
  const [awardingVendorId, setAwardingVendorId] = useState<string | null>(null);
  const [awarded, setAwarded] = useState(false);
  const [lastLiveUpdate, setLastLiveUpdate] = useState<string | null>(null);

  useEffect(() => {
    const token = getToken();
    if (!token) {
      router.push('/admin/login');
      return;
    }
    refresh();

    // Admins auto-join the activity room on connect — bid_submitted/bid_awarded
    // events for this cycle trigger a live refetch, no polling needed.
    const socket = io(SOCKET_URL, { auth: { token } });
    socket.on('activity', (event: ActivityEvent) => {
      if (event.orderCycleId !== orderCycleId) return;
      setLastLiveUpdate(event.at);
      refresh();
    });

    return () => {
      socket.disconnect();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router, orderCycleId]);

  async function refresh() {
    setLoading(true);
    try {
      const data = await listRankedBids(orderCycleId);
      setBids(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bids');
    } finally {
      setLoading(false);
    }
  }

  async function handleAward(bid: RankedBid) {
    if (!bid.isLowest && !overrideReasonByVendor[bid.vendorId]) {
      setError('Enter an override reason before awarding a bid that is not the lowest');
      return;
    }
    setAwardingVendorId(bid.vendorId);
    setError(null);
    try {
      await awardBid(orderCycleId, {
        vendorId: bid.vendorId,
        overrideReason: overrideReasonByVendor[bid.vendorId],
      });
      setAwarded(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to award bid');
    } finally {
      setAwardingVendorId(null);
    }
  }

  return (
    <main style={{ maxWidth: 800, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Ranked bids</h1>
      <p style={{ color: '#16a34a', fontSize: 14 }}>
        ● Live — updates automatically as vendors submit bids
        {lastLiveUpdate && ` (last update: ${new Date(lastLiveUpdate).toLocaleTimeString()})`}
      </p>
      {awarded && (
        <p style={{ color: '#16a34a' }}>
          This cycle has been awarded. The automatic deadline process will no longer act on it.
        </p>
      )}
      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      {loading ? (
        <p>Loading…</p>
      ) : bids.length === 0 ? (
        <p>No submitted bids yet for this cycle.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Vendor</th>
              <th style={{ textAlign: 'left' }}>Total</th>
              <th style={{ textAlign: 'left' }}>Submitted at</th>
              <th style={{ textAlign: 'left' }}>Override reason</th>
              <th style={{ textAlign: 'left' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {bids.map((bid) => (
              <tr key={bid.bidId}>
                <td>{bid.vendorName}</td>
                <td>
                  {bid.totalAmount} {bid.isLowest && <strong>(lowest)</strong>}
                </td>
                <td>{bid.submittedAt ? new Date(bid.submittedAt).toLocaleString() : '—'}</td>
                <td>
                  {!bid.isLowest && (
                    <input
                      placeholder="Required for non-lowest award"
                      value={overrideReasonByVendor[bid.vendorId] ?? ''}
                      onChange={(e) =>
                        setOverrideReasonByVendor({
                          ...overrideReasonByVendor,
                          [bid.vendorId]: e.target.value,
                        })
                      }
                    />
                  )}
                </td>
                <td>
                  <button
                    onClick={() => handleAward(bid)}
                    disabled={awardingVendorId === bid.vendorId || awarded}
                  >
                    {awardingVendorId === bid.vendorId ? 'Awarding…' : 'Award'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
