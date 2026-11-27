// ==========================================
// ABARROTES PADRÓN
// SISTEMA DE CARRITO Y CATÁLOGO
// ==========================================

let carrito = [];
let categoriaActual = "todas";
let temporizadorNotificacion;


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

        if (!boton || boton.disabled) return;

        agregarAlCarrito(obtenerDatosProducto(boton));

    });


    // ABRIR CARRITO

    const modal = document.getElementById("modalCarrito");

    if (modal) {

        modal.addEventListener("show.bs.modal", function () {

            sincronizarCarrito();
            actualizarCarrito();
            mostrarCarrito();

        });

    }


    // FINALIZAR PEDIDO

    const finalizar = document.getElementById("finalizar-pedido");

    if (finalizar) {

        finalizar.addEventListener("click", finalizarPedido);

    }

});


// ==========================================
// CONVERTIR PRECIOS
// ==========================================

function convertirPrecio(valor) {

    if (valor === undefined || valor === null || valor === "") {

        return NaN;

    }

    return Number(
        String(valor).trim().replace(",", ".")
    );

}


// ==========================================
// OBTENER DATOS DEL PRODUCTO
// ==========================================

function obtenerDatosProducto(boton) {

    const precio = convertirPrecio(
        boton.dataset.precioFinal ||
        boton.dataset.precioOferta ||
        boton.dataset.precio
    );

    let precioOriginal = convertirPrecio(
        boton.dataset.precioOriginal
    );

    if (
        !Number.isFinite(precioOriginal) ||
        precioOriginal < precio
    ) {

        precioOriginal = precio;

    }

    const tarjeta = boton.closest(".producto-card");

    const imagen = tarjeta
        ? tarjeta.querySelector(".producto-imagen img")
        : null;

    return {

        id: String(boton.dataset.id),

        nombre: boton.dataset.nombre || "Producto",

        precio: precio,

        precioOriginal: precioOriginal,

        stock: Number(boton.dataset.stock),

        imagen: boton.dataset.imagen ||
            (imagen ? imagen.src : "")

    };

}


// ==========================================
// NORMALIZAR TEXTO
// ==========================================

function normalizarTexto(texto) {

    return String(texto)
        .toLowerCase()
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim();

}


// ==========================================
// BUSCADOR Y FILTROS
// ==========================================

function filtrarProductos() {

    const buscador = document.getElementById("buscador");

    const texto = normalizarTexto(
        buscador ? buscador.value : ""
    );

    const productos = document.querySelectorAll(".producto-card");

    let visibles = 0;

    productos.forEach(function (producto) {

        const nombreElemento = producto.querySelector(".producto-nombre");

        const nombre = normalizarTexto(
            nombreElemento
                ? nombreElemento.textContent
                : producto.textContent
        );

        const categoria = normalizarTexto(
            producto.dataset.categoria || ""
        );

        const coincideNombre =
            nombre.includes(texto) ||
            categoria.includes(texto);

        const coincideCategoria =
            categoriaActual === "todas" ||
            categoria === normalizarTexto(categoriaActual);

        const visible = coincideNombre && coincideCategoria;

        producto.style.display = visible ? "" : "none";

        if (visible) visibles++;

    });


    let mensaje = document.getElementById("sin-resultados");

    const contenedor = document.getElementById("contenedor-productos");

    if (!contenedor) return;

    if (!mensaje) {

        mensaje = document.createElement("div");

        mensaje.id = "sin-resultados";

        mensaje.className = "col-12";

        mensaje.innerHTML = `
            <div class="card border-0 shadow-sm text-center p-5">

                <i class="bi bi-search display-4 text-muted"></i>

                <h4 class="mt-3">
                    No encontramos productos
                </h4>

                <p class="text-muted mb-0">
                    Intenta buscar otro producto o categoría.
                </p>

            </div>
        `;

        contenedor.appendChild(mensaje);

    }

    mensaje.style.display =
        productos.length > 0 && visibles === 0
            ? ""
            : "none";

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

        console.warn("No se pudo guardar el carrito.", error);

    }

}


// ==========================================
// FORMATO DE MONEDA
// ==========================================

function formatoPrecio(precio) {

    return Number(precio).toLocaleString("es-MX", {

        style: "currency",

        currency: "MXN"

    });

}


// ==========================================
// SINCRONIZAR CARRITO
// ==========================================

