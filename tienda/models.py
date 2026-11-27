
from decimal import Decimal, ROUND_HALF_UP

from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator


# ==========================================
# MODELO DE PRODUCTOS
# ==========================================

class Producto(models.Model):

    CATEGORIAS = [
        ('bebidas', 'Bebidas'),
        ('abarrotes', 'Abarrotes'),
        ('botanas', 'Botanas'),
        ('lacteos', 'Lácteos'),
        ('limpieza', 'Limpieza'),
        ('higiene', 'Higiene personal'),
        ('otros', 'Otros'),
    ]

    nombre = models.CharField(max_length=100)

    categoria = models.CharField(
        max_length=100,
        choices=CATEGORIAS,
        default='otros'
    )

    descripcion = models.TextField(
        blank=True,
        default=''
    )

    precio = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    stock = models.PositiveIntegerField(
        default=0
    )

    imagen = models.ImageField(
        upload_to='productos/',
        blank=True,
        null=True
    )

    fecha_creacion = models.DateTimeField(
        auto_now_add=True,
        null=True
    )

    # ==========================================
    # PROMOCIONES Y DESCUENTOS
    # ==========================================

    en_promocion = models.BooleanField(
        default=False,
        verbose_name='Activar promoción'
    )

    descuento = models.PositiveIntegerField(
        default=0,
        validators=[
            MinValueValidator(0),
            MaxValueValidator(100)
        ],
        verbose_name='Porcentaje de descuento'
    )

    class Meta:
        ordering = ['nombre']
        verbose_name = 'Producto'
        verbose_name_plural = 'Productos'

    def __str__(self):
        return self.nombre

    @property
    def disponible(self):
        return self.stock > 0

    @property
    def tiene_descuento(self):
        return self.en_promocion and 0 < self.descuento <= 100

    @property
    def precio_final(self):

        if self.tiene_descuento:

            porcentaje = Decimal(self.descuento) / Decimal('100')

            precio_descuento = self.precio * (
                Decimal('1') - porcentaje
            )

            return precio_descuento.quantize(
                Decimal('0.01'),
                rounding=ROUND_HALF_UP
            )

        return self.precio

    @property
    def ahorro(self):
        return self.precio - self.precio_final


# ==========================================
# MODELO DE RESEÑAS
# ==========================================

class Resena(models.Model):

    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE
    )

    calificacion = models.IntegerField(
        validators=[
            MinValueValidator(1),
            MaxValueValidator(5)
        ]
    )

    comentario = models.TextField()

    fecha = models.DateTimeField(
        auto_now_add=True
    )

    def __str__(self):
        return f"{self.usuario.username} - {self.calificacion} estrellas"


# ==========================================
# MODELO DE PEDIDOS
# ==========================================

class Pedido(models.Model):

    usuario = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='pedidos'
    )

    nombre_cliente = models.CharField(
        max_length=150
    )

    fecha = models.DateTimeField(
        auto_now_add=True
    )

    subtotal = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        default=Decimal('0.00'),
        validators=[MinValueValidator(0)]
    )

    descuento = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        default=Decimal('0.00'),
        validators=[MinValueValidator(0)]
    )

    total = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        default=Decimal('0.00'),
        validators=[MinValueValidator(0)]
    )

    class Meta:

        ordering = ['-fecha']

        verbose_name = 'Pedido'

        verbose_name_plural = 'Pedidos'

    def __str__(self):

        return f"Pedido #{self.id} - {self.nombre_cliente}"


# ==========================================
# DETALLE DE LOS PRODUCTOS DEL PEDIDO
# ==========================================

class DetallePedido(models.Model):

    pedido = models.ForeignKey(
        Pedido,
        on_delete=models.CASCADE,
        related_name='detalles'
    )

    producto = models.ForeignKey(
        Producto,
        on_delete=models.SET_NULL,
        null=True,
        related_name='detalles_pedido'
    )

    nombre_producto = models.CharField(
        max_length=100
    )

    cantidad = models.PositiveIntegerField(
        validators=[MinValueValidator(1)]
    )

    precio_original = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    precio_unitario = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    descuento = models.PositiveIntegerField(
        default=0,
        validators=[
            MinValueValidator(0),
            MaxValueValidator(100)
        ]
    )

    subtotal = models.DecimalField(
        max_digits=18,
        decimal_places=2,
        validators=[MinValueValidator(0)]
    )

    class Meta:

        verbose_name = 'Detalle de pedido'

        verbose_name_plural = 'Detalles de pedidos'

    def __str__(self):

        return f"{self.nombre_producto} x {self.cantidad}"

    @property
    def ahorro(self):

        return (
            self.precio_original - self.precio_unitario
        ) * self.cantidad
