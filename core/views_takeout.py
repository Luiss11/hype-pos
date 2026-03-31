# core/views_takeout.py
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import AllowAny
from django.shortcuts import get_object_or_404
from django.utils import timezone

from .models import Pedido, Producto, LineaPedido
from .serializers import PedidoSerializer, CrearPedidoParaLlevarSerializer

class CrearPedidoParaLlevarView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = CrearPedidoParaLlevarSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        cliente_nombre = serializer.validated_data["cliente_nombre"]
        cliente_telefono = serializer.validated_data["cliente_telefono"]
        hora_recogida = serializer.validated_data.get("hora_recogida")
        nota = serializer.validated_data.get("nota_cliente", "")
        items = serializer.validated_data["items"]

        pedido = Pedido.objects.create(
            tipo="PARA_LLEVAR",
            mesa=None,
            cliente_nombre=cliente_nombre,
            cliente_telefono=cliente_telefono,
            hora_recogida=hora_recogida,
            nota_cliente=nota,
            estado="PENDIENTE",
        )

        for item in items:
            producto = get_object_or_404(Producto, id=item["producto_id"], disponible=True)
            LineaPedido.objects.create(
                pedido=pedido,
                producto=producto,
                cantidad=int(item["cantidad"]),
                precio_unitario=producto.precio,
            )

        pedido = Pedido.objects.get(id=pedido.id)
        return Response(PedidoSerializer(pedido).data, status=status.HTTP_201_CREATED)
