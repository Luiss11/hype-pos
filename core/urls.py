from django.urls import path, include
from rest_framework.routers import DefaultRouter

from .views_caja import CorteCajaView
from .views_inventario import (
    MesaViewSet,
    CategoriaViewSet,
    ProductoViewSet,
    InsumoViewSet,
    RecetaItemViewSet,
    MovimientoInventarioViewSet,
)
from .views_public import PublicMenuView
from .views_takeout import CrearPedidoParaLlevarView

from .views import (
    MenuMesaView,
    CrearPedidoMesaView,
    PedidosPendientesView,
    CambiarEstadoPedidoView,
    ComandaPedidoView,
    RegistrarPagoView,
    PedidosCocinaView,
    VentasHoyView,
    CorteCajaHoyView,
)

router = DefaultRouter()
router.register(r"mesas", MesaViewSet, basename="mesas")
router.register(r"categorias", CategoriaViewSet, basename="categorias")
router.register(r"productos", ProductoViewSet, basename="productos")
router.register(r"insumos", InsumoViewSet, basename="insumos")
router.register(r"recetas", RecetaItemViewSet, basename="recetas")
router.register(r"movimientos", MovimientoInventarioViewSet, basename="movimientos")

urlpatterns = [
    path("", include(router.urls)),

    path("public/menu/", PublicMenuView.as_view(), name="public-menu"),
    path("public/pedidos/para-llevar/", CrearPedidoParaLlevarView.as_view(), name="pedido-para-llevar"),

    path("mesa/<uuid:codigo>/menu/", MenuMesaView.as_view(), name="menu-mesa"),
    path("mesa/<uuid:codigo>/pedido/", CrearPedidoMesaView.as_view(), name="crear-pedido-mesa"),

    path("pedidos/pendientes/", PedidosPendientesView.as_view(), name="pedidos-pendientes"),
    path("pedidos/cocina/", PedidosCocinaView.as_view(), name="pedidos-cocina"),
    path("pedidos/<int:pedido_id>/estado/", CambiarEstadoPedidoView.as_view(), name="pedido-estado"),
    path("pedidos/<int:pedido_id>/comanda/", ComandaPedidoView.as_view(), name="pedido-comanda"),
    path("pedidos/<int:pedido_id>/pagar/", RegistrarPagoView.as_view(), name="pedido-pagar"),

    path("ventas/hoy/", VentasHoyView.as_view(), name="ventas-hoy"),
    path("corte/hoy/", CorteCajaHoyView.as_view(), name="corte-hoy"),
    path("caja/corte/", CorteCajaView.as_view(), name="corte-caja"),
]