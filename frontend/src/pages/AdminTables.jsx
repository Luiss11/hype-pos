import { useEffect, useState } from "react";
import api from "../api/client";

export default function AdminTables() {
  const [pedidos, setPedidos] = useState([]);
  const [loading, setLoading] = useState(true);

  

  // modal cobro
  const [mostrarPago, setMostrarPago] = useState(false);
  const [pedidoCobro, setPedidoCobro] = useState(null);
  const [showPago, setShowPago] = useState(false);
  const [pedidoPago, setPedidoPago] = useState(null);
  const [metodo, setMetodo] = useState("EFECTIVO");
  const [recibido, setRecibido] = useState("");
  



  const cargarPedidos = async (isFirstLoad = false) => {
    try {
      if (isFirstLoad) setLoading(true);
      const res = await api.get("/pedidos/pendientes/");
      setPedidos(res.data || []);
    } catch (error) {
      console.error(error);
      alert("Error cargando pedidos");
    } finally {
      if (isFirstLoad) setLoading(false);
    }
  };

  useEffect(() => {
    cargarPedidos(true);
    const timer = setInterval(() => cargarPedidos(false), 5000);
    return () => clearInterval(timer);
  }, []);

  const verComanda = async (id) => {
    try {
      const res = await api.get(`/pedidos/${id}/comanda/`);
      alert(res.data?.comanda || "Sin comanda");
    } catch (err) {
      console.error(err);
      alert("No se pudo obtener la comanda");
    }
  };

  const cambiarEstado = async (id, estado) => {
    try {
      await api.patch(`/pedidos/${id}/estado/`, { estado });
      await cargarPedidos(false);
    } catch (err) {
      console.error(err);
      const msg =
        err?.response?.data?.error ||
        "No se pudo cambiar el estado (revisa flujo permitido)";
      alert(msg);
    }
  };



  const abrirCobro = (pedido) => {
    setPedidoPago(pedido);
    setMetodo("EFECTIVO");
    setRecibido("");
    setShowPago(true);
  };

  const cobrarPedido = async () => {
    try {
      if (!pedidoPago) return;

      const payload = { metodo };

      if (metodo === "EFECTIVO") {
        payload.recibido = Number(recibido || 0);
      }

      await api.post(`/pedidos/${pedidoPago.id}/pagar/`, payload);
      setShowPago(false);
      setPedidoPago(null);

      await cargarPedidos(false);
      alert("Pago registrado ✅");
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.error || "No se pudo registrar el pago");
    }
  };


  const registrarPago = async () => {
    try {
      const payload =
        metodo === "EFECTIVO"
          ? { metodo, recibido: Number(recibido) }
          : { metodo };

      await api.post(`/pedidos/${pedidoPago.id}/pagar/`, payload);

      setShowPago(false);
      setPedidoPago(null);
      await cargarPedidos(false);
    } catch (err) {
      console.error(err);
      alert(err?.response?.data?.error || "Error al registrar pago");
    }
  };

  const accionesPorEstado = (estado) => {
    switch (estado) {
      case "PENDIENTE":
        return [{ label: "Aceptar", next: "EN_PREPARACION", color: "bg-green-600 hover:bg-green-700" }];
      case "EN_PREPARACION":
        return [{ label: "Marcar listo", next: "LISTO", color: "bg-yellow-500 hover:bg-yellow-600" }];
      case "LISTO":
        return [{ label: "Entregado", next: "ENTREGADO", color: "bg-blue-600 hover:bg-blue-700" }];
      default:
        return [];
    }
  };

  const badgeClass = (estado) => {
    switch (estado) {
      case "PENDIENTE":
        return "bg-amber-500/10 text-amber-400 border-amber-500/50";
      case "EN_PREPARACION":
        return "bg-blue-500/10 text-blue-400 border-blue-500/50";
      case "LISTO":
        return "bg-emerald-500/10 text-emerald-400 border-emerald-500/50";
      case "ENTREGADO":
        return "bg-purple-500/10 text-purple-400 border-purple-500/50";
      default:
        return "bg-slate-500/10 text-slate-300 border-slate-500/40";
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center">
        <p className="text-white">Cargando pedidos...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-white">
      <header className="p-4 border-b border-slate-800 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-extrabold tracking-[0.25em]">HYPE</h1>
          <p className="text-xs text-slate-400 uppercase">Panel del encargado</p>
        </div>
        <div className="text-right text-xs text-slate-400">
          <p>Pedidos activos: {pedidos.length}</p>
        </div>
      </header>

      <main className="p-4 max-w-4xl mx-auto space-y-4">
        {pedidos.length === 0 && (
          <p className="text-sm text-slate-400">No hay pedidos pendientes.</p>
        )}

        {pedidos.map((pedido) => {
          const acciones = accionesPorEstado(pedido.estado);
          const lineas = pedido.lineas || [];

          return (
            <div
              key={pedido.id}
              className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-3"
            >
              <div className="flex justify-between items-start gap-3">
                <div>
                  <p className="text-xs text-slate-400 uppercase">Mesa</p>
                  <p className="text-lg font-bold">#{pedido?.mesa?.nombre}</p>

                  {pedido.nota_cliente && (
                    <p className="text-xs text-slate-400 mt-1">
                      Nota: <span className="text-slate-300">{pedido.nota_cliente}</span>
                    </p>
                  )}
                </div>

                <span
                  className={`px-3 py-1 text-xs rounded-full border ${badgeClass(
                    pedido.estado
                  )}`}
                >
                  {pedido.estado}
                </span>
              </div>

              <div className="text-sm text-slate-300 space-y-1">
                {lineas.map((l) => (
                  <p key={l.id}>
                    {l.cantidad} x {l.producto?.nombre}
                  </p>
                ))}
              </div>

              <div className="flex justify-between items-center pt-2 border-t border-slate-800 gap-3">
                <p className="font-bold text-lg">${pedido.total}</p>

                <div className="flex gap-2 flex-wrap justify-end">
                  <button
                    onClick={() => verComanda(pedido.id)}
                    className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-sm"
                  >
                    Ver comanda
                  </button>
                     {pedido.estado === "ENTREGADO" && (
  <button
    onClick={() => {
      setPedidoCobro(pedido);
      setMostrarPago(true);
    }}
    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-sm font-semibold"
  >
    💰 Cobrar
  </button>
)}

                  {acciones.map((a) => (
                    <button
                      key={a.next}
                      onClick={() => cambiarEstado(pedido.id, a.next)}
                      className={`px-4 py-2 rounded-lg text-sm font-semibold ${a.color}`}
                    >
                      {a.label}
                    </button>
                  ))}

                  {pedido.estado === "ENTREGADO" && (
                    <button
                      onClick={() => abrirCobro(pedido)}
                      className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-sm font-bold"
                    >
                      Cobrar
                    </button>
                    
                  )}
                </div>
              </div>
              {mostrarPago && pedidoCobro && (
  <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
    <div className="bg-slate-900 p-6 rounded-2xl w-full max-w-sm space-y-4 border border-slate-800">
      <h2 className="text-xl font-bold">Cobrar pedido #{pedidoCobro.id}</h2>
      <p className="text-sm text-slate-400">Total: ${pedidoCobro.total}</p>

      <select
        value={metodo}
        onChange={(e) => setMetodo(e.target.value)}
        className="w-full bg-slate-800 p-2 rounded-lg"
      >
        <option value="EFECTIVO">Efectivo</option>
        <option value="TARJETA">Tarjeta</option>
        <option value="TRANSFERENCIA">Transferencia</option>
      </select>

      {metodo === "EFECTIVO" && (
        <input
          type="number"
          placeholder="Recibido"
          value={recibido}
          onChange={(e) => setRecibido(e.target.value)}
          className="w-full bg-slate-800 p-2 rounded-lg"
        />
      )}

      <div className="flex gap-2">
        <button
          onClick={cobrarPedido}
          className="flex-1 bg-emerald-600 hover:bg-emerald-700 py-2 rounded-lg font-bold"
        >
          Confirmar pago
        </button>
        <button
          onClick={() => setMostrarPago(false)}
          className="flex-1 bg-slate-700 hover:bg-slate-600 py-2 rounded-lg"
        >
          Cancelar
        </button>
      </div>
    </div>
  </div>
)}

            </div>
          );
        })}
      </main>

      {/* MODAL COBRO */}
      {showPago && pedidoPago && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50">
          <div className="bg-slate-900 p-6 rounded-xl w-full max-w-sm border border-slate-700 space-y-4">
            <h3 className="text-lg font-bold">Cobrar pedido #{pedidoPago.id}</h3>
            <p className="text-sm text-slate-400">Total: ${pedidoPago.total}</p>

            <select
              value={metodo}
              onChange={(e) => setMetodo(e.target.value)}
              className="w-full bg-slate-800 p-2 rounded"
            >
              <option value="EFECTIVO">Efectivo</option>
              <option value="TARJETA">Tarjeta</option>
              <option value="TRANSFERENCIA">Transferencia</option>
            </select>

            {metodo === "EFECTIVO" && (
              <input
                type="number"
                placeholder="Recibido"
                value={recibido}
                onChange={(e) => setRecibido(e.target.value)}
                className="w-full bg-slate-800 p-2 rounded"
              />
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setShowPago(false)}
                className="px-4 py-2 bg-slate-700 rounded"
              >
                Cancelar
              </button>
              <button
                onClick={registrarPago}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 rounded font-bold"
              >
                Registrar pago
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
