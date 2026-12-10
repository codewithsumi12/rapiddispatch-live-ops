export default function Header({ user, connected, onLogout }) {
  return (
    <header className="bg-slate-900 text-white shadow">
      <div className="mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-3 px-6 py-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-lg font-bold">
            R
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight">RapidDispatch Live Ops</h1>
            <p className="text-xs text-slate-400">Real-time dispatch control room</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <span className="flex items-center gap-2 rounded-full bg-slate-800 px-3 py-1.5 text-sm">
            <span
              className={
                'h-2.5 w-2.5 rounded-full ' +
                (connected ? 'bg-emerald-400' : 'bg-red-500')
              }
            />
            {connected ? 'Connected' : 'Disconnected'}
          </span>
          <span className="hidden text-sm text-slate-300 sm:block">{user.name}</span>
          <button
            onClick={onLogout}
            className="rounded-lg bg-slate-700 px-3 py-1.5 text-sm font-medium transition hover:bg-slate-600"
          >
            Logout
          </button>
        </div>
      </div>
    </header>
  );
}
