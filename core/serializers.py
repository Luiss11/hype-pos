from rest_framework import serializers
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

# -----------------------------
# CATÁLOGO / MENÚ
# -----------------------------
class ProductoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Producto
        fields = ["id", "nombre", "descripcion", "precio", "disponible", "imagen", "categoria"]


class CategoriaProductoConProductosSerializer(serializers.ModelSerializer):
    productos = ProductoSerializer(many=True, read_only=True)

    class Meta:
        model = CategoriaProducto
        fields = ["id", "nombre", "orden", "productos"]


class MesaSerializer(serializers.ModelSerializer):
    class Meta:
        model = Mesa
        fields = ["id", "nombre", "codigo", "activa"]


# -----------------------------
# PEDIDOS
# -----------------------------
class LineaPedidoSerializer(serializers.ModelSerializer):
    producto = ProductoSerializer(read_only=True)
    subtotal = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    class Meta:
        model = LineaPedido
        fields = ["id", "producto", "cantidad", "precio_unitario", "subtotal"]


class PagoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Pago
        fields = ["id", "metodo", "total", "recibido", "cambio", "pagado_en"]


class PedidoSerializer(serializers.ModelSerializer):
    mesa = MesaSerializer(read_only=True)
    lineas = LineaPedidoSerializer(many=True, read_only=True)
    total = serializers.DecimalField(max_digits=10, decimal_places=2, read_only=True)

    # mostrar pago si existe (one-to-one)
    pago = PagoSerializer(read_only=True)

    class Meta:
        model = Pedido
        fields = [
            "id",
            "tipo",
            "mesa",
            "cliente_nombre",
            "cliente_telefono",
            "hora_recogida",
            "creado_en",
            "estado",
            "nota_cliente",
            "inventario_descontado",
            "lineas",
            "total",
            "pago",
        ]


class LineaPedidoCreateSerializer(serializers.Serializer):
    producto_id = serializers.IntegerField()
    cantidad = serializers.IntegerField(min_value=1)


class CrearPedidoMesaSerializer(serializers.Serializer):
    """
    POST /api/mesa/<uuid:codigo>/pedido/
    """
    items = LineaPedidoCreateSerializer(many=True)
    nota_cliente = serializers.CharField(allow_blank=True, required=False, default="")

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError("Debes enviar al menos un producto.")
        return value


class CrearPedidoParaLlevarSerializer(serializers.Serializer):
    """
    POST /api/pedidos/para-llevar/
    (cuando lo agregues)
    """
    cliente_nombre = serializers.CharField(max_length=120)
    cliente_telefono = serializers.CharField(max_length=30)
    hora_recogida = serializers.DateTimeField(required=False, allow_null=True)
    nota_cliente = serializers.CharField(required=False, allow_blank=True, default="")
    items = LineaPedidoCreateSerializer(many=True)

    def validate_items(self, value):
        if not value:
            raise serializers.ValidationError("Debes enviar al menos un producto.")
        return value


class CambiarEstadoPedidoSerializer(serializers.Serializer):
    estado = serializers.ChoiceField(choices=[e[0] for e in Pedido.ESTADOS])


class RegistrarPagoSerializer(serializers.Serializer):
    metodo = serializers.ChoiceField(choices=[m[0] for m in Pago.METODOS])
    recibido = serializers.DecimalField(max_digits=10, decimal_places=2, required=False)


# -----------------------------
# CRUD ADMIN (Catálogo)
# -----------------------------
class MesaCrudSerializer(serializers.ModelSerializer):
    class Meta:
        model = Mesa
        fields = ["id", "nombre", "codigo", "activa"]


class CategoriaCrudSerializer(serializers.ModelSerializer):
    class Meta:
        model = CategoriaProducto
        fields = ["id", "nombre", "orden"]


class ProductoCrudSerializer(serializers.ModelSerializer):
    class Meta:
        model = Producto
        fields = ["id", "categoria", "nombre", "descripcion", "precio", "disponible", "imagen"]


# -----------------------------
# INVENTARIO
# -----------------------------
class InsumoSerializer(serializers.ModelSerializer):
    class Meta:
        model = Insumo
        fields = ["id", "nombre", "stock_actual", "stock_minimo", "costo_unitario", "activo"]


class RecetaItemSerializer(serializers.ModelSerializer):
    producto_nombre = serializers.CharField(source="producto.nombre", read_only=True)
    insumo_nombre = serializers.CharField(source="insumo.nombre", read_only=True)

    producto_id = serializers.PrimaryKeyRelatedField(
        source="producto",
        queryset=Producto.objects.all(),
        write_only=True
    )
    insumo_id = serializers.PrimaryKeyRelatedField(
        source="insumo",
        queryset=Insumo.objects.all(),
        write_only=True
    )

    class Meta:
        model = RecetaItem
        fields = [
            "id",
            "producto",
            "producto_nombre",
            "insumo",
            "insumo_nombre",
            "producto_id",
            "insumo_id",
            "cantidad",
        ]
        validators = []


class MovimientoInventarioSerializer(serializers.ModelSerializer):
    insumo_nombre = serializers.CharField(source="insumo.nombre", read_only=True)

    class Meta:
        model = MovimientoInventario
        fields = ["id", "insumo", "insumo_nombre", "tipo", "cantidad", "motivo", "pedido", "creado_en"]
