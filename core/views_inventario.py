from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import Producto, Insumo, RecetaItem, Mesa, CategoriaProducto
from .serializers import (
    ProductoCrudSerializer,
    InsumoSerializer,
    RecetaItemSerializer,
    MesaCrudSerializer,
    CategoriaCrudSerializer,
)

class ProductoViewSet(viewsets.ModelViewSet):
    queryset = Producto.objects.select_related("categoria").all().order_by("id")
    serializer_class = ProductoCrudSerializer
    permission_classes = [IsAuthenticated]

class InsumoViewSet(viewsets.ModelViewSet):
    queryset = Insumo.objects.all().order_by("id")
    serializer_class = InsumoSerializer
    permission_classes = [IsAuthenticated]

class RecetaItemViewSet(viewsets.ModelViewSet):
    queryset = RecetaItem.objects.select_related("producto", "insumo").all().order_by("id")
    serializer_class = RecetaItemSerializer
    permission_classes = [IsAuthenticated]

class MesaViewSet(viewsets.ModelViewSet):
    queryset = Mesa.objects.all().order_by("id")
    serializer_class = MesaCrudSerializer
    permission_classes = [IsAuthenticated]

class CategoriaViewSet(viewsets.ModelViewSet):
    queryset = CategoriaProducto.objects.all().order_by("orden", "nombre")
    serializer_class = CategoriaCrudSerializer
    permission_classes = [IsAuthenticated]

from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated
from .models import MovimientoInventario
from .serializers import MovimientoInventarioSerializer

class MovimientoInventarioViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = MovimientoInventario.objects.select_related("insumo", "pedido").all().order_by("-creado_en")
    serializer_class = MovimientoInventarioSerializer
    permission_classes = [IsAuthenticated]