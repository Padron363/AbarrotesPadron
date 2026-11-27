
from django.contrib import admin

from .models import Producto, Pedido, DetallePedido


# ==========================================
# ADMINISTRACIÓN DE PRODUCTOS
# ==========================================

@admin.register(Producto)
class ProductoAdmin(admin.ModelAdmin):

    list_display = (
        'nombre',
        'categoria',
        'precio',
        'stock',
        'en_promocion',
        'descuento',
        'precio_final',
    )

    search_fields = (
        'nombre',
        'categoria',
    )

    list_filter = (
        'categoria',
        'en_promocion',
    )

    ordering = ('nombre',)


# ==========================================
# DETALLES DE CADA PEDIDO
# ==========================================

class DetallePedidoInline(admin.TabularInline):

    model = DetallePedido

    extra = 0

    can_delete = False

    fields = (
        'producto',
        'nombre_producto',
        'cantidad',
        'precio_original',
        'precio_unitario',
        'descuento',
        'subtotal',
    )

    readonly_fields = fields

    def has_add_permission(self, request, obj=None):

        return False


# ==========================================
# ADMINISTRACIÓN DE PEDIDOS
# ==========================================

@admin.register(Pedido)
class PedidoAdmin(admin.ModelAdmin):

    list_display = (
        'id',
        'nombre_cliente',
        'fecha',
        'total_articulos',
        'subtotal',
        'descuento',
        'total',
    )

    search_fields = (
        '=id',
        'nombre_cliente',
        'usuario__username',
    )

    list_filter = (
        'fecha',
    )

    ordering = ('-fecha',)

    date_hierarchy = 'fecha'

    list_per_page = 25

    readonly_fields = (
        'usuario',
        'nombre_cliente',
        'fecha',
        'subtotal',
        'descuento',
        'total',
        'total_articulos',
    )

    inlines = [
        DetallePedidoInline,
    ]

    fieldsets = (

        (
            'Información del cliente',
            {
                'fields': (
                    'usuario',
                    'nombre_cliente',
                    'fecha',
                )
            }
        ),

        (
            'Resumen del pedido',
            {
                'fields': (
                    'total_articulos',
                    'subtotal',
                    'descuento',
                    'total',
                )
            }
        ),

    )

    @admin.display(description='Artículos')
    def total_articulos(self, obj):

        return sum(
            detalle.cantidad
            for detalle in obj.detalles.all()
        )

    def has_add_permission(self, request):

        return False

    def has_delete_permission(self, request, obj=None):

        return False


# ==========================================
# PERSONALIZACIÓN DEL PANEL ADMINISTRATIVO
# ==========================================

admin.site.site_header = "Abarrotes Padrón | Administración"

admin.site.site_title = "Abarrotes Padrón"

admin.site.index_title = "Panel de administración"
