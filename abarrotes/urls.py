
from django.contrib import admin
from django.urls import path
from django.conf import settings
from django.conf.urls.static import static
from tienda import views


urlpatterns = [

    # ==========================================
    # ADMINISTRACIÓN DE DJANGO
    # ==========================================

    path('admin/', admin.site.urls),


    # ==========================================
    # PÁGINA PRINCIPAL
    # ==========================================

    path(
        '',
        views.inicio,
        name='inicio'
    ),


    # ==========================================
    # AUTENTICACIÓN
    # ==========================================

    path(
        'login/',
        views.iniciar_sesion,
        name='login'
    ),

    path(
        'registro/',
        views.registro,
        name='registro'
    ),

    path(
        'logout/',
        views.cerrar_sesion,
        name='logout'
    ),


    # ==========================================
    # USUARIOS - CRUD
    # ==========================================

    path(
        'usuarios/',
        views.administrar_usuarios,
        name='usuarios'
    ),

    path(
        'usuarios/crear/',
        views.crear_usuario,
        name='crear_usuario'
    ),

    path(
        'usuarios/editar/<int:usuario_id>/',
        views.editar_usuario,
        name='editar_usuario'
    ),

    path(
        'usuarios/eliminar/<int:usuario_id>/',
        views.eliminar_usuario,
        name='eliminar_usuario'
    ),


    # ==========================================
    # PRODUCTOS - CRUD
    # ==========================================

    path(
        'productos/agregar/',
        views.agregar_producto,
        name='agregar_producto'
    ),

    path(
        'productos/editar/<int:producto_id>/',
        views.editar_producto,
        name='editar_producto'
    ),

    path(
        'productos/eliminar/<int:producto_id>/',
        views.eliminar_producto,
        name='eliminar_producto'
    ),


    # ==========================================
    # RESEÑAS - CRUD
    # ==========================================

    path(
        'resenas/',
        views.resenas,
        name='resenas'
    ),

    path(
        'resenas/crear/',
        views.crear_resena,
        name='crear_resena'
    ),

    path(
        'resenas/editar/<int:resena_id>/',
        views.editar_resena,
        name='editar_resena'
    ),

    path(
        'resenas/eliminar/<int:resena_id>/',
        views.eliminar_resena,
        name='eliminar_resena'
    ),


    # ==========================================
    # PEDIDOS Y CARRITO DE COMPRAS
    # ==========================================

    path(
        'pedidos/finalizar/',
        views.finalizar_pedido,
        name='finalizar_pedido'
    ),

]


# ==========================================
# MOSTRAR FOTOGRAFÍAS DE LOS PRODUCTOS
# DURANTE EL DESARROLLO LOCAL
# ==========================================

if settings.DEBUG:

    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )
