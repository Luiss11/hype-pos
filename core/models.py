from django.db import models
from django.utils import timezone
import uuid


# -----------------------------
# MESAS
# -----------------------------
class Mesa(models.Model):
    nombre = models.CharField(max_length=50)
    codigo = models.UUIDField(default=uuid.uuid4, unique=True, editable=False)
    activa = models.BooleanField(default=True)

    def __str__(self):
        return self.nombre


# -----------------------------
# CATEGORÍAS / PRODUCTOS
# -----------------------------
class CategoriaProducto(models.Model):
    nombre = models.CharField(max_length=100)
    orden = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ["orden", "nombre"]

    def __str__(self):
        return self.nombre


class Producto(models.Model):
    categoria = models.ForeignKey(
        CategoriaProducto,
        on_delete=models.CASCADE,
        related_name="productos"
    )
    nombre = models.CharField(max_length=150)
    descripcion = models.TextField(blank=True)
    precio = models.DecimalField(max_digits=10, decimal_places=2)
    disponible = models.BooleanField(default=True)
    imagen = models.URLField(blank=True)

    def __str__(self):
        return self.nombre


# -----------------------------
# INVENTARIO
# -----------------------------
class Insumo(models.Model):
    nombre = models.CharField(max_length=120, unique=True)
    stock_actual = models.PositiveIntegerField(default=0)   # piezas
    stock_minimo = models.PositiveIntegerField(default=0)
    costo_unitario = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    activo = models.BooleanField(default=True)

    def __str__(self):
        return f"{self.nombre} ({self.stock_actual} pz)"


class RecetaItem(models.Model):
    """
    Receta (BOM): cuántas piezas de un insumo consume 1 unidad de un producto
    """
    producto = models.ForeignKey(
        Producto,
        on_delete=models.CASCADE,
        related_name="receta_items"
    )
    insumo = models.ForeignKey(
        Insumo,
        on_delete=models.PROTECT,
        related_name="usos_en_recetas"
    )
    cantidad = models.PositiveIntegerField(default=1)  # piezas por producto

    class Meta:
        unique_together = ("producto", "insumo")

    def __str__(self):
        return f"{self.producto.nombre} usa {self.cantidad} pz de {self.insumo.nombre}"


# -----------------------------
# PEDIDOS
# -----------------------------
class Pedido(models.Model):
    TIPOS = [
        ("MESA", "Mesa"),
        ("PARA_LLEVAR", "Para llevar"),
    ]

    ESTADOS = [
        ("PENDIENTE", "Pendiente"),
        ("EN_PREPARACION", "En preparación"),
        ("LISTO", "Listo"),
        ("ENTREGADO", "Entregado"),
        ("CERRADO", "Cerrado"),
    ]

    tipo = models.CharField(max_length=20, choices=TIPOS, default="MESA")

    # Si es MESA, debe tener mesa
    mesa = models.ForeignKey(
        Mesa,
        null=True,
        blank=True,
        on_delete=models.PROTECT,
        related_name="pedidos"
    )

    # Si es PARA_LLEVAR, se llenan estos datos
    cliente_nombre = models.CharField(max_length=120, blank=True, default="")
    cliente_telefono = models.CharField(max_length=30, blank=True, default="")
    hora_recogida = models.DateTimeField(null=True, blank=True)

    creado_en = models.DateTimeField(auto_now_add=True)
    estado = models.CharField(max_length=20, choices=ESTADOS, default="PENDIENTE")
    nota_cliente = models.TextField(blank=True)

    # Para evitar descontar inventario 2 veces
    inventario_descontado = models.BooleanField(default=False)

    def __str__(self):
        if self.tipo == "MESA" and self.mesa:
            return f"Pedido #{self.id} - Mesa {self.mesa.nombre}"
        return f"Pedido #{self.id} - Para llevar"

    @property
    def total(self):
        return sum(linea.subtotal for linea in self.lineas.all())

    def clean(self):
        """
        Validación a nivel modelo para evitar pedidos inconsistentes.
        """
        if self.tipo == "MESA":
            # debe tener mesa
            if not self.mesa:
                raise ValueError("Un pedido tipo MESA debe tener mesa asignada.")
        elif self.tipo == "PARA_LLEVAR":
            # no debe traer mesa obligatoria (la dejamos null)
            # y debe traer datos mínimos
            if not self.cliente_nombre or not self.cliente_telefono:
                raise ValueError("Un pedido PARA_LLEVAR requiere cliente_nombre y cliente_telefono.")


class LineaPedido(models.Model):
    pedido = models.ForeignKey(Pedido, on_delete=models.CASCADE, related_name="lineas")
    producto = models.ForeignKey(Producto, on_delete=models.PROTECT)
    cantidad = models.PositiveIntegerField(default=1)
    precio_unitario = models.DecimalField(max_digits=10, decimal_places=2)

    @property
    def subtotal(self):
        return self.cantidad * self.precio_unitario

    def __str__(self):
        return f"{self.cantidad} x {self.producto.nombre}"


class MovimientoInventario(models.Model):
    TIPOS = [
        ("ENTRADA", "Entrada"),
        ("SALIDA", "Salida"),
        ("AJUSTE", "Ajuste"),
    ]

    insumo = models.ForeignKey(Insumo, on_delete=models.PROTECT, related_name="movimientos")
    tipo = models.CharField(max_length=10, choices=TIPOS)
    cantidad = models.PositiveIntegerField()
    motivo = models.CharField(max_length=120, blank=True)

    # OJO: usamos "core.Pedido" para evitar E300
    pedido = models.ForeignKey(
        "core.Pedido",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="movimientos_inventario"
    )

    creado_en = models.DateTimeField(default=timezone.now)

    def __str__(self):
        return f"{self.tipo} {self.cantidad} pz - {self.insumo.nombre}"


# -----------------------------
# PAGOS
# -----------------------------
class Pago(models.Model):
    METODOS = [
        ("EFECTIVO", "Efectivo"),
        ("TARJETA", "Tarjeta"),
        ("TRANSFERENCIA", "Transferencia"),
    ]

    pedido = models.OneToOneField(Pedido, on_delete=models.CASCADE, related_name="pago")
    metodo = models.CharField(max_length=20, choices=METODOS)
    total = models.DecimalField(max_digits=10, decimal_places=2)
    recibido = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    cambio = models.DecimalField(max_digits=10, decimal_places=2, default=0)

    # usa pagado_en (es lo que ya usas en corte)
    pagado_en = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Pago #{self.id} Pedido #{self.pedido.id}"
