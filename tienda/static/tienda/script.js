
// ==========================================
// ABARROTES PADRÓN
// SISTEMA DE CARRITO Y CATÁLOGO
// ==========================================

let carrito = [];
let categoriaActual = "todas";
let temporizadorNotificacion;
let procesandoPedido = false;


// ==========================================
// CARGAR CARRITO GUARDADO
// ==========================================

try {

    const guardado = JSON.parse(
        localStorage.getItem("carrito") || "[]"
    );

    carrito = Array.isArray(guardado)
        ? guardado.filter(p =>
            p &&
            p.id != null &&
            Number.isInteger(Number(p.cantidad)) &&
            Number(p.cantidad) > 0
        )
        : [];

} catch (error) {

    carrito = [];

}


// ==========================================
// INICIAR PÁGINA
// ==========================================

document.addEventListener("DOMContentLoaded", function () {

    console.log("Abarrotes Padrón funcionando correctamente");

    sincronizarCarrito();
    actualizarCarrito();
    mostrarCarrito();

    const buscador = document.getElementById("buscador");

    if (buscador) {

        buscador.addEventListener("input", filtrarProductos);

    }

    const categorias = document.querySelectorAll(".categoria-btn");

    categorias.forEach(function (boton) {

        boton.addEventListener("click", function () {

            if (boton.disabled) return;

            categorias.forEach(function (item) {

                item.classList.remove("active");

            });

            boton.classList.add("active");

            categoriaActual = boton.dataset.categoria || "todas";

            filtrarProductos();

        });

    });


    // AGREGAR PRODUCTOS

    document.addEventListener("click", function (evento) {

        const boton = evento.target.closest(".agregar-carrito");

        if (!boton || boton.disabled || procesandoPedido) return;

        agregarAlCarrito(obtenerDatosProducto(boton));

    });


    // ABRIR CARRITO

    const modal = document.getElementById("modalCarrito");

    if (modal) {

        modal.addEventListener("show.bs.modal", function () {

            sincronizarCarrito();

            refrescarCarrito();

        });

    }


    // FINALIZAR PEDIDO

    const finalizar = document.getElementById("finalizar-pedido");

    if (finalizar) {

        finalizar.addEventListener("click", finalizarPedido);

    }

});


// ==========================================
// OBTENER INFORMACIÓN DEL PRODUCTO
// ==========================================

function obtenerDatosProducto(boton) {

    const tarjeta = boton.closest(".producto-card");

    const fotografia = tarjeta
        ? tarjeta.querySelector(".producto-imagen img")
        : null;

    const precio = Number(
        boton.dataset.precioFinal ??
        boton.dataset.precioOferta ??
        boton.dataset.precio ??
        0
    );

    const precioOriginal = Number(
        boton.dataset.precioOriginal ?? precio
    );

    return {

        id: String(boton.dataset.id || ""),

        nombre: boton.dataset.nombre || "Producto",

        precio: precio,

        precioOriginal: precioOriginal,

        stock: Number(boton.dataset.stock || 0),

        imagen: boton.dataset.imagen ||
            (fotografia ? fotografia.src : "")

    };

}


// ==========================================
// GUARDAR CARRITO
// ==========================================

function guardarCarrito() {

    try {

        localStorage.setItem(
            "carrito",
            JSON.stringify(carrito)
        );

    } catch (error) {

        console.error(
            "No se pudo guardar el carrito:",
            error
        );

    }

}


// ==========================================
// SINCRONIZAR CARRITO CON EL CATÁLOGO
// ==========================================

function sincronizarCarrito() {

    if (procesandoPedido) return;

    const contenedor = document.getElementById(
        "contenedor-productos"
    );

    if (!contenedor) return;

    const productos = new Map();

    contenedor.querySelectorAll(
        ".agregar-carrito"
    ).forEach(function (boton) {

        const producto = obtenerDatosProducto(boton);

        if (producto.id) {

            productos.set(
                producto.id,
                producto
            );

        }

    });

    const carritoActualizado = new Map();

    carrito.forEach(function (item) {

        const producto = productos.get(
            String(item.id)
        );

        if (!producto) return;

        if (
            !Number.isInteger(producto.stock) ||
            producto.stock <= 0 ||
            !Number.isFinite(producto.precio) ||
            producto.precio < 0
        ) {

            return;

        }

        const cantidad = Number(item.cantidad);

        if (
            !Number.isInteger(cantidad) ||
            cantidad <= 0
        ) {

            return;

        }

        const existente = carritoActualizado.get(
            producto.id
        );

        const cantidadAnterior = existente
            ? existente.cantidad
            : 0;

        carritoActualizado.set(producto.id, {

            ...producto,

            cantidad: Math.min(
                cantidadAnterior + cantidad,
                producto.stock
            )

        });

    });

    carrito = Array.from(
        carritoActualizado.values()
    );

    guardarCarrito();

}


