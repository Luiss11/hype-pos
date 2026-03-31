import { NavLink, Outlet } from "react-router-dom";

const Item = ({ to, label }) => (
  <NavLink
    to={to}
    className={({ isActive }) =>
      `px-3 py-2 rounded-xl text-sm font-semibold border transition
       ${isActive
         ? "bg-slate-800 border-slate-700 text-white"
         : "bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800"
       }`
    }
  >
    {label}
  </NavLink>
);

export default function PanelLayout() {
  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Topbar */}
      <header className="sticky top-0 z-10 border-b border-slate-800 bg-slate-950/80 backdrop-blur">
        <div className="max-w-6xl mx-auto p-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-extrabold tracking-[0.25em]">HYPE</h1>
            <p className="text-xs text-slate-400 uppercase">Panel operativo</p>
          </div>

          <div className="text-xs text-slate-400 text-right">
            <p>Operación</p>
            <p className="text-slate-500">Pedidos • Cocina • Caja • Inventario</p>
          </div>
        </div>
      </header>

      <div className="max-w-6xl mx-auto p-4 grid grid-cols-1 md:grid-cols-[220px_1fr] gap-4">
        {/* Sidebar */}
        <aside className="space-y-2">
          <Item to="/panel/pedidos" label="📋 Pedidos" />
          <Item to="/panel/cocina" label="🍳 Cocina" />
          <Item to="/panel/caja" label="💳 Caja" />
          <Item to="/panel/inventario" label="📦 Inventario" />
          <Item to="/panel/tomar-orden" label="🧾 Tomar orden" />
        </aside>

        {/* Content */}
        <section className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
