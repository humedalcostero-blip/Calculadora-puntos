# A la mesa · Marcador de juegos

Calculadora en español para llevar los puntos de tus juegos desde el celular. Incluye Catán, 7 Wonders, UNO, Carioca, dominó, puntos con meta, puntuación libre y juegos personalizados.

**Esta carpeta está lista para subir a GitHub. No necesitas instalar paquetes ni ejecutar una construcción para publicarla.**

## Subir a GitHub y activar la calculadora

1. Crea un repositorio en GitHub. Para utilizar GitHub Pages con el plan gratuito, elige un repositorio público.
2. Abre el repositorio y elige **Add file → Upload files**. Si está vacío, utiliza el enlace para subir archivos existentes.
3. Sube **todo el contenido de esta carpeta**, conservando `docs/` y `tests/`. `index.html` debe quedar directamente en la raíz del repositorio, no dentro de `para-github/`. Si descargaste el ZIP, descomprímelo primero: subir el ZIP solo no publica la calculadora.
4. Guarda la subida con **Commit changes** en la rama `main`.
5. Entra en **Settings → Pages**.
6. En **Build and deployment → Source**, elige **Deploy from a branch**.
7. Selecciona la rama **main**, la carpeta **/(root)** y pulsa **Save**.
8. Cuando termine la publicación, GitHub mostrará el enlace de tu calculadora en esa misma pantalla.

Incluye el archivo `.nojekyll`, aunque tu explorador lo muestre como oculto. Si no aparece al subir, puedes crearlo desde **Add file → Create new file** con ese nombre exacto. Puede estar vacío o contener una línea de texto.

La dirección suele tener la forma `https://TU-USUARIO.github.io/TU-REPOSITORIO/`. Los recursos utilizan rutas relativas, por lo que funcionan dentro de la carpeta del repositorio.

[Instrucciones oficiales de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site).

## Archivos organizados

```text
.
├── index.html             Página principal
├── styles.css             Diseño adaptable y temas claro/oscuro
├── catan.js               Configuración, escenarios y controles de Catán
├── app.js                 Interfaz, partidas y navegación
├── score-engine.js        Cálculos y validaciones
├── icon.svg               Icono de la aplicación
├── manifest.webmanifest   Configuración para pantalla de inicio
├── sw.js                  Caché para uso sin conexión
├── .nojekyll              Publicación estática en GitHub Pages
├── .gitignore             Exclusiones para desarrollo
├── README.md              Esta guía
├── package.json           Comandos de desarrollo opcionales
├── server.cjs             Servidor local opcional
├── build.cjs              Generación opcional de archivos estáticos
├── docs/
│   ├── AUDITORIA.md        Hallazgos, mejoras y fuentes de reglas
│   └── CARIOCA.md          Secuencias y funcionamiento de Carioca
└── tests/
    ├── scoring.test.cjs   Pruebas de cálculo
    └── carioca.test.cjs   Pruebas de objetivos de Carioca
```

Los archivos de la aplicación permanecen juntos para facilitar las subidas manuales. La documentación y las pruebas están en sus propias carpetas. No se incluyen configuraciones de Sites, credenciales, copias antiguas ni archivos temporales.

## Usar la calculadora

1. Elige un juego, escribe los nombres y revisa las reglas de la partida.
2. Anota los puntos por ronda o toca un jugador para abrir su ficha.
3. Guarda la ronda o los puntos de la ficha.
4. Finaliza la partida para conservar su resultado; puedes corregirlo o jugar una revancha.

En «Tu propio juego» puedes elegir rondas o categorías con multiplicadores positivos o negativos y guardar las reglas para reutilizarlas. Carioca muestra la combinación de cada ronda: ofrece diez rondas, siete o una secuencia personalizada. La novena ronda de la secuencia inicial es Escala sucia y la décima, Escala real. Puedes editar los nombres, las descripciones y el orden antes de jugar. Consulta [la guía de Carioca](docs/CARIOCA.md).

Los valores de cartas, fichas y cierres se acuerdan en la mesa. Los puntajes se ingresan manualmente. Las partidas anteriores sin objetivos conservan sus reglas.

Catán admite 3–6 participantes (5–6 con ampliación), 7 Wonders 3–7, UNO 2–10 y los marcadores genéricos 2–12. El modo 7 Wonders corresponde al juego clásico; no incluye Duel ni Architects. Los efectos especiales de expansiones no interpretados se anotan como ajustes.

## Catán · Banco y Mesa

Selecciona 3, 4, 5 o 6 jugadores y el color de cada participante. Con 5 o 6 se indica la ampliación. Puedes activar Navegantes y Ciudades y Caballeros por separado o combinarlos. Si desmarcas ambas opciones, juegas al juego base. El inicio estándar asigna dos poblados, o un poblado y una ciudad con Ciudades y Caballeros. Desmárcalo para empezar en cero.