// ==========================================
// REFRESCAR CARRITO
// ==========================================

function refrescarCarrito() {

    guardarCarrito();

    actualizarCarrito();

    mostrarCarrito();

}


// ==========================================
// AGREGAR PRODUCTO AL CARRITO
// ==========================================

function agregarAlCarrito(producto) {

    if (procesandoPedido) return;

    if (
        !producto.id ||
        !Number.isFinite(producto.precio) ||
        producto.precio < 0 ||
        !Number.isInteger(producto.stock)
    ) {

        notificar(
            "El producto no es válido.",
            "danger"
        );

        return;

    }

    if (producto.stock <= 0) {

        notificar(
            "Este producto está agotado.",
            "warning"
        );

        return;

    }

    sincronizarCarrito();

    const existente = carrito.find(
        item => String(item.id) === producto.id
    );

    if (existente) {

        if (existente.cantidad >= producto.stock) {

            notificar(
                "No hay más existencias disponibles.",
                "warning"
            );

            return;

        }

        existente.cantidad += 1;

    } else {

        carrito.push({

            ...producto,

            cantidad: 1

        });

    }

    refrescarCarrito();

    notificar(
        producto.nombre + " agregado a tu pedido.",
        "success"
    );

}


// ==========================================
// AUMENTAR CANTIDAD
// ==========================================

function aumentarCantidad(id) {

    if (procesandoPedido) return;

    sincronizarCarrito();

    const producto = carrito.find(
        item => String(item.id) === String(id)
    );

    if (!producto) {

        refrescarCarrito();

        return;

    }

    if (producto.cantidad >= producto.stock) {

        notificar(
            "Has alcanzado las existencias disponibles.",
            "warning"
        );

        return;

    }

    producto.cantidad += 1;

    refrescarCarrito();

}


// ==========================================
// DISMINUIR CANTIDAD
// ==========================================

function disminuirCantidad(id) {

    if (procesandoPedido) return;

    const producto = carrito.find(
        item => String(item.id) === String(id)
    );

    if (!producto) return;

    if (producto.cantidad > 1) {

        producto.cantidad -= 1;

    } else {

        carrito = carrito.filter(
            item => String(item.id) !== String(id)
        );

    }

    refrescarCarrito();

}


// ==========================================
// ELIMINAR PRODUCTO DEL CARRITO
// ==========================================

function eliminarDelCarrito(id) {

    if (procesandoPedido) return;

    carrito = carrito.filter(
        item => String(item.id) !== String(id)
    );

    refrescarCarrito();

    notificar(
        "Producto eliminado de tu pedido.",
        "info"
    );

}


// ==========================================
// VACIAR CARRITO
// ==========================================

function vaciarCarrito() {

    if (procesandoPedido) return;

    if (carrito.length === 0) return;

    const confirmar = confirm(
        "¿Deseas eliminar todos los productos de tu pedido?"
    );

    if (!confirmar) return;

    carrito = [];

    refrescarCarrito();

    notificar(
        "Tu carrito se ha vaciado.",
        "info"
    );

}


// ==========================================
// FORMATO DE PRECIOS
// ==========================================

function formatoPrecio(valor) {

    return Number(valor || 0).toLocaleString("es-MX", {

        style: "currency",

        currency: "MXN",

        minimumFractionDigits: 2,

        maximumFractionDigits: 2

    });

}


// ==========================================
// CALCULAR TOTALES
// ==========================================

function calcularTotales() {

    let subtotalCentavos = 0;

    let totalCentavos = 0;

    let cantidad = 0;

    carrito.forEach(function (producto) {

        const precio = Math.round(
            Number(producto.precio) * 100
        );

        const precioOriginal = Math.round(
            Number(
                producto.precioOriginal ?? producto.precio
            ) * 100
        );

        const unidades = Number(producto.cantidad);

        subtotalCentavos += precioOriginal * unidades;

        totalCentavos += precio * unidades;

        cantidad += unidades;

    });

    return {

        subtotal: subtotalCentavos / 100,

        total: totalCentavos / 100,

        ahorro: Math.max(
            0,
            subtotalCentavos - totalCentavos
        ) / 100,

        cantidad: cantidad

    };

}


