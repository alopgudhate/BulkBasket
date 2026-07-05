'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { SocietyOnboardingRequest } from '@bulkbasket/shared-types';
import {
  approveSocietyOnboardingRequest,
  getToken,
  listSocietyOnboardingRequests,
  rejectSocietyOnboardingRequest,
} from '@/lib/api';

export default function AdminSocietyRequestsPage() {
  const router = useRouter();
  const [requests, setRequests] = useState<SocietyOnboardingRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [cutoffById, setCutoffById] = useState<Record<string, string>>({});
  const [actioningId, setActioningId] = useState<string | null>(null);

  useEffect(() => {
    if (!getToken()) {
      router.push('/admin/login');
      return;
    }
    refresh();
  }, [router]);

  async function refresh() {
    setLoading(true);
    try {
      setRequests(await listSocietyOnboardingRequests());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load requests');
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(id: string) {
    const cutoffDayOfMonth = Number(cutoffById[id]);
    if (!cutoffDayOfMonth || cutoffDayOfMonth < 1 || cutoffDayOfMonth > 31) {
      setError('Enter a valid cutoff day (1-31) before onboarding');
      return;
    }
    setActioningId(id);
    try {
      await approveSocietyOnboardingRequest(id, { cutoffDayOfMonth });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to onboard society');
    } finally {
      setActioningId(null);
    }
  }

  async function handleReject(id: string) {
    setActioningId(id);
    try {
      await rejectSocietyOnboardingRequest(id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject request');
    } finally {
      setActioningId(null);
    }
  }

  const pendingRequests = requests.filter((r) => r.status === 'pending');

  return (
    <main style={{ maxWidth: 900, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Society Onboarding Requests</h1>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      {loading ? (
        <p>Loading…</p>
      ) : pendingRequests.length === 0 ? (
        <p>No pending requests.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Society</th>
              <th style={{ textAlign: 'left' }}>Address</th>
              <th style={{ textAlign: 'left' }}>Pincode</th>
              <th style={{ textAlign: 'left' }}>Requester</th>
              <th style={{ textAlign: 'left' }}>Cutoff day</th>
              <th style={{ textAlign: 'left' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {pendingRequests.map((r) => (
              <tr key={r.id}>
                <td>{r.societyName}</td>
                <td>{r.societyAddress}</td>
                <td>{r.pincode}</td>
                <td>
                  {r.requesterName} ({r.requesterMobile}, {r.requesterEmail})
                </td>
                <td>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    style={{ width: 60 }}
                    value={cutoffById[r.id] ?? ''}
                    onChange={(e) => setCutoffById({ ...cutoffById, [r.id]: e.target.value })}
                  />
                </td>
                <td>
                  <button onClick={() => handleApprove(r.id)} disabled={actioningId === r.id}>
                    Onboard
                  </button>
                  <button onClick={() => handleReject(r.id)} disabled={actioningId === r.id}>
                    Reject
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
