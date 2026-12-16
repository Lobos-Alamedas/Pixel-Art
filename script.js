const inputClase = document.getElementById('inputClase');
const inputPng = document.getElementById('inputPng');
const mensajeError = document.getElementById('mensajeError');
const panelResultados = document.getElementById('panelResultados');

const datoNombre = document.getElementById('datoNombre');
const datoDimensiones = document.getElementById('datoDimensiones');
const datoEmmet = document.getElementById('datoEmmet');
const imagenPreview = document.getElementById('imagenPreview');
const tablaPixeles = document.getElementById('tablaPixeles');

const btnDescargarHtml = document.getElementById('btnDescargarHtml');
const btnDescargarCss = document.getElementById('btnDescargarCss');

let imagenActual = null;
let htmlGenerado = '';
let cssGenerado = '';

// Limpiar el nombre de clase para que sea válido en CSS (sin espacios)
function obtenerNombreClaseValido() {
  const texto = inputClase.value.trim().replace(/\s+/g, '-');
  return texto || 'pixel-art';
}

// Actualizar la abreviatura y los códigos si el usuario cambia el nombre de la clase después de subir la imagen
inputClase.addEventListener('input', () => {
  if (imagenActual) {
    procesarImagen(imagenActual.img, imagenActual.nombre, imagenActual.url);
  }
});

inputPng.addEventListener('change', (evento) => {
  const archivo = evento.target.files[0];

  mensajeError.classList.add('oculto');
  panelResultados.classList.add('oculto');

  if (!archivo) return;

  if (archivo.type !== 'image/png') {
    mensajeError.textContent = 'Formato no válido. Selecciona únicamente un archivo .png';
    mensajeError.classList.remove('oculto');
    inputPng.value = '';
    return;
  }

  const lector = new FileReader();

  lector.onload = (e) => {
    const urlImagen = e.target.result;
    const imgTemporal = new Image();

    imgTemporal.onload = () => {
      imagenActual = { img: imgTemporal, nombre: archivo.name, url: urlImagen };
      procesarImagen(imgTemporal, archivo.name, urlImagen);
      panelResultados.classList.remove('oculto');
    };

    imgTemporal.src = urlImagen;
  };

  lector.readAsDataURL(archivo);
});

function procesarImagen(imagen, nombreArchivo, urlImagen) {
  const columnas = imagen.width;  // C
  const filas = imagen.height;    // R
  const clasePrincipal = obtenerNombreClaseValido();

  // Actualizar interfaz
  datoNombre.textContent = nombreArchivo;
  datoDimensiones.textContent = `${columnas} columnas (C) × ${filas} filas (R)`;
  datoEmmet.textContent = `.${clasePrincipal}>.C$*${columnas}>.R$*${filas}`;
  imagenPreview.src = urlImagen;

  // Extraer píxeles mediante Canvas
  const canvas = document.createElement('canvas');
  canvas.width = columnas;
  canvas.height = filas;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(imagen, 0, 0);

  const datosImagen = ctx.getImageData(0, 0, columnas, filas).data;

  // Preparar construcción de HTML, CSS y vista previa de tabla
  const lineasHtml = [
    '<!DOCTYPE html>',
    '<html lang="es">',
    '<head>',
    '  <meta charset="UTF-8">',
    `  <title>${clasePrincipal}</title>`,
    '  <link rel="stylesheet" href="estilos.css">',
    '</head>',
    '<body>',
    `  <div class="${clasePrincipal}">`
  ];

  const lineasCss = [
    `/* Estructura generada para: .${clasePrincipal}>.C$*${columnas}>.R$*${filas} */`,
    `.${clasePrincipal} {`,
    '  display: flex;',
    '  width: fit-content;',
    '}',
    '',
    `.${clasePrincipal} > div {`,
    '  display: flex;',
    '  flex-direction: column;',
    '}',
    '',
    `.${clasePrincipal} > div > div {`,
    '  width: 10px; /* Tamaño de cada píxel */',
    '  height: 10px;',
    '}',
    ''
  ];

  tablaPixeles.innerHTML = '';
  const fragmentoTabla = document.createDocumentFragment();
  let contadorMuestra = 0;

  // Recorrer por Columnas (C1..Cn) y dentro por Filas (R1..Rn)
  // para coincidir exactamente con .clase>.C$*columnas>.R$*filas
  for (let c = 1; c <= columnas; c++) {
    lineasHtml.push(`    <div class="C${c}">`);

    for (let r = 1; r <= filas; r++) {
      lineasHtml.push(`      <div class="R${r}"></div>`);

      // Calcular posición en el arreglo lineal de ImageData (base 0)
      const x = c - 1;
      const y = r - 1;
      const indice = (y * columnas + x) * 4;

      const red = datosImagen[indice];
      const green = datosImagen[indice + 1];
      const blue = datosImagen[indice + 2];
      const alpha = +(datosImagen[indice + 3] / 255).toFixed(3);

      const selector = `.${clasePrincipal} .C${c} .R${r}`;
      const colorRgba = `rgba(${red}, ${green}, ${blue}, ${alpha})`;

      // Agregar regla CSS solo si el píxel no es completamente transparente (opcional, ahorra espacio)
      if (alpha > 0) {
        lineasCss.push(`${selector} { background-color: ${colorRgba}; }`);
      }

      // Llenar tabla de muestra (primeros 100 píxeles)
      if (contadorMuestra < 100) {
        const filaTabla = document.createElement('tr');
        filaTabla.innerHTML = `
          <td><code>${selector}</code></td>
          <td><span class="cuadro-color" style="background-color: ${colorRgba};"></span></td>
          <td>${colorRgba}</td>
        `;
        fragmentoTabla.appendChild(filaTabla);
        contadorMuestra++;
      }
    }

    lineasHtml.push('    </div>');
  }

  lineasHtml.push('  </div>', '</body>', '</html>');

  htmlGenerado = lineasHtml.join('\n');
  cssGenerado = lineasCss.join('\n');
  tablaPixeles.appendChild(fragmentoTabla);
}

// Función genérica para descargar archivos de texto
function descargarArchivo(contenido, nombreArchivo, tipoMime) {
  if (!contenido) return;
  const blob = new Blob([contenido], { type: tipoMime });
  const url = URL.createObjectURL(blob);
  const enlace = document.createElement('a');
  enlace.href = url;
  enlace.download = nombreArchivo;
  enlace.click();
  URL.revokeObjectURL(url);
}

btnDescargarHtml.addEventListener('click', () => {
  descargarArchivo(htmlGenerado, 'index.html', 'text/html');
});

btnDescargarCss.addEventListener('click', () => {
  descargarArchivo(cssGenerado, 'estilos.css', 'text/css');
});