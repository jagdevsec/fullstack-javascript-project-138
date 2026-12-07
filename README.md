# Cargador de páginas

[![hexlet-check](https://github.com/jagdevsec/fullstack-javascript-project-138/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/jagdevsec/fullstack-javascript-project-138/actions)
[![ci](https://github.com/jagdevsec/fullstack-javascript-project-138/actions/workflows/ci.yml/badge.svg)](https://github.com/jagdevsec/fullstack-javascript-project-138/actions/workflows/ci.yml)

`page-loader` es una utilidad de línea de comandos que descarga una página web junto con sus imágenes, estilos y scripts, y la guarda en disco para poder abrirla sin conexión. También se puede usar como biblioteca.

[![Descarga de una página con el progreso de cada recurso](https://asciinema.org/a/UY3TFj7zwHFl10Do.svg)](https://asciinema.org/a/UY3TFj7zwHFl10Do)

## Funcionalidades

- Descarga el HTML y los recursos del mismo dominio (`img`, `link` y `script`).
- Reescribe los enlaces del HTML para que apunten a los archivos guardados.
- Descarga los recursos en paralelo y muestra el progreso de cada uno.
- Informa de los errores de red y de disco con mensajes claros y termina con código `1`.
- Registros de depuración opcionales con la variable `DEBUG`.

## Stack

- JavaScript (módulos ES, promesas) sobre Node.js
- [axios](https://axios-http.com/) para las peticiones y [cheerio](https://cheerio.js.org/) para analizar el HTML
- [commander](https://www.npmjs.com/package/commander), [listr](https://github.com/SamVerschueren/listr) y [debug](https://github.com/debug-js/debug)
- Vitest y [nock](https://github.com/nock/nock) con umbral de cobertura del 80 %, oxlint, oxfmt y GitHub Actions

## Cómo está hecho

- **Nombres de archivo a partir de la URL.** `https://codica.la/cursos` se guarda como `codica-la-cursos.html` y sus recursos en la carpeta `codica-la-cursos_files/`.
- **Orden de las operaciones.** Primero se comprueba el directorio de salida, después se descarga la página, se descargan los recursos en paralelo y solo al final se escribe el HTML. Si una descarga falla, no se escribe un HTML que apunte a archivos que no existen.
- **Errores con contexto.** Los fallos de red y del sistema de archivos se convierten en mensajes que dicen qué recurso o qué ruta falló, y conservan el error original en `cause`.
- **Pruebas sin red ni disco reales.** nock simula las respuestas HTTP y cada prueba escribe en un directorio temporal.

## Instalación

Requisitos: Node.js 22 o superior y npm.

```bash
git clone https://github.com/jagdevsec/fullstack-javascript-project-138.git
cd fullstack-javascript-project-138
npm ci
npm link
```

## Uso

La página se guarda en el directorio indicado (por defecto, el actual) y al terminar se muestra la ruta del archivo.

```bash
$ page-loader --output /var/tmp https://codica.la/cursos
 ✔ https://codica.la/assets/professions/nodejs.png
 ✔ https://codica.la/assets/application.css
 ✔ https://codica.la/packs/js/runtime.js
/var/tmp/codica-la-cursos.html
```

| Opción               | Descripción           |
| -------------------- | --------------------- |
| `-o, --output [dir]` | Directorio de salida. |
| `-V, --version`      | Muestra la versión.   |
| `-h, --help`         | Muestra la ayuda.     |

Como biblioteca:

```js
import pageLoader from "@hexlet/code";

pageLoader("https://codica.la/cursos", "/var/tmp").then((filepath) => console.log(filepath));
```

### Errores

La biblioteca rechaza la promesa con un mensaje claro; la utilidad lo muestra en `stderr` y termina con código `1`:

- respuestas HTTP distintas de `200` o fallos de red al descargar la página o sus recursos;
- directorio de salida inexistente, que no es un directorio o sin permisos de escritura.

```bash
$ page-loader --output /no-existe https://codica.la/cursos
Output directory /no-existe does not exist
$ page-loader https://codica.la/no-existe
Failed to load page https://codica.la/no-existe: request failed with status code 404
```

### Depuración

Los eventos de la biblioteca se registran con debug en el namespace `page-loader` y las peticiones de axios en el namespace `axios`.

```bash
DEBUG=page-loader,axios page-loader --output /var/tmp https://codica.la/cursos
```

Para ejecutar las pruebas con todos los registros, incluidos los de nock:

```bash
npm run test:debug
```

### Grabaciones

- [Instalación y descarga con progreso](https://asciinema.org/a/UY3TFj7zwHFl10Do)
- [Manejo de errores (directorio inexistente y página 404)](https://asciinema.org/a/WGDME3Jaxni5izEm)
- [Registros de depuración de `page-loader` y `axios`](https://asciinema.org/a/iKH0LfHHHbzqc3CL)
- [Descarga de una página con imágenes, estilos y scripts](https://asciinema.org/a/6H6tXfCBXzNlwKrD)
- [Descarga de una página con sus imágenes](https://asciinema.org/a/xKtWoGdPMZd4YrjA)
- [Descarga de una página](https://asciinema.org/a/KHxTkk7TqGAzA6Ch)

## Desarrollo

```bash
make install        # instala las dependencias
make lint           # ejecuta oxlint
make format-check   # comprueba el formato con oxfmt
make test           # ejecuta las pruebas con Vitest
make test-coverage  # ejecuta las pruebas y comprueba el umbral de cobertura
```

---

<details>
<summary>Pruebas automáticas de Códica</summary>

Las pruebas se ejecutan en cada commit. El archivo `.github/workflows/hexlet-check.yml` es el responsable de ejecutarlas: no lo elimine ni lo renombre, y no cambie el nombre del repositorio.

</details>

## Acerca de Códica

Este repositorio es uno de los proyectos del programa [Desarrollo Fullstack con JavaScript](https://app.codica.la/programs/fullstack-javascript) de [Códica](https://app.codica.la/), una escuela de programación con práctica, apoyo de mentores y proyectos reales.
