import { useEffect, useMemo, useState } from "react";
import api from "../api/client";
import { useNavigate } from "react-router-dom";

export default function TomarOrden() {
  const navigate = useNavigate();

  const [mesas, setMesas] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [mesaCodigo, setMesaCodigo] = useState("");
  const [carrito, setCarrito] = useState({}); // { productoId: {producto, cantidad} }
  const [nota, setNota] = useState("");
  const [loading, setLoading] = useState(true);

  const total = useMemo(() => {
    return Object.values(carrito).reduce((acc, item) => {
      const precio = Number(item.producto?.precio || 0);
      return acc + precio * item.cantidad;
    }, 0);
  }, [carrito]);

  const cargarMesas = async () => {
    const res = await api.get("/mesas/"); // CRUD admin: requiere admin
    setMesas(res.data || []);
  };

  const cargarMenuMesa = async (codigo) => {
    const res = await api.get(`/mesa/${codigo}/menu/`);
    setCategorias(res.data?.categorias || []);
  };

  useEffect(() => {
    (async () => {
      try {
        await cargarMesas();
      } catch (e) {
        console.error(e);
        alert("No se pudieron cargar mesas (¿estás logueado como admin?).");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const seleccionarMesa = async (codigo) => {
    setMesaCodigo(codigo);
    setCarrito({});
    setNota("");
    try {
      await cargarMenuMesa(codigo);
    } catch (e) {
      console.error(e);
      alert("No se pudo cargar el menú de la mesa.");
    }
  };

  const addProducto = (producto) => {
    setCarrito((prev) => {
      const pid = producto.id;
      const actual = prev[pid]?.cantidad || 0;
      return {
        ...prev,
        [pid]: { producto, cantidad: actual + 1 },
      };
    });
  };

  const restProducto = (productoId) => {
    setCarrito((prev) => {
      const actual = prev[productoId]?.cantidad || 0;
      if (actual <= 1) {
        const copy = { ...prev };
        delete copy[productoId];
        return copy;
      }
      return { ...prev, [productoId]: { ...prev[productoId], cantidad: actual - 1 } };
    });
  };

  const enviarPedido = async () => {
    if (!mesaCodigo) return alert("Selecciona una mesa.");
    const items = Object.values(carrito).map((it) => ({
      producto_id: it.producto.id,
      cantidad: it.cantidad,
    }));
    if (items.length === 0) return alert("Agrega al menos un producto.");

    try {
      await api.post(`/mesa/${mesaCodigo}/pedido/`, {
        items,
        nota_cliente: nota,
      });
      alert("Pedido enviado a cocina ✅");
      setCarrito({});
      setNota("");
      navigate("/cocina"); // opcional: manda a cocina
    } catch (e) {
      console.error(e);
      alert("No se pudo enviar el pedido.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Cargando...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[0.25em]">HYPE</h1>
          <p className="text-xs text-slate-400 uppercase">Caja · Tomar orden</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => navigate("/panel/mesas")} className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm">
            Encargado
          </button>
          <button onClick={() => navigate("/caja")} className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm">
            Caja
          </button>
          <button onClick={() => navigate("/cocina")} className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm">
            Cocina
          </button>
        </div>
      </header>

      <div className="p-4 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Mesas */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <h2 className="font-bold mb-3">Selecciona mesa</h2>
          <div className="grid grid-cols-2 gap-2">
            {mesas.map((m) => (
              <button
                key={m.id}
                onClick={() => seleccionarMesa(m.codigo)}
                className={`p-3 rounded-xl border text-left ${
                  mesaCodigo === m.codigo
                    ? "border-indigo-500 bg-indigo-500/10"
                    : "border-slate-800 bg-slate-950/40 hover:bg-slate-800/40"
                }`}
              >
                <div className="text-xs text-slate-400">Mesa</div>
                <div className="font-bold">{m.nombre}</div>
              </button>
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-3">
            Nota: este listado viene de <code>/api/mesas/</code> (admin).
          </p>
        </div>

        {/* Menú */}
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <h2 className="font-bold mb-3">Menú</h2>

          {!mesaCodigo ? (
            <p className="text-slate-400">Selecciona una mesa para cargar su menú.</p>
          ) : (
            <div className="space-y-6">
              {categorias.map((cat) => (
                <div key={cat.id}>
                  <h3 className="text-lg font-bold mb-2 uppercase">{cat.nombre}</h3>
                  <div className="space-y-2">
                    {(cat.productos || []).map((p) => (
                      <button
                        key={p.id}
                        onClick={() => addProducto(p)}
                        className="w-full text-left p-4 rounded-xl border border-slate-800 bg-slate-950/40 hover:bg-slate-800/40 flex items-center justify-between"
                      >
                        <div>
                          <div className="font-semibold">{p.nombre}</div>
                          {p.descripcion ? (
                            <div className="text-xs text-slate-400">{p.descripcion}</div>
                          ) : null}
                        </div>
                        <div className="text-amber-300 font-bold">${p.precio}</div>
                      </button>
                    ))}
                    {(cat.productos || []).length === 0 ? (
                      <p className="text-sm text-slate-500">Sin productos en esta categoría.</p>
                    ) : null}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Carrito */}
        <div className="lg:col-span-3 bg-slate-900 border border-slate-800 rounded-2xl p-4">
          <h2 className="font-bold mb-3">Pedido</h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2 space-y-2">
              {Object.values(carrito).length === 0 ? (
                <p className="text-slate-400">Sin productos todavía.</p>
              ) : (
                Object.values(carrito).map((it) => (
                  <div key={it.producto.id} className="p-3 rounded-xl border border-slate-800 flex items-center justify-between">
                    <div>
                      <div className="font-semibold">{it.producto.nombre}</div>
                      <div className="text-xs text-slate-400">${it.producto.precio} c/u</div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => restProducto(it.producto.id)}
                        className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700"
                      >
                        -
                      </button>
                      <div className="w-8 text-center font-bold">{it.cantidad}</div>
                      <button
                        onClick={() => addProducto(it.producto)}
                        className="w-10 h-10 rounded-lg bg-slate-800 hover:bg-slate-700"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="space-y-3">
              <label className="text-sm text-slate-300">Nota</label>
              <textarea
                value={nota}
                onChange={(e) => setNota(e.target.value)}
                placeholder="Ej: Sin picante, sin cebolla..."
                className="w-full min-h-[110px] p-3 rounded-xl bg-slate-950/40 border border-slate-800 outline-none"
              />

              <div className="flex items-center justify-between">
                <div className="text-slate-400">Total</div>
                <div className="text-2xl font-extrabold text-amber-300">${total.toFixed(2)}</div>
              </div>

              <button
                onClick={enviarPedido}
                className="w-full px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 font-semibold"
              >
                Enviar a cocina
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
