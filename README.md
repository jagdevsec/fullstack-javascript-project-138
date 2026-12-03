# Cargador de Páginas

[![hexlet-check](https://github.com/jagdevsec/fullstack-javascript-project-138/actions/workflows/hexlet-check.yml/badge.svg)](https://github.com/jagdevsec/fullstack-javascript-project-138/actions)
[![ci](https://github.com/jagdevsec/fullstack-javascript-project-138/actions/workflows/ci.yml/badge.svg)](https://github.com/jagdevsec/fullstack-javascript-project-138/actions/workflows/ci.yml)

A nivel básico, aprenderás a trabajar con código asincrónico en JavaScript, escribir pruebas con Mock / Stub, manejar errores y excepciones, DOM, promesas, async / await, y trabajar con HTTP.

Proyecto de aprendizaje de Códica: https://app.codica.la/programs/fullstack-javascript
Así debería funcionar: https://asciinema.org/a/dVKok25V5xW2SkjMF4LE8fZOw

## Stack

- JavaScript

## Instalación

```bash
git clone https://github.com/jagdevsec/fullstack-javascript-project-138.git
cd fullstack-javascript-project-138
npm ci
npm link
```

## Uso

Descarga una página y la guarda en el directorio indicado (por defecto, el directorio actual). Muestra la ruta completa del archivo guardado.

```bash
page-loader --output /var/tmp https://codica.la/cursos
/var/tmp/codica-la-cursos.html
```

```bash
page-loader -h
```

Como biblioteca:

```js
import pageLoader from "@hexlet/code";

pageLoader("https://codica.la/cursos", "/var/tmp").then((filepath) => console.log(filepath));
```

### Progreso de la descarga

Los recursos se descargan en paralelo con [listr](https://github.com/SamVerschueren/listr) (`concurrent: true`), que muestra en la terminal el estado de cada descarga:

```bash
$ page-loader --output /var/tmp https://codica.la/cursos
 ✔ https://codica.la/assets/professions/nodejs.png
 ✔ https://codica.la/assets/application.css
 ✔ https://codica.la/packs/js/runtime.js
/var/tmp/codica-la-cursos.html
```

### Depuración

La biblioteca registra sus eventos con [debug](https://github.com/debug-js/debug) en el namespace `page-loader`. Las peticiones de axios se registran en el namespace `axios` (con `axios-debug-log`).

```bash
DEBUG=page-loader page-loader --output /var/tmp https://codica.la/cursos
DEBUG=page-loader,axios page-loader --output /var/tmp https://codica.la/cursos
```

nock usa el registro de Node, así que sus logs se activan con `NODE_DEBUG`. Para ejecutar las pruebas con todos los logs:

```bash
npm run test:debug   # DEBUG=page-loader,axios NODE_DEBUG=nock:*
```

### Errores

La biblioteca rechaza la promesa con un mensaje claro cuando algo falla; la utilidad lo muestra en `stderr` y termina con código `1`:

- respuestas HTTP distintas de `200` o fallos de red al descargar la página o sus recursos;
- directorio de salida inexistente, que no es un directorio o sin permisos de escritura.

```bash
$ page-loader --output /no-existe https://codica.la/cursos
Output directory /no-existe does not exist
$ page-loader https://codica.la/no-existe
Failed to load page https://codica.la/no-existe: request failed with status code 404
```

### Grabaciones

- Instalación y descarga con progreso (listr, descargas concurrentes): [https://asciinema.org/a/UY3TFj7zwHFl10Do](https://asciinema.org/a/UY3TFj7zwHFl10Do)
- Manejo de errores (directorio inexistente y página 404): [https://asciinema.org/a/WGDME3Jaxni5izEm](https://asciinema.org/a/WGDME3Jaxni5izEm)
- Logs de depuración de `page-loader` y `axios`: [https://asciinema.org/a/iKH0LfHHHbzqc3CL](https://asciinema.org/a/iKH0LfHHHbzqc3CL)
- Descarga de una página con sus recursos locales (imágenes, estilos y scripts): [https://asciinema.org/a/6H6tXfCBXzNlwKrD](https://asciinema.org/a/6H6tXfCBXzNlwKrD)
- Descarga de una página con sus imágenes: [https://asciinema.org/a/xKtWoGdPMZd4YrjA](https://asciinema.org/a/xKtWoGdPMZd4YrjA)
- Descarga de una página: [https://asciinema.org/a/KHxTkk7TqGAzA6Ch](https://asciinema.org/a/KHxTkk7TqGAzA6Ch)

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

[Códica](https://app.codica.la/) es una escuela de programación: programas de aprendizaje propios con práctica, apoyo de mentores y proyectos reales que quedan en su currículum. Este repositorio es uno de esos proyectos.
