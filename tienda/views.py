
# ==========================================
# ABARROTES PADRÓN
# VIEWS.PY COMPLETO
# ==========================================

from django.shortcuts import (
    render,
    redirect,
    get_object_or_404
)

from django.contrib.auth import (
    authenticate,
    login,
    logout
)

from django.contrib.auth.forms import UserCreationForm
from django.contrib.auth.models import User
from django.contrib.auth.decorators import login_required
from django.contrib.admin.views.decorators import staff_member_required
from django.contrib import messages
from django.core.exceptions import PermissionDenied, ValidationError
from django.db import IntegrityError
from django.views.decorators.http import require_POST
from django import forms

from .models import Producto, Resena


# ==========================================
# FORMULARIO DE PRODUCTOS
# ==========================================

class ProductoForm(forms.ModelForm):

    class Meta:

        model = Producto

        fields = [
            'nombre',
            'categoria',
            'descripcion',
            'precio',
            'stock',
            'imagen',
            'en_promocion',
            'descuento'
        ]

    def clean_imagen(self):

        imagen = self.cleaned_data.get('imagen')

        if imagen:

            if imagen.size > 5 * 1024 * 1024:

                raise forms.ValidationError(
                    'La fotografía no debe superar los 5 MB.'
                )

        return imagen

    def clean(self):

        datos = super().clean()

        en_promocion = datos.get('en_promocion', False)

        descuento = datos.get('descuento')

        if descuento is not None:

            if descuento < 0 or descuento > 100:

                self.add_error(
                    'descuento',
                    'El descuento debe estar entre 0 y 100%.'
                )

            elif en_promocion and descuento == 0:

                self.add_error(
                    'descuento',
                    'Ingresa un descuento mayor a 0 para activar la promoción.'
                )

        return datos


# ==========================================
# MOSTRAR ERRORES DE FORMULARIOS
# ==========================================

def mostrar_errores(request, formulario):

    for campo, errores in formulario.errors.items():

        for error in errores:

            messages.error(
                request,
                f'{campo.capitalize()}: {error}'
            )


# ==========================================
# 1. PÁGINA PRINCIPAL
# ==========================================

def inicio(request):

    productos = Producto.objects.all()

    promociones = Producto.objects.filter(
        en_promocion=True,
        descuento__gt=0,
        descuento__lte=100,
        stock__gt=0
    ).order_by('-descuento')

    destacados = Producto.objects.filter(
        stock__gt=0
    ).order_by('-fecha_creacion', '-id')[:3]

    es_admin = (
        request.user.is_authenticated
        and request.user.is_staff
    )

    categorias = Producto.CATEGORIAS

    return render(request, 'tienda/index.html', {

        'productos': productos,

        'es_admin': es_admin,

        'categorias': categorias,

        'total_productos': productos.count(),

        'promociones': promociones,

        'total_promociones': promociones.count(),

        'destacados': destacados,

    })


# ==========================================
# 2. INICIAR SESIÓN
# ==========================================

def iniciar_sesion(request):

    error = None

    if request.method == 'POST':

        usuario = request.POST.get('username')

        contrasena = request.POST.get('password')

        user = authenticate(
            request,
            username=usuario,
            password=contrasena
        )

        if user is not None:

            login(request, user)

            siguiente = request.POST.get(
                'next',
                request.GET.get('next', '')
            )

            if siguiente == '/usuarios/' and user.is_staff:

                return redirect('usuarios')

            if siguiente == '/resenas/':

                return redirect('resenas')

            return redirect('inicio')

        error = 'Usuario o contraseña incorrectos'

    return render(request, 'tienda/login.html', {

        'error': error,

        'next': request.GET.get('next', '')

    })


# ==========================================
# 3. REGISTRO DE USUARIOS
# ==========================================

def registro(request):

    if request.method == 'POST':

        formulario = UserCreationForm(request.POST)

        if formulario.is_valid():

            formulario.save()

            messages.success(
                request,
                'Tu cuenta se creó correctamente.'
            )

            return redirect('login')

    else:

        formulario = UserCreationForm()

    return render(request, 'tienda/registro.html', {

        'formulario': formulario

    })


