# A la mesa · Marcador de juegos

Calculadora en español para llevar los puntos de tus juegos desde el celular. Incluye Catán, 7 Wonders, UNO, Carioca, dominó, puntos con meta, puntuación libre y juegos personalizados.

[Abrir A la mesa](https://humedalcostero-blip.github.io/Calculadora-puntos/)

La web comparte las reglas y la interfaz de juego de Android 1.3.0. Las partidas se guardan en cada dispositivo y aplicación. Para llevar una partida del teléfono a la web o viceversa, exporta una copia JSON e impórtala en Mis partidas.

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
    ├── carioca.test.cjs   Objetivos de Carioca
    ├── mobile.test.cjs    Uso en el celular y resultados
    ├── retire.test.cjs    Retiro de caballeros
    └── traders.test.cjs   Mercaderes y Bárbaros y controles de Carro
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

Selecciona de 3 a 6 jugadores y un color por persona. Puedes activar Navegantes, Ciudades y Caballeros y Mercaderes y Bárbaros. Desmarca las tres para jugar al juego base. El inicio estándar asigna dos poblados. Con Ciudades y Caballeros, Carromatos o El ataque de los bárbaros, asigna un poblado y una ciudad. Desmárcalo para empezar en cero.

**Banco** conserva los asientos. La pestaña de construcciones se llama Obras cuando activas Mercaderes y Bárbaros. Elige Caballeros, Navegantes o Logros según la jugada. Todo reúne los controles por jugador. En el celular, las pestañas permiten ver más jugadores a la vez. La vista Todo reúne más opciones en cada fila y requiere desplazarse. En Banco, consulta el escenario en el menú de la partida o en Mesa. Cada cambio se guarda y se puede deshacer. Pulsa un nombre para editar la ficha, los logros o las cantidades.

- **↑ Ciudad** reemplaza un poblado y suma un punto neto. En la ficha, + aplica la misma mejora y − devuelve el poblado. Para anotar ciudades iniciales o reconstruir un tablero, usa «Corregir cantidades».
- **Caballeros** muestra las fichas disponibles, inactivas y activas. Toca una ficha libre de nivel 1 para contratarla, y vuelve a tocarla para activarla. Para ascender, toca una ficha libre de rango superior o pulsa Ascender. El escudo que toques será el destino del ascenso. Con el botón general se elige la primera ficha libre. Hay dos piezas de cada nivel. El ascenso de 2 a 3 requiere Política de nivel 3. Verifica recursos, ubicación y el límite de un ascenso por caballero por turno en el tablero.
- **Barco bárbaro** avanza con el símbolo del dado de eventos. El séptimo avance abre la vista previa con los totales de cada afectado. Si llevas el avance en el tablero físico, puedes usar Resolver ataque directamente. Al confirmar se desactivan los caballeros y se reinicia el recorrido. Deshacer revierte el ataque entero. Si te equivocaste en el último avance, cancela y usa Deshacer o Corregir último avance.
- **Defensa** suma la fuerza activa y la compara con todas las ciudades, incluidas las metrópolis. En igualdad, Catán resiste. El mayor defensor suma 1 PV. Si empatan, cada uno elige una carta de progreso de un mazo, sin sumar el punto de Defensor. Cuando ganan los bárbaros, pierden una ciudad quienes menos aportaron entre los que tienen ciudades vulnerables. Si se agotan los poblados, tumba la pieza de ciudad y reconstrúyela primero.
- **Logros** permite marcar Imprenta y Constitución al recibirlas. Solo hay una de cada una. El Mercader transfiere su punto al nuevo titular. Para la metrópolis, elige el área del primer nivel 4. Al llegar el primero al nivel 5, toca la misma área para asegurarla o tomarla. La aplicación registra al titular y sus 2 PV adicionales. Verifica los niveles reales y las ciudades disponibles en el tablero.
- **Juego base** y Navegantes sin Ciudades y Caballeros permiten anotar las cartas de victoria al revelarlas. El máximo conjunto es cinco. En Logros puedes asignar Mayor ejército con al menos 3 caballeros jugados. Comprueba en el tablero los 5 tramos continuos mínimos de la ruta, los cortes y los empates antes de cambiar el titular. Con Navegantes el control de ruta está en la pestaña de esa expansión.
- **Navegantes** incluye tres controles por jugador.
  - **Nueva isla** registra el primer poblado. En Rumbo a nuevas orillas, Las cuatro o seis islas y A través del desierto añade también 2 puntos especiales, para un total de 3 PV. En Nuevo mundo suma el poblado y 1 PV adicional. En Niebla y Otro escenario añade solo el poblado. Confirma que sea la primera construcción del jugador en esa isla o región elegible. La confirmación indica el total antes de aplicarlo.
  - **Gran ruta comercial** otorga 2 PV a un único jugador. Toca al nuevo titular para transferirlos o al titular actual para retirarlos. Comprueba en el tablero a quién le corresponde.
  - **Puntos especiales** suma 1 PV por toque. El total incluye las bonificaciones de Nueva isla y se puede corregir en la ficha.

**Mesa** ordena la clasificación y permite abrir la ficha. Durante la partida oculta las cartas secretas del juego base en la clasificación. La ficha muestra el total completo. Pantalla completa funciona en navegadores compatibles en el mismo dispositivo.

### Mercaderes y Bárbaros

Elige un escenario. Para desactivar las demás expansiones y reglas opcionales, toca «Jugar solo con esta expansión». Con cinco o seis jugadores, el Banco muestra la pareja de asientos. Toca los números para avanzar o cambia el primero en el menú de la partida.

| Escenario | Pestaña en Banco | Meta sin otras expansiones |
| --- | --- | --- |
| Mercaderes y Bárbaros | Carro registra entregas, mejoras y oro. La cuarta mejora añade 1 PV. | 13 PV |
| Los pescadores de Catán | Bota cambia la meta individual sin alterar el puntaje. | 10 PV o 11 con bota |
| Los ríos de Catán | Ríos registra puentes y oro. Anota el oro inicial y la calculadora asignará los puntos por riqueza. | 10 PV |
| La gran caravana | Caravana cuenta una vez cada edificio conectado, incluso tras mejorarlo. | 12 PV |
| El ataque de los bárbaros | Costa registra prisioneros, ocupaciones y liberaciones. | 12 PV |

En Carro puedes ajustar el número de cartas de victoria del mazo en «Nombre y otras reglas». En Pescadores comprueba la meta de la bota al combinar expansiones. Con las tres expansiones a la vez, indica la meta acordada en la mesa. Comprueba las rutas y posiciones sobre el tablero.

Para retirar un caballero en Ciudades y Caballeros, ve a Banco → Caballeros → Retirar. Elige la ficha y el motivo. Si usaste Desertor, puedes indicar quién coloca el reemplazo.

[Reglamentos y combinaciones de Mercaderes y Bárbaros](https://www.catan.com/traders-barbarians)

### Banco de Carromatos · 1.3.0

- **Peajes.** En Carro, pulsa Peaje en la fila de quien paga y toca a quien cobra. El importe inicial es un oro. Sube la cantidad si cruzaste varios tramos del mismo jugador. Deshacer revierte los dos saldos juntos.
- **Bárbaros del camino.** Pulsa una de las tres figuras, elige el motivo y anota el destino. Usa los códigos T1 a T12 como referencias acordadas en tu mesa o escribe un nombre corto. No puede haber dos figuras en el mismo tramo. Los atajos no representan un mapa oficial.
- **Movimiento.** La fila muestra el oro, los puntos de movimiento (PM) y el dado mínimo para expulsar. Un guion indica que hace falta mejorar el carro. Mov. abre la tabla de costes. Usa el dado físico y registra el resultado al mover un bárbaro. Comprueba en el tablero el recorrido, la posición y el límite de un intento por bárbaro en tu turno.
- **Sin Ciudades y Caballeros.** Suma la carta en Logros o al mover al bárbaro. Usa solo una de esas opciones por carta. Mayor ejército se asigna desde tres cartas y permanece con su titular en caso de empate. Para continuar una partida con un titular anterior, anota su cantidad real y corrige las demás fichas.
- **Con Ciudades y Caballeros.** Elige el caballero activo que está junto al camino. Se desactiva al confirmar y el barco bárbaro conserva su posición.

### Metas sugeridas de Navegantes

| Escenario | Navegantes | Con Ciudades y Caballeros |
|---|---:|---:|
| Rumbo a nuevas orillas | 14 | 16 |
| Las cuatro islas o Las seis islas | 13 | 15 |
| Las islas de la niebla | 12 | 14 |
| A través del desierto | 14 | 16 |
| Nuevo mundo | 12 | 14 |

La variante Capitán del puerto suma 1 PV a la meta sugerida. Asígnala en Logros al primer jugador con 3 puntos de puerto y transfiérela si otro lo supera. La meta se puede editar. En Otro escenario, indica la meta final, usa los ajustes manuales y verifica en la mesa las condiciones especiales. Las sugerencias se basan en los reglamentos de 2025 de [Navegantes](https://www.catan.com/seafarers) y [Ciudades y Caballeros](https://www.catan.com/cities-knights).

En partidas de 5 o 6 con turnos por parejas, confirma quién alcanzó la meta en su propia fase antes de seguir. La calculadora no controla el orden de juego ni la disposición del tablero.

Las partidas anteriores conservan sus cantidades y metas. Si había cartas de progreso o metrópolis anotadas sin identificar, abre la ficha del titular y marca los nombres o niveles correspondientes antes de anotar otros. Los puntos anteriores se conservan hasta que identifiques o corrijas las piezas. Si ya había caballeros inactivos, anótalos una vez en la ficha, en Corregir caballeros. Las partidas anteriores de Navegantes conservan los puntos y la titularidad de la ruta. En las que no tengan un escenario registrado, las bonificaciones se anotan manualmente.

### Referencias de Catán

- [Reglamentos de CATAN y sus ampliaciones para 5–6](https://www.catan.com/understand-catan/game-rules)
- [Preguntas oficiales sobre ataques, mejoras y metrópolis](https://www.catan.com/faq/cities-knights)
- [Preguntas oficiales sobre rutas e islas](https://www.catan.com/faq/seafarers)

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
