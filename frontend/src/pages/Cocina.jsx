import { useEffect, useMemo, useState } from "react";
import api from "../api/client";

function msToMin(ms) {
  const m = Math.floor(ms / 60000);
  return m <= 0 ? "0 min" : `${m} min`;
}

export default function Cocina() {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);

  const cargar = async (first = false) => {
    try {
      if (first) setLoading(true);
      const res = await api.get("/pedidos/cocina/"); // si no lo creaste, usa "/pedidos/pendientes/"
      setPedidos(res.data || []);
    } catch (e) {
      console.error(e);
      alert("Error cargando pedidos de cocina");
    } finally {
      if (first) setLoading(false);
    }
  };

  useEffect(() => {
    cargar(true);
    const t = setInterval(() => cargar(false), 3000);
    return () => clearInterval(t);
  }, []);

  const cambiarEstado = async (id, estado) => {
    try {
      await api.patch(`/pedidos/${id}/estado/`, { estado });
      await cargar(false);
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.error || "No se pudo cambiar estado");
    }
  };

  const ahora = Date.now();

  const ordenados = useMemo(() => {
    return [...pedidos].sort(
      (a, b) => new Date(a.creado_en).getTime() - new Date(b.creado_en).getTime()
    );
  }, [pedidos]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Cargando cocina...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="p-4 border-b border-slate-800 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[0.25em]">HYPE</h1>
          <p className="text-xs text-slate-400 uppercase">Cocina (KDS)</p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-xs text-slate-400">En pantalla: {ordenados.length}</span>
          <button
            onClick={() => cargar(false)}
            className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm"
          >
            Refrescar
          </button>
        </div>
      </header>

      <main className="p-4 max-w-6xl mx-auto">
        {ordenados.length === 0 ? (
          <div className="text-center text-slate-400 py-20">
            No hay pedidos en cocina.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {ordenados.map((p) => {
              const minutos = msToMin(ahora - new Date(p.creado_en).getTime());
              const estado = p.estado;

              return (
                <div
                  key={p.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex justify-between items-start gap-3">
                    <div>
                      <p className="text-xs text-slate-400 uppercase">
                        Pedido #{p.id} · Mesa {p?.mesa?.nombre ?? "-"}
                      </p>
                      <p className="text-lg font-bold">{minutos} en cola</p>
                      <p className="text-xs text-slate-400">
                        {new Date(p.creado_en).toLocaleString()}
                      </p>
                    </div>

                    <span
                      className={`px-3 py-1 text-xs rounded-full border ${
                        estado === "PENDIENTE"
                          ? "bg-amber-500/10 text-amber-300 border-amber-500/40"
                          : "bg-blue-500/10 text-blue-300 border-blue-500/40"
                      }`}
                    >
                      {estado}
                    </span>
                  </div>

                  <div className="space-y-2 text-base">
                    {(p.lineas || []).map((l) => (
                      <div key={l.id} className="flex justify-between">
                        <span className="font-semibold">
                          {l.cantidad} x {l.producto?.nombre}
                        </span>
                      </div>
                    ))}
                  </div>

                  {p.nota_cliente ? (
                    <div className="text-sm bg-slate-950/60 border border-slate-800 rounded-xl p-3">
                      <p className="text-xs text-slate-400 uppercase mb-1">Nota</p>
                      <p className="text-slate-200">{p.nota_cliente}</p>
                    </div>
                  ) : null}

                  <div className="flex gap-2 pt-2 border-t border-slate-800">
                    {estado === "PENDIENTE" && (
                      <button
                        onClick={() => cambiarEstado(p.id, "EN_PREPARACION")}
                        className="flex-1 px-4 py-3 rounded-xl bg-green-600 hover:bg-green-700 font-bold"
                      >
                        Aceptar
                      </button>
                    )}
                    {estado === "EN_PREPARACION" && (
                      <button
                        onClick={() => cambiarEstado(p.id, "LISTO")}
                        className="flex-1 px-4 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 font-bold"
                      >
                        Marcar LISTO
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
