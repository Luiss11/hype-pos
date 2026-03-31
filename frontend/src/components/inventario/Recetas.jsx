import { useEffect, useMemo, useState } from "react";
import api from "../../api/client";

export default function Recetas() {
  const [productos, setProductos] = useState([]);
  const [insumos, setInsumos] = useState([]);
  const [recetas, setRecetas] = useState([]);

  const [productoId, setProductoId] = useState("");
  const [insumoId, setInsumoId] = useState("");
  const [cantidad, setCantidad] = useState("");
  const [filtroProducto, setFiltroProducto] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const cargar = async () => {
    try {
      setError("");

      const [resProductos, resInsumos, resRecetas] = await Promise.all([
        api.get("/productos/"),
        api.get("/insumos/"),
        api.get("/recetas/"),
      ]);

      setProductos(Array.isArray(resProductos.data) ? resProductos.data : (resProductos.data?.results ?? []));
      setInsumos(Array.isArray(resInsumos.data) ? resInsumos.data : (resInsumos.data?.results ?? []));
      setRecetas(Array.isArray(resRecetas.data) ? resRecetas.data : (resRecetas.data?.results ?? []));
    } catch (e) {
      console.error(e);
      setError("No se pudieron cargar las recetas.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargar();
  }, []);

  const recetasFiltradas = useMemo(() => {
    if (!filtroProducto) return recetas;
    return recetas.filter(
      (r) =>
        String(r.producto?.id ?? r.producto) === String(filtroProducto)
    );
  }, [recetas, filtroProducto]);

  const crearReceta = async () => {
    try {
      setError("");

      if (!productoId) return setError("Selecciona un producto.");
      if (!insumoId) return setError("Selecciona un insumo.");
      if (!cantidad || Number(cantidad) <= 0) return setError("Cantidad inválida.");

      await api.post("/recetas/", {
        producto_id: Number(productoId),
        insumo_id: Number(insumoId),
        cantidad: Number(cantidad),
      });

      setProductoId("");
      setInsumoId("");
      setCantidad("");
      await cargar();
    } catch (e) {
      console.error(e);
      const msg = e?.response?.data
        ? JSON.stringify(e.response.data)
        : "No se pudo crear la receta.";
      setError(msg);
    }
  };

  const eliminarReceta = async (id) => {
    if (!confirm("¿Seguro que deseas eliminar esta receta?")) return;

    try {
      setError("");
      await api.delete(`/recetas/${id}/`);
      await cargar();
    } catch (e) {
      console.error(e);
      setError("No se pudo eliminar la receta.");
    }
  };

  if (loading) {
    return <p className="text-slate-300">Cargando recetas...</p>;
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-extrabold">🧾 Recetas (BOM)</h2>
        <p className="text-xs text-slate-400">
          Relaciona cada producto con sus insumos y cantidades.
        </p>
      </div>

      {error && (
        <div className="p-3 rounded-xl border border-red-500/30 bg-red-500/10 text-red-200 text-sm">
          {error}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-3 bg-slate-900 border border-slate-800 rounded-2xl p-4">
        <select
          value={productoId}
          onChange={(e) => setProductoId(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm"
        >
          <option value="">Selecciona producto</option>
          {productos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>

        <select
          value={insumoId}
          onChange={(e) => setInsumoId(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm"
        >
          <option value="">Selecciona insumo</option>
          {insumos.map((i) => (
            <option key={i.id} value={i.id}>
              {i.nombre}
            </option>
          ))}
        </select>

        <input
          type="number"
          step="0.01"
          value={cantidad}
          onChange={(e) => setCantidad(e.target.value)}
          placeholder="Cantidad"
          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm outline-none"
        />

        <button
          onClick={crearReceta}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-sm font-semibold"
        >
          + Agregar receta
        </button>
      </div>

      <div className="flex gap-2">
        <select
          value={filtroProducto}
          onChange={(e) => setFiltroProducto(e.target.value)}
          className="px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 text-sm"
        >
          <option value="">Todos los productos</option>
          {productos.map((p) => (
            <option key={p.id} value={p.id}>
              {p.nombre}
            </option>
          ))}
        </select>
      </div>

      <div className="overflow-auto rounded-2xl border border-slate-800">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-950">
            <tr className="text-left text-slate-300">
              <th className="p-3">Producto</th>
              <th className="p-3">Insumo</th>
              <th className="p-3">Cantidad</th>
              <th className="p-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {recetasFiltradas.map((r) => (
              <tr key={r.id} className="hover:bg-slate-950/40">
                <td className="p-3 font-semibold">
                  {r.producto_nombre ?? r.producto?.nombre ?? r.producto}
                </td>
                <td className="p-3">
                  {r.insumo_nombre ?? r.insumo?.nombre ?? r.insumo}
                </td>
                <td className="p-3">{r.cantidad}</td>
                <td className="p-3">
                  <div className="flex justify-end">
                    <button
                      onClick={() => eliminarReceta(r.id)}
                      className="px-3 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-xs font-semibold"
                    >
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}

            {recetasFiltradas.length === 0 && (
              <tr>
                <td className="p-4 text-slate-400" colSpan={4}>
                  No hay recetas registradas.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}