function sincronizarCarrito() {

    const contenedor = document.getElementById("contenedor-productos");

    if (!contenedor) return;

    const botones = contenedor.querySelectorAll(".agregar-carrito");

    const catalogo = new Map();

    botones.forEach(function (boton) {

        const datos = obtenerDatosProducto(boton);

        catalogo.set(datos.id, datos);

    });

    const sincronizados = new Map();

    carrito.forEach(function (producto) {

        const actual = catalogo.get(String(producto.id));

        if (
            !actual ||
            !Number.isFinite(actual.precio) ||
            actual.precio < 0 ||
            !Number.isInteger(actual.stock) ||
            actual.stock <= 0
        ) {

            return;

        }

        const anterior = sincronizados.get(actual.id);

        const cantidad = Math.min(

            Number(producto.cantidad) +
            (anterior ? anterior.cantidad : 0),

            actual.stock

        );

        if (cantidad > 0) {

            sincronizados.set(actual.id, {

                ...actual,

                cantidad: cantidad

            });

        }

    });

    carrito = Array.from(sincronizados.values());

    guardarCarrito();

}


// ==========================================
// AGREGAR PRODUCTOS
// ==========================================

function agregarAlCarrito(datos) {

    if (
        !Number.isFinite(datos.precio) ||
        datos.precio < 0
    ) {

        notificar("El precio no es válido.", "danger");

        return;

    }

    if (
        !Number.isInteger(datos.stock) ||
        datos.stock <= 0
    ) {

        notificar("Este producto está agotado.", "danger");

        return;

    }

    const producto = carrito.find(function (item) {

        return String(item.id) === String(datos.id);

    });

    if (producto) {

        if (producto.cantidad >= datos.stock) {

            notificar(
                "No hay más existencias disponibles.",
                "warning"
            );

            return;

        }

        const cantidad = producto.cantidad + 1;

        Object.assign(producto, datos);

        producto.cantidad = cantidad;

    } else {

        carrito.push({

            ...datos,

            cantidad: 1

        });

    }

    refrescarCarrito();

    notificar(

        datos.nombre + " agregado a tu pedido.",

        "success"

    );

}


// ==========================================
// ACTUALIZAR CARRITO
// ==========================================

function refrescarCarrito() {

    guardarCarrito();
    actualizarCarrito();
    mostrarCarrito();

}


function actualizarCarrito() {

    const total = carrito.reduce(function (suma, producto) {

        return suma + Number(producto.cantidad);

    }, 0);

    const contador = document.getElementById("contador-carrito");

    if (contador) {

        contador.textContent = total;

        if (typeof contador.animate === "function") {

            contador.animate(

                [
                    { transform: "translate(-50%, -50%) scale(1)" },
                    { transform: "translate(-50%, -50%) scale(1.3)" },
                    { transform: "translate(-50%, -50%) scale(1)" }
                ],

                {
                    duration: 250
                }

            );

        }

    }

    const finalizar = document.getElementById("finalizar-pedido");

    if (finalizar) {

        finalizar.disabled = carrito.length === 0;

    }

}


// ==========================================
// AUMENTAR CANTIDAD
// ==========================================

function aumentarCantidad(indice) {

    const producto = carrito[indice];

    if (!producto) return;

    if (producto.cantidad >= producto.stock) {

        notificar(

            "Alcanzaste el límite de existencias.",

            "warning"

        );

        return;

    }

    producto.cantidad++;

    refrescarCarrito();

}


// ==========================================
// DISMINUIR CANTIDAD
// ==========================================

function disminuirCantidad(indice) {

    const producto = carrito[indice];

    if (!producto) return;

    if (producto.cantidad > 1) {

        producto.cantidad--;

    } else {

        carrito.splice(indice, 1);

    }

    refrescarCarrito();

}


// ==========================================
// ELIMINAR PRODUCTO
// ==========================================

function eliminarDelCarrito(indice) {

    const producto = carrito[indice];

    if (!producto) return;

    carrito.splice(indice, 1);

    refrescarCarrito();

    notificar(

        producto.nombre + " eliminado del pedido.",

        "danger"

    );

}


// ==========================================
// VACIAR CARRITO
// ==========================================

function vaciarCarrito() {

    if (carrito.length === 0) return;

    const confirmar = confirm(

        "¿Deseas eliminar todos los productos de tu carrito?"

    );

    if (!confirmar) return;

    carrito = [];

    refrescarCarrito();

    notificar("Tu carrito se ha vaciado.", "success");

}


// ==========================================
// CALCULAR TOTALES
// ==========================================