// ==========================================
// ACTUALIZAR CONTADOR DEL CARRITO
// ==========================================

function actualizarCarrito() {

    const contador = document.getElementById(
        "contador-carrito"
    );

    const totales = calcularTotales();

    if (contador) {

        contador.textContent = totales.cantidad;

    }

    const total = document.getElementById(
        "total-carrito"
    );

    if (total) {

        total.textContent = totales.total.toLocaleString(
            "es-MX",
            {

                minimumFractionDigits: 2,

                maximumFractionDigits: 2

            }
        );

    }

    const finalizar = document.getElementById(
        "finalizar-pedido"
    );

    if (finalizar) {

        finalizar.disabled =
            carrito.length === 0 || procesandoPedido;

    }

}


// ==========================================
// CREAR ELEMENTOS HTML
// ==========================================

function crearElemento(etiqueta, clase, texto) {

    const elemento = document.createElement(etiqueta);

    if (clase) {

        elemento.className = clase;

    }

    if (texto !== undefined) {

        elemento.textContent = texto;

    }

    return elemento;

}


// ==========================================
// CREAR ICONOS
// ==========================================

function crearIcono(clase) {

    return crearElemento("i", clase);

}


// ==========================================
// VALIDAR URL DE FOTOGRAFÍA
// ==========================================

function obtenerImagenSegura(imagen) {

    if (!imagen) return "";

    try {

        const url = new URL(
            imagen,
            window.location.origin
        );

        if (
            url.protocol === "http:" ||
            url.protocol === "https:"
        ) {

            return url.href;

        }

    } catch (error) {

        return "";

    }

    return "";

}


// ==========================================
// MOSTRAR PRODUCTOS DEL CARRITO
// ==========================================

