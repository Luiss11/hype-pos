from decimal import Decimal
from django.shortcuts import get_object_or_404
from django.utils import timezone
from django.db.models import Sum

from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status, generics

from .models import Mesa, CategoriaProducto, Producto, Pedido, LineaPedido, Pago
from .serializers import (
    MesaSerializer,
    CategoriaProductoConProductosSerializer,
    PedidoSerializer,
    CrearPedidoMesaSerializer,
    CambiarEstadoPedidoSerializer,
    RegistrarPagoSerializer,
    PagoSerializer,
)

# -----------------------------
# CLIENTE (QR)
# -----------------------------

class MenuMesaView(APIView):
    def get(self, request, codigo):
        mesa = get_object_or_404(Mesa, codigo=codigo, activa=True)
        categorias = CategoriaProducto.objects.all().prefetch_related("productos")

        return Response({
            "mesa": MesaSerializer(mesa).data,
            "categorias": CategoriaProductoConProductosSerializer(categorias, many=True).data
        })


class CrearPedidoMesaView(APIView):
    def post(self, request, codigo):
        mesa = get_object_or_404(Mesa, codigo=codigo, activa=True)

        serializer = CrearPedidoMesaSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        items = serializer.validated_data["items"]
        nota_cliente = serializer.validated_data.get("nota_cliente", "")

        pedido = Pedido.objects.create(
            mesa=mesa,
            nota_cliente=nota_cliente,
            estado="PENDIENTE",
        )

        for item in items:
            producto = get_object_or_404(Producto, id=item["producto_id"], disponible=True)
            LineaPedido.objects.create(
                pedido=pedido,
                producto=producto,
                cantidad=item["cantidad"],
                precio_unitario=producto.precio,
            )

        pedido = Pedido.objects.get(id=pedido.id)
        return Response(PedidoSerializer(pedido).data, status=status.HTTP_201_CREATED)


# -----------------------------
# PANEL / PEDIDOS
# -----------------------------

class PedidosPendientesView(generics.ListAPIView):
    serializer_class = PedidoSerializer

    def get_queryset(self):
        estados = ["PENDIENTE", "EN_PREPARACION", "LISTO", "ENTREGADO"]
        return Pedido.objects.filter(estado__in=estados).order_by("-creado_en")


TRANSICIONES = {
    "PENDIENTE": ["EN_PREPARACION", "CERRADO"],
    "EN_PREPARACION": ["LISTO", "CERRADO"],
    "LISTO": ["ENTREGADO", "CERRADO"],
    "ENTREGADO": ["CERRADO"],
    "CERRADO": [],
}


class CambiarEstadoPedidoView(APIView):
    def patch(self, request, pedido_id):
        pedido = get_object_or_404(Pedido, id=pedido_id)

        serializer = CambiarEstadoPedidoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        nuevo_estado = serializer.validated_data["estado"]
        permitido = TRANSICIONES.get(pedido.estado, [])

        if nuevo_estado not in permitido:
            return Response({
                "error": "Transición no permitida",
                "estado_actual": pedido.estado,
                "estado_solicitado": nuevo_estado,
                "permitidos": permitido,
            }, status=status.HTTP_400_BAD_REQUEST)

        pedido.estado = nuevo_estado
        pedido.save(update_fields=["estado"])
        return Response(PedidoSerializer(pedido).data, status=status.HTTP_200_OK)


class ComandaPedidoView(APIView):
    def get(self, request, pedido_id):
        pedido = get_object_or_404(Pedido, id=pedido_id)
        fecha = timezone.localtime(pedido.creado_en).strftime("%d/%m/%Y %H:%M")

        lineas_txt = []
        for l in pedido.lineas.select_related("producto").all():
            lineas_txt.append(f"{l.cantidad} x {l.producto.nombre}")

        texto = (
            "=== COMANDA HYPE ===\n"
            f"Pedido: #{pedido.id}\n"
            f"Mesa: {pedido.mesa.nombre}\n"
            f"Estado: {pedido.estado}\n"
            f"Fecha: {fecha}\n"
            "---------------------\n"
            + "\n".join(lineas_txt) + "\n"
            "---------------------\n"
            f"NOTA: {pedido.nota_cliente or '-'}\n"
            "---------------------\n"
            f"TOTAL: ${pedido.total}\n"
            "=== FIN ==="
        )

        return Response({"comanda": texto}, status=status.HTTP_200_OK)


class RegistrarPagoView(APIView):
    def post(self, request, pedido_id):
        pedido = get_object_or_404(Pedido, id=pedido_id)

        if Pago.objects.filter(pedido=pedido).exists():
            return Response({"error": "Este pedido ya está pagado."}, status=status.HTTP_400_BAD_REQUEST)

        serializer = RegistrarPagoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        metodo = serializer.validated_data["metodo"]
        recibido = serializer.validated_data.get("recibido", Decimal("0.00"))

        total = Decimal(str(pedido.total))
        cambio = Decimal("0.00")

        if metodo == "EFECTIVO":
            if recibido < total:
                return Response({"error": "Efectivo insuficiente."}, status=status.HTTP_400_BAD_REQUEST)
            cambio = recibido - total
        else:
            recibido = total
            cambio = Decimal("0.00")

        pago = Pago.objects.create(
            pedido=pedido,
            metodo=metodo,
            total=total,
            recibido=recibido,
            cambio=cambio
        )

        pedido.estado = "CERRADO"
        pedido.save(update_fields=["estado"])

        return Response({
            "pedido": PedidoSerializer(pedido).data,
            "pago": PagoSerializer(pago).data
        }, status=status.HTTP_201_CREATED)


class VentasHoyView(APIView):
    def get(self, request):
        hoy = timezone.localdate()
        qs = Pedido.objects.filter(estado="CERRADO", creado_en__date=hoy).order_by("-creado_en")
        return Response(PedidoSerializer(qs, many=True).data, status=status.HTTP_200_OK)


class CorteCajaHoyView(APIView):
    def get(self, request):
        hoy = timezone.localdate()

        pagos_hoy = Pago.objects.filter(pedido__estado="CERRADO", pedido__creado_en__date=hoy)

        total = pagos_hoy.aggregate(s=Sum("total"))["s"] or Decimal("0.00")
        efectivo = pagos_hoy.filter(metodo="EFECTIVO").aggregate(s=Sum("total"))["s"] or Decimal("0.00")
        tarjeta = pagos_hoy.filter(metodo="TARJETA").aggregate(s=Sum("total"))["s"] or Decimal("0.00")
        transferencia = pagos_hoy.filter(metodo="TRANSFERENCIA").aggregate(s=Sum("total"))["s"] or Decimal("0.00")

        return Response({
            "fecha": str(hoy),
            "total": str(total),
            "por_metodo": {
                "EFECTIVO": str(efectivo),
                "TARJETA": str(tarjeta),
                "TRANSFERENCIA": str(transferencia),
            },
            "conteo_pagos": pagos_hoy.count()
        }, status=status.HTTP_200_OK)


class PedidosCocinaView(generics.ListAPIView):
    serializer_class = PedidoSerializer

    def get_queryset(self):
        estados = ["PENDIENTE", "EN_PREPARACION"]
        return Pedido.objects.filter(estado__in=estados).order_by("creado_en")