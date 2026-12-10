export default function DriverPanel({ drivers }) {
  const availableCount = drivers.filter((d) => d.status === 'available').length;

  return (
    <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-200">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-base font-bold text-slate-800">Drivers</h2>
        <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
          {availableCount} available
        </span>
      </div>
      <ul className="space-y-3">
        {drivers.map((driver) => (
          <li key={driver._id} className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-slate-800">{driver.name}</p>
              <p className="text-xs text-slate-500">
                {driver.vehicleType} · {driver.phone}
              </p>
            </div>
            {driver.status === 'available' ? (
              <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-700">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Available
              </span>
            ) : (
              <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-700">
                <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                Busy
              </span>
            )}
          </li>
        ))}
        {drivers.length === 0 && (
          <li className="text-sm text-slate-500">No drivers yet.</li>
        )}
      </ul>
    </section>
  );
}