function mostrarCarrito() {

    const lista = document.getElementById(
        "lista-carrito"
    );

    if (!lista) return;

    lista.replaceChildren();

    const resumenAnterior = document.getElementById(
        "resumen-detallado-carrito"
    );

    if (resumenAnterior) {

        resumenAnterior.remove();

    }


    // ==========================================
    // CARRITO VACÍO
    // ==========================================

    if (carrito.length === 0) {

        const vacio = crearElemento(
            "div",
            "text-center py-5"
        );

        vacio.appendChild(

            crearIcono(
                "bi bi-cart-x display-3 text-muted"
            )

        );

        vacio.appendChild(

            crearElemento(
                "h5",
                "fw-bold mt-3",
                "Tu carrito está vacío"
            )

        );

        vacio.appendChild(

            crearElemento(
                "p",
                "text-muted mb-0",
                "Agrega productos del catálogo para comenzar tu pedido."
            )

        );

        lista.appendChild(vacio);

        actualizarCarrito();

        return;

    }


    // ==========================================
    // MOSTRAR CADA PRODUCTO
    // ==========================================

    carrito.forEach(function (producto) {

        const tarjeta = crearElemento(
            "div",
            "card border-0 shadow-sm mb-3"
        );

        const cuerpo = crearElemento(
            "div",
            "card-body p-3"
        );

        const fila = crearElemento(
            "div",
            "row align-items-center g-3"
        );


        // ==========================================
        // FOTOGRAFÍA DEL PRODUCTO
        // ==========================================

        const columnaImagen = crearElemento(
            "div",
            "col-4 col-md-2 text-center"
        );

        const imagenSegura = obtenerImagenSegura(
            producto.imagen
        );

        if (imagenSegura) {

            const imagen = crearElemento(
                "img",
                "img-fluid rounded"
            );

            imagen.src = imagenSegura;

            imagen.alt = producto.nombre;

            imagen.style.width = "85px";

            imagen.style.height = "85px";

            imagen.style.objectFit = "contain";

            imagen.addEventListener("error", function () {

                columnaImagen.replaceChildren(

                    crearIcono(
                        "bi bi-box-seam display-5 text-secondary"
                    )

                );

            });

            columnaImagen.appendChild(imagen);

        } else {

            columnaImagen.appendChild(

                crearIcono(
                    "bi bi-box-seam display-5 text-secondary"
                )

            );

        }


        // ==========================================
        // INFORMACIÓN DEL PRODUCTO
        // ==========================================

        const informacion = crearElemento(
            "div",
            "col-8 col-md-4"
        );

        informacion.appendChild(

            crearElemento(
                "h6",
                "fw-bold mb-1",
                producto.nombre
            )

        );

        const precioOriginal = Number(
            producto.precioOriginal ?? producto.precio
        );

        const precioActual = Number(
            producto.precio
        );

        const tieneDescuento =
            precioOriginal > precioActual;


        // ==========================================
        // MOSTRAR DESCUENTO
        // ==========================================

        if (tieneDescuento) {

            const precioAnterior = crearElemento(
                "div",
                "text-muted text-decoration-line-through small",
                formatoPrecio(precioOriginal)
            );

            informacion.appendChild(precioAnterior);

            const porcentaje = precioOriginal > 0

                ? Math.round(
                    (
                        (precioOriginal - precioActual) /
                        precioOriginal
                    ) * 100
                )

                : 0;

            informacion.appendChild(

                crearElemento(
                    "span",
                    "badge bg-danger mb-1",
                    "-" + porcentaje + "%"
                )

            );

        }

        informacion.appendChild(

            crearElemento(
                "div",
                "text-danger fw-bold",
                formatoPrecio(precioActual)
            )

        );

        informacion.appendChild(

            crearElemento(
                "small",
                "text-muted",
                "Disponibles: " + producto.stock
            )

        );


        // ==========================================
        // CONTROLES DE CANTIDAD
        // ==========================================

        const columnaCantidad = crearElemento(
            "div",
            "col-6 col-md-3"
        );

        const grupoCantidad = crearElemento(
            "div",
            "d-flex align-items-center justify-content-center gap-2"
        );


        // BOTÓN DISMINUIR

        const disminuir = crearElemento(
            "button",
            "btn btn-outline-danger btn-sm"
        );

        disminuir.type = "button";

        disminuir.title = "Disminuir cantidad";

        disminuir.setAttribute(
            "aria-label",
            "Disminuir cantidad"
        );

        disminuir.disabled = procesandoPedido;

        disminuir.appendChild(

            crearIcono("bi bi-dash-lg")

        );

        disminuir.addEventListener("click", function () {

            disminuirCantidad(producto.id);

        });


        // CANTIDAD ACTUAL

        const cantidad = crearElemento(
            "span",
            "fw-bold px-2",
            producto.cantidad
        );


        // BOTÓN AUMENTAR

        const aumentar = crearElemento(
            "button",
            "btn btn-outline-danger btn-sm"
        );

        aumentar.type = "button";

        aumentar.title = "Aumentar cantidad";

        aumentar.setAttribute(
            "aria-label",
            "Aumentar cantidad"
        );

        aumentar.disabled =
            procesandoPedido ||
            producto.cantidad >= producto.stock;

        aumentar.appendChild(

            crearIcono("bi bi-plus-lg")

        );

        aumentar.addEventListener("click", function () {

            aumentarCantidad(producto.id);

        });

        grupoCantidad.appendChild(disminuir);

        grupoCantidad.appendChild(cantidad);

        grupoCantidad.appendChild(aumentar);

        columnaCantidad.appendChild(grupoCantidad);


        // ==========================================
        // SUBTOTAL DEL PRODUCTO
        // ==========================================

        const columnaSubtotal = crearElemento(
            "div",
            "col-6 col-md-3 text-end"
        );

        const subtotalCentavos =
            Math.round(precioActual * 100) *
            producto.cantidad;

        const subtotalProducto =
            subtotalCentavos / 100;

        columnaSubtotal.appendChild(

            crearElemento(
                "small",
                "text-muted d-block",
                "Subtotal"
            )

        );

        columnaSubtotal.appendChild(

            crearElemento(
                "div",
                "fw-bold text-danger",
                formatoPrecio(subtotalProducto)
            )

        );


        // ==========================================
        // BOTÓN ELIMINAR PRODUCTO
        // ==========================================

        const eliminar = crearElemento(
            "button",
            "btn btn-outline-danger btn-sm mt-2"
        );

        eliminar.type = "button";

        eliminar.disabled = procesandoPedido;

        eliminar.title = "Eliminar producto";

        eliminar.setAttribute(
            "aria-label",
            "Eliminar " + producto.nombre
        );

        eliminar.appendChild(

            crearIcono("bi bi-trash")

        );

        eliminar.appendChild(

            document.createTextNode(" Eliminar")

        );

        eliminar.addEventListener("click", function () {

            eliminarDelCarrito(producto.id);

        });

        columnaSubtotal.appendChild(eliminar);


        // ==========================================
        // AGREGAR ELEMENTOS A LA TARJETA
        // ==========================================

        fila.appendChild(columnaImagen);

        fila.appendChild(informacion);

        fila.appendChild(columnaCantidad);

        fila.appendChild(columnaSubtotal);

        cuerpo.appendChild(fila);

        tarjeta.appendChild(cuerpo);

        lista.appendChild(tarjeta);

    });


    // ==========================================
    // BOTÓN VACIAR CARRITO
    // ==========================================

    const contenedorVaciar = crearElemento(
        "div",
        "text-end mt-3"
    );

    const botonVaciar = crearElemento(
        "button",
        "btn btn-outline-danger btn-sm"
    );

    botonVaciar.type = "button";

    botonVaciar.disabled = procesandoPedido;

    botonVaciar.appendChild(

        crearIcono("bi bi-trash3")

    );

    botonVaciar.appendChild(

        document.createTextNode(" Vaciar carrito")

    );

    botonVaciar.addEventListener(
        "click",
        vaciarCarrito
    );

    contenedorVaciar.appendChild(botonVaciar);

    lista.appendChild(contenedorVaciar);


    // ==========================================
    // RESUMEN DEL PEDIDO
    // ==========================================

    mostrarResumenCarrito();

    actualizarCarrito();

}


