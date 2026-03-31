import { useEffect, useMemo, useState } from "react";
import api from "../api/client";

export default function Caja() {
  const [loading, setLoading] = useState(true);
  const [loadingVentas, setLoadingVentas] = useState(true);

  const [corte, setCorte] = useState(null);
  const [ventas, setVentas] = useState([]);

  const [fecha, setFecha] = useState(() => {
    // yyyy-mm-dd local
    const d = new Date();
    const pad = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  });

  const money = (v) => {
    const n = Number(v || 0);
    return n.toLocaleString("es-MX", { style: "currency", currency: "MXN" });
  };

  const cargarCorteHoy = async () => {
    setLoading(true);
    try {
      // ✅ endpoint que ya tienes: /api/corte/hoy/
      const res = await api.get("/corte/hoy/");
      setCorte(res.data);
    } catch (err) {
      console.error(err);
      alert("No se pudo cargar el corte de hoy (/api/corte/hoy/).");
    } finally {
      setLoading(false);
    }
  };

  const cargarVentasHoy = async () => {
    setLoadingVentas(true);
    try {
      // ✅ endpoint que ya tienes: /api/ventas/hoy/
      const res = await api.get("/ventas/hoy/");
      setVentas(res.data || []);
    } catch (err) {
      console.error(err);
      alert("No se pudieron cargar las ventas de hoy (/api/ventas/hoy/).");
    } finally {
      setLoadingVentas(false);
    }
  };

  const cargarCortePorFecha = async () => {
    setLoading(true);
    try {
      // ✅ endpoint opcional por fecha: /api/caja/corte/?fecha=YYYY-MM-DD
      const res = await api.get(`/caja/corte/?fecha=${fecha}`);
      setCorte({
        fecha,
        // tu CorteCajaView regresa { rango, resumen, por_metodo }
        total: res.data?.resumen?.total_ventas,
        por_metodo: Object.fromEntries(
          (res.data?.por_metodo || []).map((x) => [x.metodo, String(x.total)])
        ),
        conteo_pagos: res.data?.resumen?.pedidos_pagados ?? 0,
        _raw: res.data,
      });
    } catch (err) {
      console.error(err);
      alert("No se pudo cargar el corte por fecha (/api/caja/corte/). Revisa urls.py.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    // Carga inicial
    cargarCorteHoy();
    cargarVentasHoy();

    // refresco cada 10s (opcional)
    const t = setInterval(() => {
      cargarCorteHoy();
      cargarVentasHoy();
    }, 10000);

    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const porMetodo = useMemo(() => {
    const pm = corte?.por_metodo || {};
    const keys = ["EFECTIVO", "TARJETA", "TRANSFERENCIA"];
    return keys.map((k) => ({
      metodo: k,
      total: pm?.[k] ?? "0.00",
    }));
  }, [corte]);

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      {/* Header */}
      <header className="p-4 border-b border-slate-800 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[0.25em]">HYPE</h1>
          <p className="text-xs text-slate-400 uppercase">Caja</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              cargarCorteHoy();
              cargarVentasHoy();
            }}
            className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm"
          >
            Refrescar
          </button>
        </div>
      </header>

      <main className="p-4 max-w-6xl mx-auto space-y-6">
        {/* Consulta por fecha (opcional) */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 flex flex-wrap gap-3 items-end justify-between">
          <div>
            <p className="text-xs text-slate-400 uppercase">Corte por fecha</p>
            <div className="flex gap-2 items-center mt-2">
              <input
                type="date"
                value={fecha}
                onChange={(e) => setFecha(e.target.value)}
                className="bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm"
              />
              <button
                onClick={cargarCortePorFecha}
                className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold"
              >
                Consultar
              </button>
              <button
                onClick={cargarCorteHoy}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm"
              >
                Hoy
              </button>
            </div>
          </div>

          <div className="text-right">
            <p className="text-xs text-slate-400 uppercase">Pagos registrados</p>
            <p className="text-lg font-bold">{corte?.conteo_pagos ?? 0}</p>
          </div>
        </div>

        {/* Resumen */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
            <p className="text-xs text-slate-400 uppercase">Total vendido</p>
            <p className="text-3xl font-extrabold mt-2">
              {loading ? "..." : money(corte?.total)}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Fecha: {corte?.fecha || fecha}
            </p>
          </div>

          {porMetodo.map((m) => (
            <div
              key={m.metodo}
              className="bg-slate-900 border border-slate-800 rounded-2xl p-4"
            >
              <p className="text-xs text-slate-400 uppercase">{m.metodo}</p>
              <p className="text-2xl font-bold mt-2">
                {loading ? "..." : money(m.total)}
              </p>
            </div>
          ))}
        </div>

        {/* Ventas hoy */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Ventas de hoy (pedidos cerrados)</h2>
            <span className="text-xs text-slate-400">
              {loadingVentas ? "Cargando..." : `${ventas.length} pedidos`}
            </span>
          </div>

          {loadingVentas ? (
            <p className="text-sm text-slate-400 mt-3">Cargando ventas...</p>
          ) : ventas.length === 0 ? (
            <p className="text-sm text-slate-400 mt-3">Aún no hay ventas cerradas hoy.</p>
          ) : (
            <div className="mt-4 overflow-auto">
              <table className="w-full text-sm">
                <thead className="text-slate-400">
                  <tr className="border-b border-slate-800">
                    <th className="text-left py-2 pr-3">Pedido</th>
                    <th className="text-left py-2 pr-3">Mesa</th>
                    <th className="text-left py-2 pr-3">Hora</th>
                    <th className="text-right py-2">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {ventas.map((p) => {
                    const hora = p?.creado_en
                      ? new Date(p.creado_en).toLocaleTimeString("es-MX", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "-";

                    return (
                      <tr key={p.id} className="border-b border-slate-800/60">
                        <td className="py-2 pr-3 font-semibold">#{p.id}</td>
                        <td className="py-2 pr-3">{p?.mesa?.nombre ? `#${p.mesa.nombre}` : "Para llevar"}</td>
                        <td className="py-2 pr-3 text-slate-300">{hora}</td>
                        <td className="py-2 text-right font-bold">{money(p.total)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Debug opcional del endpoint /caja/corte/ */}
          {corte?._raw ? (
            <details className="mt-4">
              <summary className="text-xs text-slate-400 cursor-pointer">
                Ver respuesta cruda (/api/caja/corte/)
              </summary>
              <pre className="text-xs mt-2 bg-slate-950 border border-slate-800 rounded-xl p-3 overflow-auto">
                {JSON.stringify(corte._raw, null, 2)}
              </pre>
            </details>
          ) : null}
        </div>
      </main>
    </div>
  );
}
