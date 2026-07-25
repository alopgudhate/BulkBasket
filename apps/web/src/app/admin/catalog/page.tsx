'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ItemCategory, ItemUnit, ItemVariant } from '@bulkbasket/shared-types';
import { createItemCategory, createItemVariant, getToken, listItemCategories, updateItemVariant } from '@/lib/api';

const UNIT_OPTIONS: ItemUnit[] = ['kg', 'piece', 'liter', 'dozen'];

type VariantEditForm = { name: string; unit: ItemUnit; step: string };

function toVariantEditForm(variant: ItemVariant): VariantEditForm {
  return { name: variant.name, unit: variant.unit, step: String(Number(variant.step)) };
}

export default function AdminCatalogPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<ItemCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [categoryName, setCategoryName] = useState('');
  const [submittingCategory, setSubmittingCategory] = useState(false);

  const [variantForm, setVariantForm] = useState<{
    categoryId: string;
    name: string;
    unit: ItemUnit;
    step: string;
  }>({ categoryId: '', name: '', unit: 'kg', step: '1' });
  const [submittingVariant, setSubmittingVariant] = useState(false);

  const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<VariantEditForm | null>(null);
  const [savingVariantId, setSavingVariantId] = useState<string | null>(null);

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
      await createItemVariant({
        categoryId: variantForm.categoryId,
        name: variantForm.name,
        unit: variantForm.unit,
        step: variantForm.unit === 'piece' ? 1 : Number(variantForm.step),
      });
      setVariantForm({ ...variantForm, name: '', unit: 'kg', step: '1' });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create variant');
    } finally {
      setSubmittingVariant(false);
    }
  }

  function startEditVariant(variant: ItemVariant) {
    setEditingVariantId(variant.id);
    setEditForm(toVariantEditForm(variant));
  }

  function cancelEditVariant() {
    setEditingVariantId(null);
    setEditForm(null);
  }

  async function saveEditVariant(id: string) {
    if (!editForm) return;
    setSavingVariantId(id);
    try {
      await updateItemVariant(id, {
        name: editForm.name,
        unit: editForm.unit,
        step: editForm.unit === 'piece' ? 1 : Number(editForm.step),
      });
      cancelEditVariant();
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update variant');
    } finally {
      setSavingVariantId(null);
    }
  }

  async function toggleVariantStatus(variant: ItemVariant) {
    setSavingVariantId(variant.id);
    try {
      await updateItemVariant(variant.id, {
        status: variant.status === 'active' ? 'inactive' : 'active',
      });
      await refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update variant');
    } finally {
      setSavingVariantId(null);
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
        <select
          value={variantForm.unit}
          onChange={(e) =>
            setVariantForm({
              ...variantForm,
              unit: e.target.value as ItemUnit,
              step: e.target.value === 'piece' ? '1' : variantForm.step,
            })
          }
        >
          {UNIT_OPTIONS.map((unit) => (
            <option key={unit} value={unit}>
              {unit}
            </option>
          ))}
        </select>
        <label style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 14 }}>
          Order in multiples of
          <input
            type="number"
            min={0.001}
            step="any"
            value={variantForm.unit === 'piece' ? '1' : variantForm.step}
            onChange={(e) => setVariantForm({ ...variantForm, step: e.target.value })}
            disabled={variantForm.unit === 'piece'}
            required
            style={{ width: 70 }}
          />
        </label>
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
                  <th style={{ textAlign: 'left' }}>Order in multiples of</th>
                  <th style={{ textAlign: 'left' }}>Status</th>
                  <th style={{ textAlign: 'left' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {category.variants.map((variant) =>
                  editingVariantId === variant.id && editForm ? (
                    <tr key={variant.id} data-testid={`variant-row-${variant.id}`}>
                      <td>
                        <input
                          data-testid={`variant-name-input-${variant.id}`}
                          value={editForm.name}
                          onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                        />
                      </td>
                      <td>
                        <select
                          value={editForm.unit}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              unit: e.target.value as ItemUnit,
                              step: e.target.value === 'piece' ? '1' : editForm.step,
                            })
                          }
                        >
                          {UNIT_OPTIONS.map((unit) => (
                            <option key={unit} value={unit}>
                              {unit}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <input
                          type="number"
                          min={0.001}
                          step="any"
                          value={editForm.unit === 'piece' ? '1' : editForm.step}
                          onChange={(e) => setEditForm({ ...editForm, step: e.target.value })}
                          disabled={editForm.unit === 'piece'}
                          style={{ width: 70 }}
                        />
                      </td>
                      <td>{variant.status}</td>
                      <td>
                        <button
                          data-testid={`variant-save-${variant.id}`}
                          onClick={() => saveEditVariant(variant.id)}
                          disabled={savingVariantId === variant.id}
                        >
                          {savingVariantId === variant.id ? 'Saving…' : 'Save'}
                        </button>
                        <button onClick={cancelEditVariant} disabled={savingVariantId === variant.id}>
                          Cancel
                        </button>
                      </td>
                    </tr>
                  ) : (
                    <tr
                      key={variant.id}
                      data-testid={`variant-row-${variant.id}`}
                      style={variant.status === 'inactive' ? { color: '#999' } : undefined}
                    >
                      <td>
                        {variant.name}
                        {variant.status === 'inactive' && ' (inactive)'}
                      </td>
                      <td>{variant.unit}</td>
                      <td>
                        {Number(variant.step)} {variant.unit}
                      </td>
                      <td>{variant.status}</td>
                      <td>
                        <button data-testid={`variant-edit-${variant.id}`} onClick={() => startEditVariant(variant)}>
                          Edit
                        </button>
                        <button
                          data-testid={`variant-toggle-${variant.id}`}
                          onClick={() => toggleVariantStatus(variant)}
                          disabled={savingVariantId === variant.id}
                        >
                          {variant.status === 'active' ? 'Deactivate' : 'Activate'}
                        </button>
                      </td>
                    </tr>
                  ),
                )}
              </tbody>
            </table>
          </div>
        ))
      )}
    </main>
  );
}
