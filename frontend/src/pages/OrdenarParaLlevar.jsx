import { useEffect, useMemo, useState } from "react";
import api from "../api/client";

export default function OrdenarParaLlevar() {
  const [categorias, setCategorias] = useState([]);
  const [carrito, setCarrito] = useState([]); // {producto, cantidad}
  const [loading, setLoading] = useState(true);

  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [hora, setHora] = useState(""); // input datetime-local
  const [nota, setNota] = useState("");

  const total = useMemo(() => {
    return carrito.reduce((acc, item) => acc + Number(item.producto.precio) * item.cantidad, 0);
  }, [carrito]);

  const cargarMenu = async () => {
    try {
      setLoading(true);
      const res = await api.get("/public/menu/");
      setCategorias(res.data?.categorias || []);
    } catch (e) {
      console.error(e);
      alert("No se pudo cargar el menú");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarMenu();
  }, []);

  const addProducto = (p) => {
    setCarrito((prev) => {
      const idx = prev.findIndex((x) => x.producto.id === p.id);
      if (idx >= 0) {
        const copy = [...prev];
        copy[idx] = { ...copy[idx], cantidad: copy[idx].cantidad + 1 };
        return copy;
      }
      return [...prev, { producto: p, cantidad: 1 }];
    });
  };

  const decProducto = (p) => {
    setCarrito((prev) => {
      const idx = prev.findIndex((x) => x.producto.id === p.id);
      if (idx < 0) return prev;
      const copy = [...prev];
      const nextQty = copy[idx].cantidad - 1;
      if (nextQty <= 0) return copy.filter((x) => x.producto.id !== p.id);
      copy[idx] = { ...copy[idx], cantidad: nextQty };
      return copy;
    });
  };

  const enviarPedido = async () => {
    if (!nombre.trim() || !telefono.trim()) {
      alert("Falta nombre y teléfono");
      return;
    }
    if (carrito.length === 0) {
      alert("Carrito vacío");
      return;
    }

    const payload = {
      cliente_nombre: nombre,
      cliente_telefono: telefono,
      nota_cliente: nota || "",
      items: carrito.map((x) => ({ producto_id: x.producto.id, cantidad: x.cantidad })),
    };

    if (hora) {
      // datetime-local -> ISO (sin tz). Mejor mandarlo como ISO local:
      payload.hora_recogida = new Date(hora).toISOString();
    }

    try {
      const res = await api.post("/public/pedidos/para-llevar/", payload);
      alert(`Pedido enviado ✅ #${res.data?.id}`);
      setCarrito([]);
      setNota("");
      setHora("");
    } catch (e) {
      console.error(e);
      alert(e?.response?.data?.error || "No se pudo enviar el pedido");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 text-white flex items-center justify-center">
        Cargando menú...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="p-4 border-b border-slate-800">
        <div className="max-w-5xl mx-auto flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-extrabold tracking-[0.25em]">HYPE</h1>
            <p className="text-xs text-slate-400 uppercase">Pedido para llevar</p>
          </div>
          <div className="text-right">
            <p className="text-xs text-slate-400">Total</p>
            <p className="text-xl font-bold">${total.toFixed(2)}</p>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto p-4 grid grid-cols-1 md:grid-cols-[1fr_320px] gap-4">
        {/* Menú */}
        <section className="space-y-4">
          {categorias.map((cat) => (
            <div key={cat.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-4">
              <h2 className="text-lg font-bold">{cat.nombre}</h2>
              <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(cat.productos || []).filter(p => p.disponible !== false).map((p) => (
                  <button
                    key={p.id}
                    onClick={() => addProducto(p)}
                    className="text-left p-3 rounded-xl border border-slate-800 bg-slate-950 hover:bg-slate-900 transition"
                  >
                    <div className="flex justify-between items-start gap-3">
                      <div>
                        <p className="font-semibold">{p.nombre}</p>
                        {p.descripcion ? <p className="text-xs text-slate-400 mt-1">{p.descripcion}</p> : null}
                      </div>
                      <p className="font-bold">${Number(p.precio).toFixed(2)}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </section>

        {/* Checkout */}
        <aside className="bg-slate-900 border border-slate-800 rounded-2xl p-4 space-y-3 h-fit sticky top-4">
          <h3 className="font-bold">Tu pedido</h3>

          <div className="space-y-2">
            {carrito.length === 0 ? (
              <p className="text-sm text-slate-400">Agrega productos del menú.</p>
            ) : (
              carrito.map((it) => (
                <div key={it.producto.id} className="flex justify-between items-center gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold truncate">{it.producto.nombre}</p>
                    <p className="text-xs text-slate-400">${Number(it.producto.precio).toFixed(2)} c/u</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button onClick={() => decProducto(it.producto)} className="px-2 py-1 rounded-lg bg-slate-800">-</button>
                    <span className="w-6 text-center">{it.cantidad}</span>
                    <button onClick={() => addProducto(it.producto)} className="px-2 py-1 rounded-lg bg-slate-800">+</button>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="pt-3 border-t border-slate-800 space-y-2">
            <input
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 outline-none"
              placeholder="Nombre"
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
            />
            <input
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 outline-none"
              placeholder="Teléfono"
              value={telefono}
              onChange={(e) => setTelefono(e.target.value)}
            />
            <input
              type="datetime-local"
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 outline-none"
              value={hora}
              onChange={(e) => setHora(e.target.value)}
            />
            <textarea
              className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-800 outline-none"
              placeholder="Comentarios (opcional)"
              rows={3}
              value={nota}
              onChange={(e) => setNota(e.target.value)}
            />

            <button
              onClick={enviarPedido}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 font-bold"
            >
              Enviar pedido
            </button>

            <p className="text-xs text-slate-400">
              Al enviar, el pedido debe imprimirse automáticamente en cocina (con print-server).
            </p>
          </div>
        </aside>
      </main>
    </div>
  );
}
