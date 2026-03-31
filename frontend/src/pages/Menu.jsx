import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import api from "../api/client";

export default function Menu() {
  const { codigo } = useParams(); // viene de /mesa/:codigo
  const [mesa, setMesa] = useState(null);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);

  // carrito: { [productoId]: { producto, cantidad } }
  const [carrito, setCarrito] = useState({});
  const [nota, setNota] = useState("");
  const [enviando, setEnviando] = useState(false);

  const total = useMemo(() => {
    return Object.values(carrito).reduce((acc, item) => {
      const precio = Number(item.producto.precio || 0);
      return acc + precio * item.cantidad;
    }, 0);
  }, [carrito]);

  const itemsParaEnviar = useMemo(() => {
    return Object.values(carrito).map((item) => ({
      producto_id: item.producto.id,
      cantidad: item.cantidad,
    }));
  }, [carrito]);

  const cargarMenu = async () => {
    try {
      const res = await api.get(`/mesa/${codigo}/menu/`);
      setMesa(res.data.mesa);
      setCategorias(res.data.categorias || []);
    } catch (err) {
      console.error(err);
      alert("No se pudo cargar el menú de esta mesa");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarMenu();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codigo]);

  const agregarProducto = (p) => {
    setCarrito((prev) => {
      const actual = prev[p.id];
      const cantidad = actual ? actual.cantidad + 1 : 1;
      return { ...prev, [p.id]: { producto: p, cantidad } };
    });
  };

  const quitarProducto = (productoId) => {
    setCarrito((prev) => {
      const actual = prev[productoId];
      if (!actual) return prev;

      const nuevaCantidad = actual.cantidad - 1;
      if (nuevaCantidad <= 0) {
        const copy = { ...prev };
        delete copy[productoId];
        return copy;
      }
      return { ...prev, [productoId]: { ...actual, cantidad: nuevaCantidad } };
    });
  };

  const vaciarCarrito = () => {
    setCarrito({});
    setNota("");
  };

  const enviarPedido = async () => {
    if (itemsParaEnviar.length === 0) {
      alert("Agrega al menos un producto al carrito.");
      return;
    }

    setEnviando(true);
    try {
      await api.post(`/mesa/${codigo}/pedido/`, {
        items: itemsParaEnviar,
        nota_cliente: nota,
      });

      alert("✅ Pedido enviado. ¡Gracias!");
      vaciarCarrito();
    } catch (err) {
      console.error(err);
      alert("No se pudo enviar el pedido. Revisa el backend.");
    } finally {
      setEnviando(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <p>Cargando menú…</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-black text-white">
      {/* Header */}
      <header className="p-4 border-b border-white/10 flex justify-between items-start">
        <div>
          <h1 className="text-3xl font-extrabold tracking-[0.35em]">HYPE</h1>
          <p className="text-xs text-white/60 uppercase">
            {categorias.map((c) => c.nombre).join(" · ")}
          </p>
        </div>

        <div className="text-right">
          <p className="text-xs text-white/60">Estás en la</p>
          <p className="text-xl font-bold text-yellow-400">
            Mesa {mesa?.nombre}
          </p>
        </div>
      </header>

      {/* Layout */}
      <div className="max-w-6xl mx-auto p-4 grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Menú */}
        <section className="lg:col-span-2 space-y-8">
          {categorias.map((cat) => (
            <div key={cat.id}>
              <h2 className="text-xl font-extrabold uppercase mb-2">
                {cat.nombre}
              </h2>

              {(!cat.productos || cat.productos.length === 0) && (
                <p className="text-sm text-white/40">
                  No hay productos disponibles en esta categoría todavía.
                </p>
              )}

              <div className="space-y-3">
                {cat.productos?.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => agregarProducto(p)}
                    className="w-full text-left bg-slate-900/70 hover:bg-slate-800 transition rounded-2xl p-4 border border-white/10 flex justify-between items-center"
                  >
                    <div>
                      <p className="font-bold text-lg">{p.nombre}</p>
                      {p.descripcion ? (
                        <p className="text-sm text-white/50">{p.descripcion}</p>
                      ) : null}
                      <p className="text-xs text-white/40 mt-1">
                        Toca para agregar
                      </p>
                    </div>

                    <div className="text-right">
                      <p className="text-yellow-400 font-extrabold text-lg">
                        ${Number(p.precio).toFixed(2)}
                      </p>
                      {carrito[p.id] ? (
                        <p className="text-xs text-white/70 mt-1">
                          En carrito: {carrito[p.id].cantidad}
                        </p>
                      ) : null}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>

        {/* Carrito */}
        <aside className="lg:col-span-1 bg-slate-950 border border-white/10 rounded-2xl p-4 h-fit sticky top-4">
          <h3 className="text-lg font-extrabold">Tu pedido</h3>
          <p className="text-xs text-white/50 mb-3">
            Mesa {mesa?.nombre} · {Object.keys(carrito).length} productos
          </p>

          {Object.keys(carrito).length === 0 ? (
            <p className="text-sm text-white/40">
              Aún no agregas nada. Toca un producto para agregarlo.
            </p>
          ) : (
            <div className="space-y-3">
              {Object.values(carrito).map((item) => (
                <div
                  key={item.producto.id}
                  className="border border-white/10 rounded-xl p-3 bg-slate-900/50"
                >
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="font-semibold">{item.producto.nombre}</p>
                      <p className="text-xs text-white/50">
                        ${Number(item.producto.precio).toFixed(2)} c/u
                      </p>
                    </div>

                    <p className="font-bold">
                      ${(Number(item.producto.precio) * item.cantidad).toFixed(2)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 mt-2">
                    <button
                      onClick={() => quitarProducto(item.producto.id)}
                      className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20"
                    >
                      −
                    </button>
                    <span className="text-sm">{item.cantidad}</span>
                    <button
                      onClick={() => agregarProducto(item.producto)}
                      className="px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))}

              <div className="mt-3">
                <label className="text-xs text-white/60">Nota (opcional)</label>
                <textarea
                  value={nota}
                  onChange={(e) => setNota(e.target.value)}
                  placeholder="Ej: Sin picante, sin cebolla..."
                  className="mt-1 w-full rounded-xl bg-black/40 border border-white/10 p-2 text-sm"
                  rows={3}
                />
              </div>

              <div className="flex justify-between items-center pt-3 border-t border-white/10">
                <p className="text-white/70">Total</p>
                <p className="text-xl font-extrabold text-yellow-400">
                  ${total.toFixed(2)}
                </p>
              </div>

              <button
                onClick={enviarPedido}
                disabled={enviando}
                className="w-full mt-2 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 font-bold"
              >
                {enviando ? "Enviando..." : "Enviar pedido"}
              </button>

              <button
                onClick={vaciarCarrito}
                className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/20 text-sm"
              >
                Vaciar carrito
              </button>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
