import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import InsumosTab from "../components/inventario/InsumosTab";
import Recetas from "../components/inventario/Recetas";

const TABS = [
  { key: "insumos", label: "Insumos" },
  { key: "movimientos", label: "Movimientos" },
  { key: "recetas", label: "Recetas (BOM)" },
];

function useQueryTab() {
  const { search } = useLocation();
  const params = new URLSearchParams(search);
  return params.get("tab") || "insumos";
}

export default function Inventario() {
  const navigate = useNavigate();
  const tab = useQueryTab();
  const [active, setActive] = useState(tab);

  useEffect(() => {
    setActive(tab);
  }, [tab]);

  const setTab = (key) => {
    navigate(`/panel/inventario?tab=${key}`);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-white p-4">
      <div className="max-w-6xl mx-auto space-y-4">
        <div className="flex flex-wrap gap-2 border-b border-slate-800 pb-3">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`px-4 py-2 rounded-xl border text-sm ${
                active === t.key
                  ? "border-indigo-500 bg-indigo-500/10"
                  : "border-slate-800 bg-slate-900 hover:bg-slate-800/50"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {active === "insumos" && <InsumosTab />}

        {active === "movimientos" && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <h2 className="text-xl font-extrabold">📈 Movimientos</h2>
            <p className="text-xs text-slate-400">
              Pendiente por conectar.
            </p>
          </div>
        )}

        {active === "recetas" && <Recetas />}
      </div>
    </div>
  );
}