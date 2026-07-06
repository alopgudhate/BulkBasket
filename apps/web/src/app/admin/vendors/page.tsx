'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Vendor, VendorSignupRequest } from '@bulkbasket/shared-types';
import {
  approveVendorSignupRequest,
  createVendor,
  getToken,
  listVendorSignupRequests,
  listVendors,
  rejectVendorSignupRequest,
} from '@/lib/api';

export default function AdminVendorsPage() {
  const router = useRouter();
  const [requests, setRequests] = useState<VendorSignupRequest[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [approveNameById, setApproveNameById] = useState<Record<string, string>>({});
  const [approvePincodeById, setApprovePincodeById] = useState<Record<string, string>>({});
  const [actioningId, setActioningId] = useState<string | null>(null);

  const [vendorForm, setVendorForm] = useState({ name: '', mobile: '', email: '', pincode: '' });
  const [submittingVendor, setSubmittingVendor] = useState(false);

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
      const [r, v] = await Promise.all([listVendorSignupRequests(), listVendors()]);
      setRequests(r);
      setVendors(v);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load vendors');
    } finally {
      setLoading(false);
    }
  }

  async function handleApprove(id: string) {
    const name = approveNameById[id];
    const pincode = approvePincodeById[id];
    if (!name || !pincode) {
      setError('Enter the vendor name and pincode before onboarding');
      return;
    }
    setActioningId(id);
    try {
      await approveVendorSignupRequest(id, { name, pincode });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to onboard vendor');
    } finally {
      setActioningId(null);
    }
  }

  async function handleReject(id: string) {
    setActioningId(id);
    try {
      await rejectVendorSignupRequest(id);
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to reject request');
    } finally {
      setActioningId(null);
    }
  }

  async function handleAddVendor(event: React.FormEvent) {
    event.preventDefault();
    setSubmittingVendor(true);
    try {
      await createVendor(vendorForm);
      setVendorForm({ name: '', mobile: '', email: '', pincode: '' });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create vendor');
    } finally {
      setSubmittingVendor(false);
    }
  }

  const pendingRequests = requests.filter((r) => r.status === 'pending');

  return (
    <main style={{ maxWidth: 800, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Vendors</h1>

      <h2>Pending signup requests</h2>
      {pendingRequests.length === 0 ? (
        <p>No pending requests.</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 24 }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Mobile</th>
              <th style={{ textAlign: 'left' }}>Email</th>
              <th style={{ textAlign: 'left' }}>Name (to onboard)</th>
              <th style={{ textAlign: 'left' }}>Pincode (serviceable area)</th>
              <th style={{ textAlign: 'left' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {pendingRequests.map((r) => (
              <tr key={r.id}>
                <td>{r.mobile}</td>
                <td>{r.email}</td>
                <td>
                  <input
                    value={approveNameById[r.id] ?? ''}
                    onChange={(e) =>
                      setApproveNameById({ ...approveNameById, [r.id]: e.target.value })
                    }
                  />
                </td>
                <td>
                  <input
                    value={approvePincodeById[r.id] ?? ''}
                    onChange={(e) =>
                      setApprovePincodeById({ ...approvePincodeById, [r.id]: e.target.value })
                    }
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

      <h2>Add vendor directly</h2>
      <form onSubmit={handleAddVendor} style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        <input
          placeholder="Name"
          value={vendorForm.name}
          onChange={(e) => setVendorForm({ ...vendorForm, name: e.target.value })}
          required
        />
        <input
          placeholder="Mobile"
          value={vendorForm.mobile}
          onChange={(e) => setVendorForm({ ...vendorForm, mobile: e.target.value })}
          required
        />
        <input
          placeholder="Email"
          type="email"
          value={vendorForm.email}
          onChange={(e) => setVendorForm({ ...vendorForm, email: e.target.value })}
          required
        />
        <input
          placeholder="Pincode"
          value={vendorForm.pincode}
          onChange={(e) => setVendorForm({ ...vendorForm, pincode: e.target.value })}
          required
        />
        <button type="submit" disabled={submittingVendor}>
          {submittingVendor ? 'Adding…' : 'Add vendor'}
        </button>
      </form>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      <h2>Vendors</h2>
      {loading ? (
        <p>Loading…</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Name</th>
              <th style={{ textAlign: 'left' }}>Mobile</th>
              <th style={{ textAlign: 'left' }}>Email</th>
              <th style={{ textAlign: 'left' }}>Pincode</th>
              <th style={{ textAlign: 'left' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {vendors.map((vendor) => (
              <tr key={vendor.id}>
                <td>{vendor.name}</td>
                <td>{vendor.mobile}</td>
                <td>{vendor.email}</td>
                <td>{vendor.pincode}</td>
                <td>{vendor.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
