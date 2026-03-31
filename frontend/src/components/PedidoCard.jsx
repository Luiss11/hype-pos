export default function PedidoCard({ pedido, onVerComanda, onCambiarEstado }) {
  const estado = pedido.estado;

  const botones = () => {
    if (estado === "PENDIENTE") {
      return (
        <button
          onClick={() => onCambiarEstado(pedido.id, "EN_PREPARACION")}
          className="px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-xs font-semibold"
        >
          Pasar a preparación
        </button>
      );
    }
    if (estado === "EN_PREPARACION") {
      return (
        <button
          onClick={() => onCambiarEstado(pedido.id, "LISTO")}
          className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-xs font-semibold"
        >
          Marcar listo
        </button>
      );
    }
    if (estado === "LISTO") {
      return (
        <button
          onClick={() => onCambiarEstado(pedido.id, "ENTREGADO")}
          className="px-3 py-2 rounded-lg bg-sky-600 hover:bg-sky-700 text-xs font-semibold"
        >
          Marcar entregado
        </button>
      );
    }
    if (estado === "ENTREGADO") {
      return (
        <button
          onClick={() => onCambiarEstado(pedido.id, "CERRADO")}
          className="px-3 py-2 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-semibold"
        >
          Cerrar pedido
        </button>
      );
    }
    return null;
  };

  return (
    <div className="bg-slate-900 rounded-2xl p-4 border border-slate-800 space-y-3">
      <div className="flex justify-between items-start">
        <div>
          <p className="text-xs text-slate-400 uppercase">Mesa</p>
          <p className="text-lg font-bold">#{pedido.mesa.nombre}</p>
          <p className="text-[11px] text-slate-500 mt-1">
            Pedido #{pedido.id}
          </p>
        </div>

        <span className="px-3 py-1 text-xs rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/50">
          {pedido.estado}
        </span>
      </div>

      <div className="text-sm text-slate-300 space-y-1">
        {pedido.lineas.map((l) => (
          <p key={l.id}>
            {l.cantidad} x {l.producto.nombre}
          </p>
        ))}
        {pedido.nota_cliente ? (
          <p className="text-xs text-slate-400 mt-2">Nota: {pedido.nota_cliente}</p>
        ) : null}
      </div>

      <div className="flex justify-between items-center pt-2 border-t border-slate-800">
        <p className="font-bold text-lg">${pedido.total}</p>

        <div className="flex gap-2">
          <button
            onClick={() => onVerComanda(pedido.id)}
            className="px-3 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-xs font-semibold"
          >
            Ver comanda
          </button>

          {botones()}
        </div>
      </div>
    </div>
  );
}