**Banco** conserva los asientos. Con cinco o seis personas abre en Construir. Usa Todo para ver los controles juntos o cambia a Caballeros o Navegantes según las expansiones elegidas. Cada cambio se guarda y se puede deshacer. Pulsa un nombre para editar la ficha, los logros o las cantidades.

- **↑ Ciudad** reemplaza un poblado y suma un punto neto. El botón + de ciudades de la ficha aplica la misma mejora. Para anotar ciudades iniciales o reconstruir un tablero, usa «Corregir cantidades».
- **Caballeros** muestra las fichas disponibles, inactivas y activas. Toca una ficha libre de nivel 1 para contratarla, y vuelve a tocarla para activarla. Para ascender, toca una ficha libre de rango superior o pulsa Ascender. Comprueba los recursos y requisitos en el tablero. Avanzar lleva la cuenta manual del barco bárbaro. Resolver ataque aplica el resultado, desactiva los caballeros y reinicia ese contador.
- **Navegantes** incluye tres controles por jugador.
  - **Nueva isla** registra el primer poblado. En Rumbo a nuevas orillas, Las cuatro o seis islas y A través del desierto añade también 2 puntos especiales, para un total de 3 PV. En otros escenarios añade solo el poblado. La confirmación indica el total antes de aplicarlo.
  - **Gran ruta comercial** otorga 2 PV a un único jugador. Toca al nuevo titular para transferirlos o al titular actual para retirarlos. Comprueba en el tablero a quién le corresponde.
  - **Puntos especiales** suma 1 PV por toque. El total incluye las bonificaciones de Nueva isla y se puede corregir en la ficha.

**Mesa** ordena la clasificación y permite abrir la ficha. Durante la partida oculta las cartas secretas del juego base en la clasificación. La ficha muestra el total completo. Pantalla completa funciona en navegadores compatibles en el mismo dispositivo.

### Metas sugeridas de Navegantes

| Escenario | Navegantes | Con Ciudades y Caballeros |
|---|---:|---:|
| Rumbo a nuevas orillas | 14 | 16 |
| Las cuatro islas o Las seis islas | 13 | 15 |
| Las islas de la niebla | 12 | 14 |
| A través del desierto | 14 | 16 |

La meta se puede editar. En Otro escenario, indica la meta final, usa los ajustes manuales y verifica en la mesa las condiciones especiales. Las sugerencias se basan en los reglamentos de 2025 de [Navegantes](https://www.catan.com/seafarers) y [Ciudades y Caballeros](https://www.catan.com/cities-knights).

Las partidas anteriores conservan sus cantidades y metas. Si ya había caballeros inactivos, anótalos una vez en la ficha, en Corregir caballeros. Las partidas anteriores de Navegantes conservan los puntos y la titularidad de la ruta. En las que no tengan un escenario registrado, las bonificaciones se anotan manualmente.

## Partidas y copias

- Las partidas y borradores se guardan en el navegador de cada dispositivo. No hay sincronización automática.
- En «Mis partidas» puedes descargar una copia JSON e importarla en otro dispositivo.
- En las opciones de partida puedes exportar los resultados a CSV.
- Deshacer y rehacer conserva hasta 40 cambios durante la sesión. Después de recargar, las rondas anteriores siguen siendo editables desde su historial.
- Si borras los datos del navegador, se eliminan sus partidas locales.
- Al pasar desde la versión privada o local a GitHub Pages, exporta e importa las partidas que quieras trasladar: cada dirección tiene su propio guardado.
- El uso sin conexión requiere una primera carga completa y un navegador compatible. Puedes añadir la aplicación a la pantalla de inicio desde el menú del navegador.

## Desarrollo opcional

La calculadora funciona sin dependencias externas. Con Node instalado:

```text
node server.cjs
```

Abre `http://127.0.0.1:4173` para usarla localmente.

```text
node --test tests/*.test.cjs
node build.cjs
```

La primera orden ejecuta las pruebas. La segunda comprueba sintaxis y crea una copia estática en `out/`; no es necesaria para la publicación desde `main` y `/(root)` descrita arriba.

Si modificas los archivos de la aplicación, cambia también el identificador `CACHE` de `sw.js` para que la siguiente carga pueda actualizar los archivos guardados sin conexión. Después de publicar, cierra las pestañas abiertas de la calculadora y vuelve a abrirla.

## Auditoría

Consulta [la auditoría](docs/AUDITORIA.md) para ver las correcciones, las pruebas realizadas, las fuentes oficiales y los límites de validación. El marcador es independiente y no está afiliado a los editores de los juegos.
