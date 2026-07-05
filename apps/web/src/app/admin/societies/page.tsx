'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Society } from '@bulkbasket/shared-types';
import { createSociety, getToken, listSocieties } from '@/lib/api';

export default function AdminSocietiesPage() {
  const router = useRouter();
  const [societies, setSocieties] = useState<Society[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({ name: '', address: '', pincode: '', cutoffDayOfMonth: '' });
  const [submitting, setSubmitting] = useState(false);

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
      setSocieties(await listSocieties());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load societies');
    } finally {
      setLoading(false);
    }
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      await createSociety({
        name: form.name,
        address: form.address,
        pincode: form.pincode,
        cutoffDayOfMonth: Number(form.cutoffDayOfMonth),
      });
      setForm({ name: '', address: '', pincode: '', cutoffDayOfMonth: '' });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create society');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main style={{ maxWidth: 640, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Societies</h1>

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        <input
          placeholder="Name"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
        />
        <input
          placeholder="Address"
          value={form.address}
          onChange={(e) => setForm({ ...form, address: e.target.value })}
          required
        />
        <input
          placeholder="Pincode"
          value={form.pincode}
          onChange={(e) => setForm({ ...form, pincode: e.target.value })}
          required
        />
        <input
          placeholder="Cutoff day (1-31)"
          type="number"
          min={1}
          max={31}
          value={form.cutoffDayOfMonth}
          onChange={(e) => setForm({ ...form, cutoffDayOfMonth: e.target.value })}
          required
        />
        <button type="submit" disabled={submitting}>
          {submitting ? 'Adding…' : 'Add society'}
        </button>
      </form>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      {loading ? (
        <p>Loading…</p>
      ) : (
        <table style={{ width: '100%', borderCollapse: 'collapse' }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left' }}>Name</th>
              <th style={{ textAlign: 'left' }}>Address</th>
              <th style={{ textAlign: 'left' }}>Pincode</th>
              <th style={{ textAlign: 'left' }}>Cutoff day</th>
              <th style={{ textAlign: 'left' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {societies.map((society) => (
              <tr key={society.id}>
                <td>{society.name}</td>
                <td>{society.address}</td>
                <td>{society.pincode}</td>
                <td>{society.cutoffDayOfMonth}</td>
                <td>{society.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </main>
  );
}
