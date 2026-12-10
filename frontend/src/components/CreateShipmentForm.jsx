import { useState } from 'react';
import { toast } from 'sonner';
import { apiRequest } from '../lib/api';

const emptyForm = {
  customerName: '',
  pickupAddress: '',
  dropAddress: '',
  weightKg: '',
  priority: 'Medium',
};

export default function CreateShipmentForm({ onCreated }) {
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(false);

  function updateField(field, value) {
    setForm((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    try {
      const shipment = await apiRequest('/api/shipments', {
        method: 'POST',
        body: JSON.stringify({ ...form, weightKg: Number(form.weightKg) }),
      });
      // The socket broadcast also delivers this shipment; onCreated
      // de-duplicates by id, so adding it here is safe.
      onCreated(shipment);
      setForm(emptyForm);
      toast.success('Shipment created');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setLoading(false);
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100';

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <h2 className="mb-4 text-base font-bold text-slate-800">New Shipment</h2>
      <form onSubmit={handleSubmit} className="space-y-3">
        <input
          required
          value={form.customerName}
          onChange={(e) => updateField('customerName', e.target.value)}
          placeholder="Customer name"
          aria-label="Customer name"
          className={inputClass}
        />
        <input
          required
          value={form.pickupAddress}
          onChange={(e) => updateField('pickupAddress', e.target.value)}
          placeholder="Pickup address"
          aria-label="Pickup address"
          className={inputClass}
        />
        <input
          required
          value={form.dropAddress}
          onChange={(e) => updateField('dropAddress', e.target.value)}
          placeholder="Drop address"
          aria-label="Drop address"
          className={inputClass}
        />
        <div className="flex gap-3">
          <input
            required
            type="number"
            min="0.1"
            step="0.1"
            value={form.weightKg}
            onChange={(e) => updateField('weightKg', e.target.value)}
            placeholder="Weight (kg)"
            aria-label="Weight in kilograms"
            className={inputClass}
          />
          <select
            value={form.priority}
            onChange={(e) => updateField('priority', e.target.value)}
            aria-label="Priority"
            className={inputClass}
          >
            <option value="Low">Low</option>
            <option value="Medium">Medium</option>
            <option value="High">High</option>
          </select>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-lg bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
        >
          {loading ? 'Creating...' : 'Create Shipment'}
        </button>
      </form>
    </section>
  );
}