# ==========================================
# 4. CERRAR SESIÓN
# ==========================================

@require_POST
def cerrar_sesion(request):

    logout(request)

    return redirect('login')


# ==========================================
# 5. ADMINISTRAR USUARIOS - READ
# ==========================================

@staff_member_required(login_url='login')
def administrar_usuarios(request):

    usuarios = User.objects.all().order_by('id')

    return render(request, 'tienda/usuarios.html', {

        'usuarios': usuarios

    })


# ==========================================
# 6. CREAR USUARIO - CREATE
# ==========================================

@staff_member_required(login_url='login')
def crear_usuario(request):

    if request.method == 'POST':

        formulario = UserCreationForm(request.POST)

        if formulario.is_valid():

            formulario.save()

            messages.success(
                request,
                'Usuario creado correctamente.'
            )

            return redirect('usuarios')

    else:

        formulario = UserCreationForm()

    return render(request, 'tienda/crear_usuario.html', {

        'formulario': formulario

    })


# ==========================================
# 7. EDITAR USUARIO - UPDATE
# ==========================================

@staff_member_required(login_url='login')
def editar_usuario(request, usuario_id):

    usuario = get_object_or_404(
        User,
        id=usuario_id
    )

    if usuario.is_superuser and not request.user.is_superuser:

        raise PermissionDenied

    error = None

    if request.method == 'POST':

        nuevo_nombre = request.POST.get(
            'username', ''
        ).strip()

        nuevo_correo = request.POST.get(
            'email', ''
        ).strip()

        if not nuevo_nombre:

            error = 'El nombre de usuario es obligatorio.'

        elif User.objects.exclude(
            id=usuario.id
        ).filter(username=nuevo_nombre).exists():

            error = 'Ese nombre de usuario ya existe.'

        else:

            usuario.username = nuevo_nombre

            usuario.email = nuevo_correo

            try:

                usuario.full_clean()

                usuario.save()

                messages.success(
                    request,
                    'Usuario actualizado correctamente.'
                )

                return redirect('usuarios')

            except (IntegrityError, ValidationError):

                error = 'No se pudo actualizar el usuario. Revisa los datos.'

    return render(request, 'tienda/editar_usuario.html', {

        'usuario': usuario,

        'error': error

    })


# ==========================================
# 8. ELIMINAR USUARIO - DELETE
# ==========================================

@staff_member_required(login_url='login')
@require_POST
def eliminar_usuario(request, usuario_id):

    usuario = get_object_or_404(
        User,
        id=usuario_id
    )

    if usuario.is_superuser and not request.user.is_superuser:

        raise PermissionDenied

    if usuario.id == request.user.id:

        messages.error(
            request,
            'No puedes eliminar tu propia cuenta.'
        )

    else:

        usuario.delete()

        messages.success(
            request,
            'Usuario eliminado correctamente.'
        )

    return redirect('usuarios')


# ==========================================
# 9. AGREGAR PRODUCTO - CREATE
# ==========================================

@staff_member_required(login_url='login')
@require_POST
def agregar_producto(request):

    datos = request.POST.copy()

    if 'categoria' not in datos:

        datos['categoria'] = 'otros'

    if 'descuento' not in datos:

        datos['descuento'] = '0'

    formulario = ProductoForm(
        datos,
        request.FILES
    )

    if formulario.is_valid():

        producto = formulario.save()

        if producto.tiene_descuento:

            messages.success(
                request,
                f'El producto {producto.nombre} se agregó '
                f'con un descuento del {producto.descuento}%.'
            )

        else:

            messages.success(
                request,
                f'El producto {producto.nombre} se agregó correctamente.'
            )

    else:

        mostrar_errores(request, formulario)

    return redirect('inicio')


# ==========================================
# 10. EDITAR PRODUCTO - UPDATE
# ==========================================