// ==========================================
// MOSTRAR RESUMEN DEL CARRITO
// ==========================================

function mostrarResumenCarrito() {

    const resumen = document.querySelector(
        ".resumen-carrito"
    );

    if (!resumen) return;

    const anterior = document.getElementById(
        "resumen-detallado-carrito"
    );

    if (anterior) {

        anterior.remove();

    }

    if (carrito.length === 0) return;

    const totales = calcularTotales();

    const detalles = crearElemento(
        "div",
        "mb-3"
    );

    detalles.id = "resumen-detallado-carrito";


    // ==========================================
    // TOTAL DE ARTÍCULOS
    // ==========================================

    const filaCantidad = crearElemento(
        "div",
        "d-flex justify-content-between mb-2"
    );

    filaCantidad.appendChild(

        crearElemento(
            "span",
            "text-muted",
            "Artículos"
        )

    );

    filaCantidad.appendChild(

        crearElemento(
            "strong",
            "",
            totales.cantidad
        )

    );

    detalles.appendChild(filaCantidad);


    // ==========================================
    // SUBTOTAL ORIGINAL
    // ==========================================

    const filaSubtotal = crearElemento(
        "div",
        "d-flex justify-content-between mb-2"
    );

    filaSubtotal.appendChild(

        crearElemento(
            "span",
            "text-muted",
            "Subtotal"
        )

    );

    filaSubtotal.appendChild(

        crearElemento(
            "strong",
            "",
            formatoPrecio(totales.subtotal)
        )

    );

    detalles.appendChild(filaSubtotal);


    // ==========================================
    // DESCUENTOS APLICADOS
    // ==========================================

    const filaDescuento = crearElemento(
        "div",
        "d-flex justify-content-between mb-2"
    );

    filaDescuento.appendChild(

        crearElemento(
            "span",
            "text-success",
            "Descuentos"
        )

    );

    filaDescuento.appendChild(

        crearElemento(
            "strong",
            "text-success",
            "-" + formatoPrecio(totales.ahorro)
        )

    );

    detalles.appendChild(filaDescuento);


    // ==========================================
    // AVISO DE AHORRO
    // ==========================================

    if (totales.ahorro > 0) {

        const aviso = crearElemento(
            "div",
            "alert alert-success py-2 small mt-3 mb-2"
        );

        aviso.appendChild(

            crearIcono("bi bi-tags-fill me-2")

        );

        aviso.appendChild(

            document.createTextNode(

                "¡Estás ahorrando " +
                formatoPrecio(totales.ahorro) +
                " en tu pedido!"

            )

        );

        detalles.appendChild(aviso);

    }

    detalles.appendChild(
        crearElemento("hr")
    );

    resumen.prepend(detalles);

}


