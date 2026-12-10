import { useCallback, useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { toast } from 'sonner';
import Login from './components/Login.jsx';
import Header from './components/Header.jsx';
import CreateShipmentForm from './components/CreateShipmentForm.jsx';
import DriverPanel from './components/DriverPanel.jsx';
import ShipmentCard from './components/ShipmentCard.jsx';
import {
  API_URL,
  apiRequest,
  clearSession,
  getSavedUser,
  getToken,
} from './lib/api';

const columns = [
  { status: 'pending', title: 'Pending', headerClass: 'bg-slate-700' },
  { status: 'assigned', title: 'Assigned', headerClass: 'bg-indigo-600' },
  { status: 'in_transit', title: 'In Transit', headerClass: 'bg-amber-500' },
  { status: 'delivered', title: 'Delivered', headerClass: 'bg-emerald-600' },
];

export default function App() {
  const [user, setUser] = useState(() => (getToken() ? getSavedUser() : null));
  const [shipments, setShipments] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [connected, setConnected] = useState(false);
  const [loading, setLoading] = useState(() => !!getToken());
  const socketRef = useRef(null);

  // Add a shipment, or replace it if we already have it (by id)
  const upsertShipment = useCallback((shipment) => {
    setShipments((prev) => {
      const exists = prev.some((s) => s.id === shipment.id);
      if (exists) {
        return prev.map((s) => (s.id === shipment.id ? shipment : s));
      }
      return [shipment, ...prev];
    });
  }, []);

  const upsertDriver = useCallback((driver) => {
    setDrivers((prev) => {
      const exists = prev.some((d) => d._id === driver._id);
      if (exists) {
        return prev.map((d) => (d._id === driver._id ? driver : d));
      }
      return [...prev, driver];
    });
  }, []);

  const fetchData = useCallback(async () => {
    const [shipmentData, driverData] = await Promise.all([
      apiRequest('/api/shipments'),
      apiRequest('/api/drivers'),
    ]);
    return { shipmentData, driverData };
  }, []);

  const applyData = useCallback(({ shipmentData, driverData }) => {
    setShipments(shipmentData);
    setDrivers(driverData);
  }, []);

  useEffect(() => {
    if (!user) return;

    let cancelled = false;
    fetchData()
      .then((data) => {
        if (!cancelled) applyData(data);
      })
      .catch((err) => {
        if (!cancelled) toast.error(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    const socket = io(API_URL, { auth: { token: getToken() } });
    socketRef.current = socket;

    socket.on('connect', () => setConnected(true));
    socket.on('disconnect', () => setConnected(false));

    // After a reconnect, fetch the latest state so nothing is missed
    socket.io.on('reconnect', () => {
      fetchData().then(applyData).catch(() => {});
    });

    socket.on('shipment:created', upsertShipment);
    socket.on('shipment:updated', upsertShipment);
    socket.on('driver:updated', upsertDriver);

    return () => {
      cancelled = true;
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user, fetchData, applyData, upsertShipment, upsertDriver]);

  function handleLogin(loggedInUser) {
    setLoading(true);
    setUser(loggedInUser);
  }

  function handleLogout() {
    if (socketRef.current) socketRef.current.disconnect();
    clearSession();
    setUser(null);
    setShipments([]);
    setDrivers([]);
    setConnected(false);
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="min-h-screen">
      <Header user={user} connected={connected} onLogout={handleLogout} />

      {!connected && (
        <div className="bg-red-600 px-6 py-2 text-center text-sm font-medium text-white">
          Connection lost — reconnecting...
        </div>
      )}

      <main className="mx-auto grid max-w-[1500px] gap-6 px-6 py-6 lg:grid-cols-[320px_1fr]">
        <aside className="space-y-6">
          <CreateShipmentForm onCreated={upsertShipment} />
          <DriverPanel drivers={drivers} />
        </aside>

        <section>
          {loading ? (
            <p className="py-16 text-center text-slate-500">Loading dispatch board...</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              {columns.map((column) => {
                const items = shipments.filter((s) => s.status === column.status);
                return (
                  <div key={column.status} className="flex flex-col">
                    <div
                      className={
                        'mb-3 flex items-center justify-between rounded-xl px-4 py-2.5 text-white ' +
                        column.headerClass
                      }
                    >
                      <h2 className="text-sm font-bold uppercase tracking-wide">
                        {column.title}
                      </h2>
                      <span className="rounded-full bg-white/25 px-2 py-0.5 text-xs font-bold">
                        {items.length}
                      </span>
                    </div>
                    <div className="space-y-3">
                      {items.map((shipment) => (
                        <ShipmentCard
                          key={shipment.id}
                          shipment={shipment}
                          drivers={drivers}
                          onUpdated={upsertShipment}
                        />
                      ))}
                      {items.length === 0 && (
                        <p className="rounded-xl border border-dashed border-slate-300 py-8 text-center text-sm text-slate-400">
                          No shipments
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
