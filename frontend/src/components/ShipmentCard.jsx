import { useState } from 'react';
import { toast } from 'sonner';
import { apiRequest } from '../lib/api';

const priorityStyles = {
  High: 'bg-red-100 text-red-700',
  Medium: 'bg-amber-100 text-amber-700',
  Low: 'bg-emerald-100 text-emerald-700',
};

export default function ShipmentCard({ shipment, drivers, onUpdated }) {
  const [selectedDriver, setSelectedDriver] = useState('');
  const [busy, setBusy] = useState(false);

  const availableDrivers = drivers.filter((d) => d.status === 'available');
  const shortId = String(shipment.id).slice(-6).toUpperCase();

  async function handleAssign() {
    if (!selectedDriver) {
      toast.error('Please choose a driver first');
      return;
    }
    setBusy(true);
    try {
      const updated = await apiRequest('/api/shipments/' + shipment.id + '/assign', {
        method: 'POST',
        body: JSON.stringify({ driverId: selectedDriver }),
      });
      onUpdated(updated);
      toast.success('Driver assigned successfully');
    } catch (err) {
      // 409 means another dispatcher took this driver a moment earlier
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function handleStatus(nextStatus) {
    setBusy(true);
    try {
      const updated = await apiRequest('/api/shipments/' + shipment.id + '/status', {
        method: 'PATCH',
        body: JSON.stringify({ status: nextStatus }),
      });
      onUpdated(updated);
      toast.success(
        nextStatus === 'in_transit' ? 'Shipment is now in transit' : 'Shipment delivered'
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <article className="rounded-xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            #{shortId}
          </p>
          <h3 className="font-semibold text-slate-800">{shipment.customerName}</h3>
        </div>
        <span
          className={
            'rounded-full px-2 py-0.5 text-xs font-semibold ' +
            priorityStyles[shipment.priority]
          }
        >
          {shipment.priority}
        </span>
      </div>

      <div className="mt-3 space-y-1.5 text-sm text-slate-600">
        <p>
          <span className="font-medium text-slate-500">Pickup:</span>{' '}
          {shipment.pickupAddress}
        </p>
        <p>
          <span className="font-medium text-slate-500">Drop:</span> {shipment.dropAddress}
        </p>
        <p>
          <span className="font-medium text-slate-500">Weight:</span> {shipment.weightKg} kg
        </p>
        {shipment.assignedDriverName && (
          <p>
            <span className="font-medium text-slate-500">Driver:</span>{' '}
            <span className="font-medium text-indigo-700">
              {shipment.assignedDriverName}
            </span>
          </p>
        )}
      </div>

      {shipment.status === 'pending' && (
        <div className="mt-4 flex gap-2">
          <select
            aria-label="Choose a driver"
            value={selectedDriver}
            onChange={(e) => setSelectedDriver(e.target.value)}
            className="min-w-0 flex-1 rounded-lg border border-slate-300 px-2 py-2 text-sm text-slate-700 outline-none focus:border-indigo-500"
          >
            <option value="">Choose driver</option>
            {availableDrivers.map((driver) => (
              <option key={driver._id} value={driver._id}>
                {driver.name} ({driver.vehicleType})
              </option>
            ))}
          </select>
          <button
            onClick={handleAssign}
            disabled={busy}
            className="rounded-lg bg-indigo-600 px-3 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
          >
            Assign
          </button>
        </div>
      )}

      {shipment.status === 'assigned' && (
        <button
          onClick={() => handleStatus('in_transit')}
          disabled={busy}
          className="mt-4 w-full rounded-lg bg-amber-500 py-2 text-sm font-semibold text-white transition hover:bg-amber-600 disabled:opacity-60"
        >
          Start Transit
        </button>
      )}

      {shipment.status === 'in_transit' && (
        <button
          onClick={() => handleStatus('delivered')}
          disabled={busy}
          className="mt-4 w-full rounded-lg bg-emerald-600 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          Mark Delivered
        </button>
      )}
    </article>
  );
}