// ==========================================
// NORMALIZAR TEXTO PARA BÚSQUEDAS
// ==========================================

function normalizarTexto(texto) {

    return String(texto || "")

        .toLowerCase()

        .normalize("NFD")

        .replace(/[\u0300-\u036f]/g, "")

        .trim();

}


// ==========================================
// BUSCAR Y FILTRAR PRODUCTOS
// ==========================================

function filtrarProductos() {

    const buscador = document.getElementById(
        "buscador"
    );

    const texto = normalizarTexto(

        buscador ? buscador.value : ""

    );

    const contenedor = document.getElementById(
        "contenedor-productos"
    );

    if (!contenedor) return;

    const productos = contenedor.querySelectorAll(
        ".producto-card"
    );

    let visibles = 0;


    // ==========================================
    // RECORRER PRODUCTOS
    // ==========================================

    productos.forEach(function (producto) {

        const nombreElemento = producto.querySelector(
            ".producto-nombre"
        );

        const nombre = normalizarTexto(

            nombreElemento
                ? nombreElemento.textContent
                : ""

        );

        const descripcion = normalizarTexto(
            producto.textContent
        );

        const categoria = producto.dataset.categoria || "";

        const coincideBusqueda =

            texto === "" ||

            nombre.includes(texto) ||

            descripcion.includes(texto);

        const coincideCategoria =

            categoriaActual === "todas" ||

            categoriaActual === categoria ||

            (
                categoriaActual === "promociones" &&
                producto.dataset.promocion === "true"
            );

        const mostrar =
            coincideBusqueda && coincideCategoria;

        producto.classList.toggle(
            "d-none",
            !mostrar
        );

        if (mostrar) {

            visibles += 1;

        }

    });


    // ==========================================
    // ELIMINAR MENSAJE ANTERIOR
    // ==========================================

    const mensajeAnterior = document.getElementById(
        "sin-resultados"
    );

    if (mensajeAnterior) {

        mensajeAnterior.remove();

    }


    // ==========================================
    // MOSTRAR MENSAJE SIN RESULTADOS
    // ==========================================

    if (visibles === 0 && productos.length > 0) {

        const mensaje = crearElemento(
            "div",
            "col-12"
        );

        mensaje.id = "sin-resultados";

        const tarjeta = crearElemento(
            "div",
            "card border-0 shadow-sm text-center p-5"
        );

        tarjeta.appendChild(

            crearIcono(
                "bi bi-search display-3 text-muted"
            )

        );

        tarjeta.appendChild(

            crearElemento(
                "h4",
                "fw-bold mt-3",
                "No encontramos productos"
            )

        );

        tarjeta.appendChild(

            crearElemento(
                "p",
                "text-muted",
                "Intenta buscar otro producto o seleccionar una categoría diferente."
            )

        );

        const limpiar = crearElemento(
            "button",
            "btn btn-outline-danger mx-auto",
            "Mostrar todos los productos"
        );

        limpiar.type = "button";

        limpiar.addEventListener("click", function () {

            if (buscador) {

                buscador.value = "";

            }

            categoriaActual = "todas";

            document.querySelectorAll(
                ".categoria-btn"
            ).forEach(function (boton) {

                boton.classList.toggle(

                    "active",

                    boton.dataset.categoria === "todas"

                );

            });

            filtrarProductos();

        });

        tarjeta.appendChild(limpiar);

        mensaje.appendChild(tarjeta);

        contenedor.appendChild(mensaje);

    }

}



// ==========================================
// SISTEMA DE NOTIFICACIONES
// ==========================================

