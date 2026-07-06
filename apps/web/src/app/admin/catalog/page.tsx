'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ItemCategory } from '@bulkbasket/shared-types';
import { createItemCategory, createItemVariant, getToken, listItemCategories } from '@/lib/api';

export default function AdminCatalogPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<ItemCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [categoryName, setCategoryName] = useState('');
  const [submittingCategory, setSubmittingCategory] = useState(false);

  const [variantForm, setVariantForm] = useState({ categoryId: '', name: '', unit: '' });
  const [submittingVariant, setSubmittingVariant] = useState(false);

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
      const data = await listItemCategories();
      setCategories(data);
      setError(null);
      setVariantForm((prev) => ({ ...prev, categoryId: prev.categoryId || data[0]?.id || '' }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load catalog');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddCategory(event: React.FormEvent) {
    event.preventDefault();
    setSubmittingCategory(true);
    try {
      await createItemCategory({ name: categoryName });
      setCategoryName('');
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create category');
    } finally {
      setSubmittingCategory(false);
    }
  }

  async function handleAddVariant(event: React.FormEvent) {
    event.preventDefault();
    setSubmittingVariant(true);
    try {
      await createItemVariant(variantForm);
      setVariantForm({ ...variantForm, name: '', unit: '' });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create variant');
    } finally {
      setSubmittingVariant(false);
    }
  }

  return (
    <main style={{ maxWidth: 760, margin: '2rem auto', fontFamily: 'sans-serif' }}>
      <h1>Item Catalog</h1>

      <h2>Add category</h2>
      <form onSubmit={handleAddCategory} style={{ display: 'flex', gap: 8, marginBottom: 24 }}>
        <input
          placeholder="Category name (e.g. Rice)"
          value={categoryName}
          onChange={(e) => setCategoryName(e.target.value)}
          required
        />
        <button type="submit" disabled={submittingCategory}>
          {submittingCategory ? 'Adding…' : 'Add category'}
        </button>
      </form>

      <h2>Add variant</h2>
      <form onSubmit={handleAddVariant} style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
        <select
          value={variantForm.categoryId}
          onChange={(e) => setVariantForm({ ...variantForm, categoryId: e.target.value })}
          required
        >
          <option value="" disabled>
            Select category
          </option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
        <input
          placeholder="Variant name (e.g. Basmati)"
          value={variantForm.name}
          onChange={(e) => setVariantForm({ ...variantForm, name: e.target.value })}
          required
        />
        <input
          placeholder="Unit (e.g. kg)"
          value={variantForm.unit}
          onChange={(e) => setVariantForm({ ...variantForm, unit: e.target.value })}
          required
        />
        <button type="submit" disabled={submittingVariant || !variantForm.categoryId}>
          {submittingVariant ? 'Adding…' : 'Add variant'}
        </button>
      </form>

      {error && <p style={{ color: 'crimson' }}>{error}</p>}
      {loading ? (
        <p>Loading…</p>
      ) : (
        categories.map((category) => (
          <div key={category.id} style={{ marginBottom: 16 }}>
            <h3>{category.name}</h3>
            <table style={{ width: '100%', borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  <th style={{ textAlign: 'left' }}>Variant</th>
                  <th style={{ textAlign: 'left' }}>Unit</th>
                </tr>
              </thead>
              <tbody>
                {category.variants.map((variant) => (
                  <tr key={variant.id}>
                    <td>{variant.name}</td>
                    <td>{variant.unit}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))
      )}
    </main>
  );
}