function calcularTotales() {

    let subtotalCentavos = 0;
    let totalCentavos = 0;
    let cantidad = 0;

    carrito.forEach(function (producto) {

        subtotalCentavos +=
            Math.round(producto.precioOriginal * 100) *
            producto.cantidad;

        totalCentavos +=
            Math.round(producto.precio * 100) *
            producto.cantidad;

        cantidad += producto.cantidad;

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
// MOSTRAR CARRITO
// ==========================================

function mostrarCarrito() {

    const lista = document.getElementById("lista-carrito");

    const totalElemento = document.getElementById("total-carrito");

    if (!lista || !totalElemento) return;

    lista.innerHTML = "";

    const resumenAnterior = document.getElementById("resumen-descuentos");

    if (resumenAnterior) {

        resumenAnterior.remove();

    }


    // CARRITO VACÍO

    if (carrito.length === 0) {

        lista.innerHTML = `
            <div class="text-center py-5">

                <i class="bi bi-cart-x display-2 text-muted"></i>

                <h5 class="fw-bold mt-3">
                    Tu carrito está vacío
                </h5>

                <p class="text-muted">
                    Agrega tus productos favoritos.
                </p>

                <button type="button"
                        class="btn btn-danger"
                        data-bs-dismiss="modal">

                    <i class="bi bi-bag"></i>
                    Explorar productos

                </button>

            </div>
        `;

        totalElemento.textContent = "0.00";

        return;

    }


    // ENCABEZADO DEL CARRITO

    const encabezado = document.createElement("div");

    encabezado.className =
        "d-flex justify-content-between align-items-center mb-3";

    encabezado.innerHTML = `

        <span class="text-muted small">

            ${carrito.length} productos diferentes

        </span>

        <button type="button"
                class="btn btn-outline-danger btn-sm vaciar-carrito">

            <i class="bi bi-trash"></i>
            Vaciar carrito

        </button>

    `;

    encabezado.querySelector(".vaciar-carrito")
        .addEventListener("click", vaciarCarrito);

    lista.appendChild(encabezado);


    // PRODUCTOS DEL CARRITO

    carrito.forEach(function (producto, indice) {

        const subtotal =
            Math.round(producto.precio * 100) *
            producto.cantidad / 100;

        const tieneDescuento =
            producto.precioOriginal > producto.precio;

        const fila = document.createElement("div");

        fila.className =
            "card border shadow-sm mb-3 rounded-3";

        fila.innerHTML = `

            <div class="card-body p-3">

                <div class="row align-items-center g-3">

                    <div class="col-3 col-md-2 text-center imagen-carrito">

                        <i class="bi bi-bag-check fs-2 text-danger"></i>

                    </div>

                    <div class="col-9 col-md-4">

                        <h6 class="fw-bold mb-1 nombre-carrito"></h6>

                        ${tieneDescuento ? `

                            <small class="text-muted text-decoration-line-through">

                                ${formatoPrecio(producto.precioOriginal)}

                            </small>

                            <span class="badge bg-success ms-1">

                                Oferta

                            </span>

                        ` : ""}

                        <div class="fw-bold text-danger">

                            ${formatoPrecio(producto.precio)}

                        </div>

                        <small class="text-muted">

                            Disponibles: ${producto.stock}

                        </small>

                    </div>

                    <div class="col-6 col-md-3">

                        <div class="input-group input-group-sm">

                            <button type="button"
                                    class="btn btn-outline-secondary disminuir"
                                    aria-label="Disminuir cantidad">

                                <i class="bi bi-dash"></i>

                            </button>

                            <input type="text"
                                   class="form-control text-center fw-bold"
                                   value="${producto.cantidad}"
                                   aria-label="Cantidad"
                                   readonly>

                            <button type="button"
                                    class="btn btn-outline-secondary aumentar"
                                    aria-label="Aumentar cantidad"
                                    ${producto.cantidad >= producto.stock ? "disabled" : ""}>

                                <i class="bi bi-plus"></i>

                            </button>

                        </div>

                    </div>

                    <div class="col-4 col-md-2 text-end">

                        <small class="text-muted">
                            Subtotal
                        </small>

                        <div class="fw-bold text-danger">

                            ${formatoPrecio(subtotal)}

                        </div>

                    </div>

                    <div class="col-2 col-md-1 text-end">

                        <button type="button"
                                class="btn btn-outline-danger btn-sm eliminar"
                                aria-label="Eliminar producto">

                            <i class="bi bi-trash"></i>

                        </button>

                    </div>

                </div>

            </div>

        `;


        fila.querySelector(".nombre-carrito").textContent =
            producto.nombre;


        // MOSTRAR FOTOGRAFÍA

        if (producto.imagen) {

            const contenedorImagen =
                fila.querySelector(".imagen-carrito");

            const imagen = document.createElement("img");

            try {

                const url = new URL(
                    producto.imagen,
                    window.location.href
                );

                if (
                    url.protocol === "http:" ||
                    url.protocol === "https:"
                ) {

                    imagen.src = url.href;

                    imagen.alt = producto.nombre;

                    imagen.className = "img-fluid rounded";

                    imagen.style.cssText = `
                        width: 70px;
                        height: 70px;
                        object-fit: contain;
                    `;

                    imagen.addEventListener("error", function () {

                        imagen.remove();

                        contenedorImagen.innerHTML = `
                            <i class="bi bi-bag-check fs-2 text-danger"></i>
                        `;

                    });

                    contenedorImagen.innerHTML = "";

                    contenedorImagen.appendChild(imagen);

                }

            } catch (error) {

                console.warn("Imagen no válida.");

            }

        }


        // BOTONES DE CANTIDAD

        fila.querySelector(".disminuir")
            .addEventListener("click", function () {

                disminuirCantidad(indice);

            });


        fila.querySelector(".aumentar")
            .addEventListener("click", function () {

                aumentarCantidad(indice);

            });


        fila.querySelector(".eliminar")
            .addEventListener("click", function () {

                eliminarDelCarrito(indice);

            });


        lista.appendChild(fila);

    });


    // RESUMEN DE COMPRA

    const totales = calcularTotales();

    const resumen = document.createElement("div");

    resumen.id = "resumen-descuentos";

    resumen.className = "border-top pt-3 mt-3";

    resumen.innerHTML = `

        <div class="d-flex justify-content-between mb-2">

            <span class="text-muted">
                Cantidad de artículos
            </span>

            <strong>
                ${totales.cantidad}
            </strong>

        </div>

        <div class="d-flex justify-content-between mb-2">

            <span>
                Subtotal
            </span>

            <strong>
                ${formatoPrecio(totales.subtotal)}
            </strong>

        </div>

        ${totales.ahorro > 0 ? `

            <div class="d-flex justify-content-between text-success mb-2">

                <span>

                    <i class="bi bi-tag-fill"></i>
                    Descuentos

                </span>

                <strong>

                    -${formatoPrecio(totales.ahorro)}

                </strong>

            </div>

            <div class="alert alert-success py-2 mt-3 mb-0">

                <i class="bi bi-piggy-bank"></i>

                ¡Estás ahorrando

                <strong>

                    ${formatoPrecio(totales.ahorro)}

                </strong>

                en tu compra!

            </div>

        ` : ""}

    `;

    lista.appendChild(resumen);

    totalElemento.textContent = totales.total.toFixed(2);

}


// ==========================================
// NOTIFICACIONES
// ==========================================

function notificar(mensaje, tipo = "success") {

    const anterior = document.getElementById("notificacion-tienda");

    if (anterior) {

        anterior.remove();

    }

    clearTimeout(temporizadorNotificacion);

    const notificacion = document.createElement("div");

    notificacion.id = "notificacion-tienda";

    notificacion.className =
        "alert alert-" + tipo +
        " shadow-lg d-flex align-items-center gap-3";

    notificacion.setAttribute("role", "status");

    notificacion.style.cssText = `

        position: fixed;

        top: 20px;

        right: 20px;

        z-index: 9999;

        width: max-content;

        max-width: calc(100vw - 40px);

        border-radius: 12px;

        padding: 16px 20px;

    `;

    const icono = document.createElement("i");

    if (tipo === "success") {

        icono.className = "bi bi-check-circle-fill fs-4";

    } else if (tipo === "warning") {

        icono.className = "bi bi-exclamation-triangle-fill fs-4";

    } else {

        icono.className = "bi bi-info-circle-fill fs-4";

    }

    const texto = document.createElement("span");

    texto.textContent = mensaje;

    notificacion.appendChild(icono);

    notificacion.appendChild(texto);

    document.body.appendChild(notificacion);

    temporizadorNotificacion = setTimeout(function () {

        notificacion.remove();

    }, 3000);

}


// ==========================================
// FINALIZAR PEDIDO
// ==========================================

function finalizarPedido() {

    sincronizarCarrito();

    refrescarCarrito();

    if (carrito.length === 0) {

        notificar("Tu carrito está vacío.", "warning");

        return;

    }

    const totales = calcularTotales();

    alert(

        "ABARROTES PADRÓN\n\n" +

        "RESUMEN DE TU PEDIDO\n\n" +

        "Artículos: " + totales.cantidad + "\n" +

        "Subtotal: " + formatoPrecio(totales.subtotal) + "\n" +

        "Descuentos: " + formatoPrecio(totales.ahorro) + "\n" +

        "Total: " + formatoPrecio(totales.total) + "\n\n" +

        "El registro de pedidos estará disponible próximamente."

    );

}