function notificar(mensaje, tipo = "success") {

    const anterior = document.getElementById(
        "notificacion-carrito"
    );

    if (anterior) {

        anterior.remove();

    }

    clearTimeout(temporizadorNotificacion);

    const notificacion = crearElemento(
        "div",
        "alert alert-" + tipo + " shadow-lg"
    );

    notificacion.id = "notificacion-carrito";

    notificacion.setAttribute("role", "alert");

    Object.assign(notificacion.style, {

        position: "fixed",

        top: "90px",

        right: "20px",

        maxWidth: "calc(100% - 40px)",

        zIndex: "9999",

        borderRadius: "12px",

        display: "flex",

        alignItems: "center",

        gap: "12px"

    });

    let icono = "bi bi-check-circle-fill";

    if (tipo === "warning") {

        icono = "bi bi-exclamation-triangle-fill";

    } else if (tipo === "danger") {

        icono = "bi bi-x-circle-fill";

    } else if (tipo === "info") {

        icono = "bi bi-info-circle-fill";

    }

    notificacion.appendChild(

        crearIcono(icono + " fs-5")

    );

    notificacion.appendChild(

        crearElemento("span", "", mensaje)

    );

    const cerrar = crearElemento(
        "button",
        "btn-close ms-auto"
    );

    cerrar.type = "button";

    cerrar.setAttribute(
        "aria-label",
        "Cerrar notificación"
    );

    cerrar.addEventListener("click", function () {

        notificacion.remove();

    });

    notificacion.appendChild(cerrar);

    document.body.appendChild(notificacion);

    temporizadorNotificacion = setTimeout(function () {

        notificacion.remove();

    }, 3500);

}


// ==========================================
// OBTENER TOKEN DE SEGURIDAD CSRF
// ==========================================

function obtenerTokenCSRF() {

    const modal = document.getElementById(
        "modalCarrito"
    );

    const token = modal
        ? modal.querySelector(
            'input[name="csrfmiddlewaretoken"]'
        )
        : null;

    if (token && token.value) {

        return token.value;

    }

    const cookies = document.cookie.split(";");

    for (const cookie of cookies) {

        const valor = cookie.trim();

        if (valor.startsWith("csrftoken=")) {

            return decodeURIComponent(
                valor.substring("csrftoken=".length)
            );

        }

    }

    return "";

}


// ==========================================
// FINALIZAR PEDIDO
// ==========================================

