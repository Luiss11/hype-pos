from django.contrib import admin
from .models import (
    Mesa,
    CategoriaProducto,
    Producto,
    Pedido,
    LineaPedido,
    Pago,
    Insumo,
    RecetaItem,
    MovimientoInventario,
)

@admin.register(Mesa)
class MesaAdmin(admin.ModelAdmin):
    list_display = ("id", "nombre", "codigo", "activa")
    readonly_fields = ("codigo",)

admin.site.register(CategoriaProducto)
admin.site.register(Producto)
admin.site.register(Pedido)
admin.site.register(LineaPedido)
admin.site.register(Pago)
admin.site.register(Insumo)
admin.site.register(RecetaItem)
admin.site.register(MovimientoInventario)