@staff_member_required(login_url='login')
@require_POST
def editar_producto(request, producto_id):

    producto = get_object_or_404(
        Producto,
        id=producto_id
    )

    datos = request.POST.copy()

    if 'categoria' not in datos:

        categorias_validas = dict(Producto.CATEGORIAS)

        datos['categoria'] = (
            producto.categoria
            if producto.categoria in categorias_validas
            else 'otros'
        )

    if 'descripcion' not in datos:

        datos['descripcion'] = producto.descripcion

    # Conservar la promoción si todavía se utiliza
    # el formulario anterior.

    if 'descuento' not in datos:

        datos['descuento'] = str(producto.descuento)

        if producto.en_promocion:

            datos['en_promocion'] = 'on'

    formulario = ProductoForm(
        datos,
        request.FILES,
        instance=producto
    )

    if formulario.is_valid():

        producto = formulario.save()

        if producto.tiene_descuento:

            messages.success(
                request,
                f'{producto.nombre} se actualizó correctamente. '
                f'Promoción activa del {producto.descuento}%.'
            )

        else:

            messages.success(
                request,
                f'El producto {producto.nombre} se actualizó correctamente.'
            )

    else:

        mostrar_errores(request, formulario)

    return redirect('inicio')


# ==========================================
# 11. ELIMINAR PRODUCTO - DELETE
# ==========================================

@staff_member_required(login_url='login')
@require_POST
def eliminar_producto(request, producto_id):

    producto = get_object_or_404(
        Producto,
        id=producto_id
    )

    nombre = producto.nombre

    producto.delete()

    messages.success(
        request,
        f'El producto {nombre} se eliminó correctamente.'
    )

    return redirect('inicio')


# ==========================================
# 12. MOSTRAR RESEÑAS - READ
# ==========================================

@login_required(login_url='login')
def resenas(request):

    todas = Resena.objects.select_related(
        'usuario'
    ).order_by('-fecha')

    return render(request, 'tienda/resenas.html', {

        'resenas': todas

    })


# ==========================================
# 13. CREAR RESEÑA - CREATE
# ==========================================

@login_required(login_url='login')
@require_POST
def crear_resena(request):

    comentario = request.POST.get(
        'comentario', ''
    ).strip()

    calificacion_texto = request.POST.get(
        'calificacion', ''
    )

    try:

        calificacion = int(calificacion_texto)

    except (ValueError, TypeError):

        messages.error(
            request,
            'Selecciona una calificación válida.'
        )

        return redirect('resenas')

    if comentario and 1 <= calificacion <= 5:

        Resena.objects.create(

            usuario=request.user,

            comentario=comentario,

            calificacion=calificacion

        )

        messages.success(
            request,
            'Tu reseña se publicó correctamente.'
        )

    else:

        messages.error(
            request,
            'Completa el comentario y selecciona de 1 a 5 estrellas.'
        )

    return redirect('resenas')


# ==========================================
# 14. EDITAR RESEÑA - UPDATE
# ==========================================

@login_required(login_url='login')
def editar_resena(request, resena_id):

    resena = get_object_or_404(
        Resena,
        id=resena_id
    )

    if (
        resena.usuario_id != request.user.id
        and not request.user.is_staff
    ):

        raise PermissionDenied

    error = None

    if request.method == 'POST':

        comentario = request.POST.get(
            'comentario', ''
        ).strip()

        calificacion_texto = request.POST.get(
            'calificacion', ''
        )

        try:

            calificacion = int(calificacion_texto)

        except (ValueError, TypeError):

            calificacion = 0

        if comentario and 1 <= calificacion <= 5:

            resena.comentario = comentario

            resena.calificacion = calificacion

            resena.save()

            messages.success(
                request,
                'Reseña actualizada correctamente.'
            )

            return redirect('resenas')

        error = 'Completa correctamente todos los campos.'

    return render(request, 'tienda/editar_resena.html', {

        'resena': resena,

        'error': error

    })


# ==========================================
# 15. ELIMINAR RESEÑA - DELETE
# ==========================================

@login_required(login_url='login')
@require_POST
def eliminar_resena(request, resena_id):

    resena = get_object_or_404(
        Resena,
        id=resena_id
    )

    if (
        resena.usuario_id != request.user.id
        and not request.user.is_staff
    ):

        raise PermissionDenied

    resena.delete()

    messages.success(
        request,
        'Reseña eliminada correctamente.'
    )

    return redirect('resenas')