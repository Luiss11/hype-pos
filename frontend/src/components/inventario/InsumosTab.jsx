import { useEffect, useMemo, useState } from "react";
import api from "../../api/client";

const emptyForm = {
  nombre: "",
  stock_actual: 0,
  stock_minimo: 0,
  costo_unitario: 0,
  activo: true,
};

export default function InsumosTab() {
  const [insumos, setInsumos] = useState([]);
  const [loading, setLoading] = useState(true);

  const [q, setQ] = useState("");
  const [error, setError] = useState("");

  const [openModal, setOpenModal] = useState(false);
  const [editing, setEditing] = useState(null); // insumo o null
  const [form, setForm] = useState(emptyForm);

  const cargar = async () => {
    try {
      setError("");
      const res = await api.get("/insumos/");
      setInsumos(Array.isArray(res.data) ? res.data : (res.data?.results ?? []));
    } catch (e) {
      console.error(e);
      setError("No se pudo cargar inventario. Revisa backend y permisos.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const filtrados = useMemo(() => {
    const text = q.trim().toLowerCase();
    if (!text) return insumos;
    return insumos.filter((i) => (i.nombre || "").toLowerCase().includes(text));
  }, [q, insumos]);

  const abrirNuevo = () => {
    setEditing(null);
    setForm(emptyForm);
    setOpenModal(true);
  };

  const abrirEditar = (insumo) => {
    setEditing(insumo);
    setForm({
      nombre: insumo.nombre ?? "",
      stock_actual: insumo.stock_actual ?? 0,
      stock_minimo: insumo.stock_minimo ?? 0,
      costo_unitario: insumo.costo_unitario ?? 0,
      activo: insumo.activo ?? true,
    });
    setOpenModal(true);
  };

  const cerrarModal = () => {
    setOpenModal(false);
    setEditing(null);
    setForm(emptyForm);
  };

  const guardar = async () => {
    try {
      setError("");
      const payload = {
        ...form,
        stock_actual: Number(form.stock_actual),
        stock_minimo: Number(form.stock_minimo),
        costo_unitario: String(form.costo_unitario),
      };

      if (!payload.nombre?.trim()) {
        setError("El nombre del insumo es obligatorio.");
        return;
      }

      if (editing?.id) {
        await api.patch(`/insumos/${editing.id}/`, payload);
      } else {
        await api.post("/insumos/", payload);
      }

      await cargar();
      cerrarModal();
    } catch (e) {
      console.error(e);
      const msg = e?.response?.data
        ? JSON.stringify(e.response.data)
        : "Error guardando insumo.";
      setError(msg);
    }
  };

  const eliminar = async (id) => {
    if (!confirm("¿Seguro que deseas eliminar este insumo?")) return;
    try {
      setError("");
      await api.delete(`/insumos/${id}/`);
      await cargar();
    } catch (e) {
      console.error(e);
      setError("No se pudo eliminar. Revisa permisos o si está ligado a recetas/pedidos.");
    }
  };

  const badgeStock = (i) => {
    const a = Number(i.stock_actual ?? 0);
    const m = Number(i.stock_minimo ?? 0);
    if (!i.activo) return "bg-slate-500/10 text-slate-300 border-slate-500/40";
    if (a <= 0) return "bg-red-500/10 text-red-300 border-red-500/40";
    if (a <= m) return "bg-amber-500/10 text-amber-300 border-amber-500/40";
    return "bg-emerald-500/10 text-emerald-300 border-emerald-500/40";
  };

  if (loading) return <p className="text-slate-300">Cargando inventario...</p>;

  return (
    <div className="space-y-4">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold">📦 Inventario</h2>
          <p className="text-xs text-slate-400">
            Insumos (piezas), mínimos y costos. Aquí controlas stock para recetas.
          </p>
        </div>

        <div className="flex gap-2">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Buscar insumo..."
            className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-slate-600"
          />
          <button
            onClick={abrirNuevo}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-sm font-semibold"
          >
            + Nuevo insumo
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-200 text-sm">
          {error}
        </div>
      )}

      <div className="overflow-auto rounded-2xl border border-slate-800">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-950">
            <tr className="text-left text-slate-300">
              <th className="p-3">Insumo</th>
              <th className="p-3">Stock</th>
              <th className="p-3">Mínimo</th>
              <th className="p-3">Costo</th>
              <th className="p-3">Estado</th>
              <th className="p-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {filtrados.map((i) => (
              <tr key={i.id} className="hover:bg-slate-950/40">
                <td className="p-3 font-semibold">{i.nombre}</td>
                <td className="p-3">{i.stock_actual}</td>
                <td className="p-3">{i.stock_minimo}</td>
                <td className="p-3">${i.costo_unitario}</td>
                <td className="p-3">
                  <span className={`px-3 py-1 rounded-full border text-xs ${badgeStock(i)}`}>
                    {!i.activo
                      ? "Inactivo"
                      : (Number(i.stock_actual) <= 0
                        ? "Sin stock"
                        : (Number(i.stock_actual) <= Number(i.stock_minimo) ? "Bajo" : "OK"))}
                  </span>
                </td>
                <td className="p-3">
                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => abrirEditar(i)}
                      className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold"
                    >
                      Editar
                    </button>
                    <button
                      onClick={() => eliminar(i.id)}
                      className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-semibold"
                    >
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {filtrados.length === 0 && (
              <tr>
                <td className="p-4 text-slate-400" colSpan={6}>
                  No hay insumos (o tu búsqueda no coincide).
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {openModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center p-4">
          <div className="w-full max-w-lg bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-lg font-extrabold">
                  {editing ? "Editar insumo" : "Nuevo insumo"}
                </p>
                <p className="text-xs text-slate-400">
                  Unidades en piezas (pz). Define mínimo para alertas.
                </p>
              </div>
              <button
                onClick={cerrarModal}
                className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:bg-slate-800 text-sm"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-xs text-slate-400">Nombre</span>
                <input
                  value={form.nombre}
                  onChange={(e) => setForm({ ...form, nombre: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-slate-600"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs text-slate-400">Costo unitario</span>
                <input
                  type="number"
                  step="0.01"
                  value={form.costo_unitario}
                  onChange={(e) => setForm({ ...form, costo_unitario: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-slate-600"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs text-slate-400">Stock actual (pz)</span>
                <input
                  type="number"
                  value={form.stock_actual}
                  onChange={(e) => setForm({ ...form, stock_actual: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-slate-600"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs text-slate-400">Stock mínimo (pz)</span>
                <input
                  type="number"
                  value={form.stock_minimo}
                  onChange={(e) => setForm({ ...form, stock_minimo: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none focus:border-slate-600"
                />
              </label>

              <label className="flex items-center gap-2 md:col-span-2">
                <input
                  type="checkbox"
                  checked={form.activo}
                  onChange={(e) => setForm({ ...form, activo: e.target.checked })}
                />
                <span className="text-sm text-slate-300">Activo</span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-800">
              <button
                onClick={cerrarModal}
                className="px-4 py-2 rounded-xl bg-slate-950 border border-slate-800 hover:bg-slate-800 text-sm"
              >
                Cancelar
              </button>
              <button
                onClick={guardar}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-sm font-semibold"
              >
                Guardar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}