import { useState } from 'react';
import Login from './components/Login.jsx';
import { clearSession, getSavedUser, getToken } from './lib/api';

export default function App() {
  const [user, setUser] = useState(() => (getToken() ? getSavedUser() : null));

  function handleLogout() {
    clearSession();
    setUser(null);
  }

  if (!user) {
    return <Login onLogin={setUser} />;
  }

  return (
    <div className="min-h-screen">
      <header className="bg-slate-900 text-white">
        <div className="mx-auto flex max-w-[1500px] items-center justify-between px-6 py-4">
          <h1 className="text-xl font-bold">RapidDispatch Live Ops</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-slate-300">{user.name}</span>
            <button
              onClick={handleLogout}
              className="rounded-lg bg-slate-700 px-3 py-1.5 text-sm font-medium transition hover:bg-slate-600"
            >
              Logout
            </button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-[1500px] px-6 py-6">
        <p className="text-slate-600">Dispatch board coming up.</p>
      </main>
    </div>
  );
}