async function finalizarPedido() {

    // EVITAR ENVÍOS SIMULTÁNEOS

    if (procesandoPedido) return;

    sincronizarCarrito();

    refrescarCarrito();


    // ==========================================
    // VALIDAR CARRITO
    // ==========================================

    if (carrito.length === 0) {

        notificar(
            "Tu carrito está vacío.",
            "warning"
        );

        return;

    }


    // ==========================================
    // OBTENER CONFIGURACIÓN DEL BOTÓN
    // ==========================================

    const boton = document.getElementById(
        "finalizar-pedido"
    );

    if (!boton) return;

    const urlPedido = boton.dataset.url;

    const urlLogin = boton.dataset.loginUrl;

    const autenticado =
        boton.dataset.autenticado === "true";


    // ==========================================
    // VALIDAR INICIO DE SESIÓN
    // ==========================================

    if (!autenticado) {

        guardarCarrito();

        const iniciarSesion = confirm(

            "Debes iniciar sesión para finalizar tu pedido.\n\n" +

            "Tus productos permanecerán guardados en el carrito.\n\n" +

            "¿Deseas iniciar sesión ahora?"

        );

        if (iniciarSesion && urlLogin) {

            window.location.href = urlLogin;

        }

        return;

    }


    // ==========================================
    // VALIDAR RUTA DEL PEDIDO
    // ==========================================

    if (!urlPedido) {

        notificar(
            "No se encontró la ruta para registrar pedidos.",
            "danger"
        );

        return;

    }


    // ==========================================
    // VALIDAR TOKEN DE SEGURIDAD
    // ==========================================

    const csrfToken = obtenerTokenCSRF();

    if (!csrfToken) {

        notificar(
            "No se encontró el token de seguridad. Recarga la página.",
            "danger"
        );

        return;

    }


    // ==========================================
    // CALCULAR TOTALES
    // ==========================================

    const totales = calcularTotales();


    // ==========================================
    // CONFIRMAR PEDIDO
    // ==========================================

    const confirmarPedido = confirm(

        "ABARROTES PADRÓN\n\n" +

        "CONFIRMAR PEDIDO\n\n" +

        "Artículos: " + totales.cantidad + "\n" +

        "Subtotal: " +
        formatoPrecio(totales.subtotal) + "\n" +

        "Descuentos: " +
        formatoPrecio(totales.ahorro) + "\n" +

        "Total estimado: " +
        formatoPrecio(totales.total) + "\n\n" +

        "Los precios y existencias serán verificados por el servidor.\n\n" +

        "¿Deseas confirmar tu pedido?"

    );

    if (!confirmarPedido) return;


    // ==========================================
    // PREPARAR PRODUCTOS PARA DJANGO
    // ==========================================

    const datosPedido = {

        productos: carrito.map(function (producto) {

            return {

                id: String(producto.id),

                cantidad: Number(producto.cantidad)

            };

        })

    };


    // ==========================================
    // BLOQUEAR BOTONES DURANTE EL ENVÍO
    // ==========================================

    procesandoPedido = true;

    const contenidoOriginal = boton.innerHTML;

    boton.disabled = true;

    boton.innerHTML =

        '<span class="spinner-border spinner-border-sm me-2" ' +

        'role="status" aria-hidden="true"></span>' +

        'Registrando pedido...';

    mostrarCarrito();


    // ==========================================
    // ENVIAR PEDIDO A DJANGO
    // ==========================================

    try {

        const respuesta = await fetch(urlPedido, {

            method: "POST",

            credentials: "same-origin",

            headers: {

                "Content-Type": "application/json",

                "Accept": "application/json",

                "X-CSRFToken": csrfToken

            },

            body: JSON.stringify(datosPedido)

        });


        // ==========================================
        // VALIDAR SESIÓN
        // ==========================================

        if (respuesta.status === 401) {

            guardarCarrito();

            alert(

                "Tu sesión ha terminado.\n\n" +

                "Inicia sesión nuevamente para finalizar tu pedido."

            );

            if (urlLogin) {

                window.location.href = urlLogin;

            }

            return;

        }


        // ==========================================
        // VALIDAR SEGURIDAD
        // ==========================================

        if (respuesta.status === 403) {

            alert(

                "No se pudo validar la seguridad de tu sesión.\n\n" +

                "Recarga la página antes de continuar."

            );

            return;

        }


        // ==========================================
        // LEER RESPUESTA DEL SERVIDOR
        // ==========================================

        const tipoContenido =
            respuesta.headers.get("content-type") || "";

        if (!tipoContenido.includes("application/json")) {

            throw new Error(
                "El servidor no devolvió una respuesta válida."
            );

        }

        const resultado = await respuesta.json();


        // ==========================================
        // VALIDAR RESULTADO DEL PEDIDO
        // ==========================================

        if (!respuesta.ok || resultado.ok !== true) {

            if (respuesta.status >= 500) {

                throw new Error(
                    "No se pudo confirmar el resultado del pedido."
                );

            }

            const mensaje = resultado.mensaje ||

                "No fue posible registrar tu pedido.";

            notificar(mensaje, "danger");

            alert(

                mensaje + "\n\n" +

                "Tu carrito permanece guardado."

            );

            return;

        }


        // ==========================================
        // PEDIDO REGISTRADO CORRECTAMENTE
        // ==========================================

        carrito = [];

        refrescarCarrito();


        // ==========================================
        // MOSTRAR CONFIRMACIÓN
        // ==========================================

        notificar(

            "¡Tu pedido se registró correctamente!",

            "success"

        );

        alert(

            "¡PEDIDO REGISTRADO CORRECTAMENTE!\n\n" +

            "ABARROTES PADRÓN\n\n" +

            "Número de pedido: #" +

            resultado.pedido_id + "\n\n" +

            "Artículos: " +

            resultado.cantidad + "\n" +

            "Subtotal: " +

            formatoPrecio(resultado.subtotal) + "\n" +

            "Descuentos: " +

            formatoPrecio(resultado.descuento) + "\n" +

            "Total: " +

            formatoPrecio(resultado.total) + "\n\n" +

            "Tu pedido ha sido guardado.\n\n" +

            "¡Gracias por tu preferencia!"

        );


        // ==========================================
        // RECARGAR CATÁLOGO Y EXISTENCIAS
        // ==========================================

        window.location.reload();


    } catch (error) {

        console.error(

            "Error al registrar el pedido:",

            error

        );

        guardarCarrito();

        notificar(

            "No se pudo confirmar el resultado del pedido.",

            "danger"

        );

        alert(

            "No se pudo confirmar el resultado de tu pedido.\n\n" +

            "Tu carrito permanece guardado.\n\n" +

            "Verifica con el administrador si el pedido se registró " +

            "antes de volver a enviarlo, para evitar duplicados."

        );


    } finally {

        procesandoPedido = false;

        boton.innerHTML = contenidoOriginal;

        actualizarCarrito();

        mostrarCarrito();

    }

}


// ==========================================
// FIN DEL SISTEMA ABARROTES PADRÓN
// ==========================================
