-- Curso «Gamificación creativa: mundo y personaje en Godot».
-- Basado en la guía manual del Centro. Se crea como BORRADOR: revísalo en Gestión y publícalo desde «Datos y diseño».
-- Ejecutar una sola vez en el SQL Editor de Supabase (proyecto «Red STEAM»).

do $curso$
declare
  c uuid;
begin
  insert into aprende.cursos (slug, titulo, resumen, descripcion, horas, nivel, nota_minima, publicado, estilo)
  values (
    'gamificacion-creativa-godot',
    'Gamificación creativa: mundo y personaje en Godot',
    'Paso a paso y sin IA: crea un mundo 2D en pixel art, un personaje que camina y un pequeño juego con pistas, preguntas y un cofre para llevar tu materia al aula.',
    $md$Este curso lleva al docente desde un proyecto vacío hasta un juego corto, **La isla sin color**, que puede adaptar a cualquier materia.

**Al terminar sabrás:**

- Pintar un mapa con un *tileset* y ponerle colisiones.
- Crear un personaje animado que camina y una cámara que lo sigue.
- Hacer letreros, un guardián que pregunta y un cofre que se abre con una llave.
- Cambiar las pistas y preguntas sin tocar el código, para usarlo con tus propios temas.

**Necesitas:** Godot 4.3 o superior y el proyecto **Taller Godot** que entrega el Centro (trae el tileset, el personaje y las imágenes del juego). Los enlaces de descarga están en la primera lección.$md$,
    4,
    'basico',
    70,
    false,
    '{"color": "violeta", "icono": "codigo", "titulo_insignia": "Gamificación con Godot", "mensaje": "Por crear un mundo 2D jugable en Godot para llevar la gamificación al aula."}'::jsonb
  )
  returning id into c;

  insert into aprende.lecciones (curso_id, orden, titulo, tipo, minutos, contenido) values
  (c, 1, 'Abrir el proyecto y conocer Godot', 'texto', 10, $md$## Descargar los recursos

Antes de empezar, descarga y descomprime estos dos archivos. Traen las imágenes del taller: el tileset del mundo, el personaje y los objetos del juego.

- [Imágenes del juego: cofres, llave, letrero e insignia (assets_taller.zip)](https://pub-721a8c092fe74c0992f7ca298889f884.r2.dev/cursos/godot/assets_taller.zip)
- [Proyecto base de Godot con el personaje y el mundo (top-down-reflections-2.zip)](https://pub-721a8c092fe74c0992f7ca298889f884.r2.dev/cursos/godot/top-down-reflections-2.zip)

Si no tienes el proyecto **Taller Godot**, crea uno nuevo en Godot y copia dentro las carpetas descomprimidas.

## Abrir el proyecto

1. Abre Godot y, en el **Administrador de proyectos**, selecciona **Taller Godot**.
2. Haz clic en **Editar**.
3. En el panel **Sistema de archivos** (abajo a la izquierda) ubica la carpeta de *assets* con el tileset del mundo y la hoja de sprites del personaje.

![El editor de Godot con el proyecto abierto](/cursos/godot/p02-1.webp)

## Conocer la interfaz

| Panel | Para qué sirve |
| --- | --- |
| **Escena** (arriba a la izquierda) | Árbol de nodos de la escena abierta |
| **Sistema de archivos** (abajo a la izquierda) | Carpetas, imágenes, escenas y scripts del proyecto |
| **Vista 2D** (centro) | Donde se ve y se arma el mundo |
| **Inspector** (derecha) | Propiedades del nodo seleccionado |
| **Panel inferior** | TileMap, TileSet, animaciones y salida de errores |$md$),

  (c, 2, 'Configurar el pixel art y la tecla E', 'texto', 10, $md$## Configurar el proyecto para pixel art

Sin este paso los sprites se ven borrosos.

1. Ve a **Proyecto › Configuración del proyecto**.
2. Activa **Configuración avanzada** (arriba a la derecha).
3. En **Renderizado › Texturas**, cambia **Filtro de textura predeterminado** a **Nearest**.
4. En **Pantalla › Ventana**: tamaño del viewport **320 × 180**, **Sobrescribir ventana** a **1280 × 720** y **Modo de estiramiento** en `canvas_items`.

![Filtro de textura en Nearest](/cursos/godot/p02-2.webp)

## Crear la acción «interactuar»

1. En la misma ventana, abre la pestaña **Mapa de entrada**.
2. Escribe `interactuar` y haz clic en **Añadir**.
3. Haz clic en el **+** de la acción, presiona la tecla **E** y acepta.

![La acción interactuar con la tecla E](/cursos/godot/p03-1.webp)

> El nombre debe ir en minúscula: `interactuar`. Los scripts del curso lo usan así.$md$),

  (c, 3, 'Crear el mundo con el tileset', 'texto', 25, $md$Un **tileset** es una imagen dividida en cuadritos (*tiles*) iguales. Con ellos se «pinta» el mapa como si fuera un mosaico.

## Paso 1. La escena del mundo

1. Ve a **Escena › Nueva escena**.
2. Elige **Escena 2D**. Se crea un nodo `Node2D`; renómbralo `Mundo`.
3. Guarda con **Ctrl + S** como `mundo.tscn`.

![Escena Mundo creada](/cursos/godot/p04-1.webp)

## Paso 2. La capa del suelo

1. Con `Mundo` seleccionado, haz clic en **+** (Añadir nodo hijo).
2. Busca **TileMapLayer** y créalo. Renómbralo `Suelo`.

## Paso 3. El TileSet

1. Con `Suelo` seleccionado, en el Inspector busca **Tile Set** y elige **Nuevo TileSet**.
2. Haz clic sobre el TileSet creado y ajusta **Tile Size** al tamaño de los assets (normalmente **16 × 16** píxeles).

![Tile Size en 16 × 16](/cursos/godot/p05-1.webp)

3. Abajo se abre el panel **TileSet**. Arrastra la imagen del tileset desde Sistema de archivos a la columna izquierda de ese panel.
4. Godot pregunta si quiere crear los tiles automáticamente: responde **Sí**.

![El tileset cargado en el panel TileSet](/cursos/godot/p05-2.webp)

## Paso 4. Pintar el mapa

1. Cambia a la pestaña **TileMap** del panel inferior.
2. Selecciona un tile de pasto y pinta en la vista 2D con clic izquierdo. Clic derecho borra.

| Herramienta | Uso |
| --- | --- |
| Lápiz | Pintar tile por tile |
| Línea | Caminos rectos |
| Rectángulo | Llenar zonas grandes (el piso) |
| Cubo | Rellenar un área cerrada |
| Selección | Copiar y mover partes del mapa |

![El piso pintado](/cursos/godot/p06-1.webp)

## Paso 5. Segunda capa para la decoración

1. Agrega otro **TileMapLayer** dentro de `Mundo` y llámalo `Objetos`.
2. En el Inspector, en **Tile Set**, carga o arrastra el mismo TileSet de `Suelo` (o, en `Suelo`, usa **Guardar** para tenerlo como archivo `.tres`).
3. Pinta árboles, casas, cercas y muros en esta capa. Así no se borra el piso al decorar.

![La capa Objetos con casas y árboles](/cursos/godot/p06-2.webp)

![El mundo terminado](/cursos/godot/p07-1.webp)$md$),

  (c, 4, 'Colisiones: que el personaje no atraviese muros', 'texto', 10, $md$Las colisiones se dibujan **una sola vez en el TileSet** y funcionan en todo el mapa.

1. Selecciona la capa `Objetos` y haz clic en su TileSet en el Inspector.
2. Despliega **Physics Layers** y haz clic en **Añadir elemento**.
3. En el panel inferior **TileSet**, abre la pestaña **Pintar**.
4. En la lista de propiedades elige **Physics Layer 0**.
5. Haz clic sobre cada tile sólido (muros, árboles, agua, casas). Se marca con un cuadro azul de colisión.
6. Si un objeto ocupa solo parte del tile (el tronco de un árbol), edita el polígono arrastrando sus puntos.

![Pintando las colisiones de los tiles](/cursos/godot/p07-2.webp)

**Para comprobarlo:** activa **Depurar › Formas de colisión visibles** y ejecuta. Las zonas sólidas se ven resaltadas.$md$),

  (c, 5, 'El personaje: escena y animaciones', 'texto', 20, $md$## Paso 1. La escena del jugador

1. **Escena › Nueva escena › Otro nodo › CharacterBody2D**. Renómbralo `Jugador` (con esa mayúscula: los demás objetos lo buscan por ese nombre).
2. Agrégale tres hijos:
   - **AnimatedSprite2D**: la imagen animada.
   - **CollisionShape2D**: su cuerpo físico.
   - **Camera2D**: la cámara que lo sigue.
3. Guarda como `jugador.tscn`.

![La escena Jugador con sus tres hijos](/cursos/godot/p08-1.webp)

## Paso 2. Animaciones desde la hoja de sprites

1. Selecciona **AnimatedSprite2D** y en el Inspector, en **Sprite Frames**, elige **Nuevo SpriteFrames**.
2. Haz clic en él para abrir el panel **SpriteFrames** abajo.
3. Renombra la animación `default` como `caminar_abajo`.
4. Haz clic en el ícono de cuadrícula **Añadir fotogramas desde hoja de sprites** y elige la imagen del personaje.
5. Indica cuántas columnas (**Horizontal**) y filas (**Vertical**) tiene la hoja. Selecciona los cuadros de esa dirección y haz clic en **Añadir fotogramas**.

![Elegir los fotogramas de la hoja de sprites](/cursos/godot/p09-1.webp)

6. Con el botón de nueva animación crea también `caminar_arriba`, `caminar_derecha` y `caminar_izquierda`, cada una con sus cuadros.
7. Pon la velocidad en **8 FPS** y deja activado el bucle (*loop*).

![Las cuatro animaciones listas](/cursos/godot/p09-2.webp)

> Los nombres deben quedar exactamente así, en minúscula: el script del movimiento los usa.

## Paso 3. Cuerpo de colisión

1. Selecciona **CollisionShape2D › Shape › Nuevo RectangleShape2D**.
2. Ajústalo **a los pies** del personaje, no a todo el cuerpo. Así puede pasar «detrás» de los objetos de forma natural.

![La colisión ajustada a los pies](/cursos/godot/p10-1.webp)$md$),

  (c, 6, 'Movimiento, cámara y el personaje en el mundo', 'texto', 20, $md$## Paso 4. Script de movimiento

1. Selecciona `Jugador` y haz clic en el ícono de pergamino (**Añadir script**). Acepta el nombre `jugador.gd`.
2. Reemplaza el contenido por:

```gdscript
extends CharacterBody2D

@export var velocidad := 80.0
@onready var anim: AnimatedSprite2D = $AnimatedSprite2D

func _physics_process(_delta):
	# Flechas del teclado: izquierda, derecha, arriba, abajo
	var dir := Input.get_vector("ui_left", "ui_right", "ui_up", "ui_down")
	velocity = dir * velocidad
	move_and_slide()

	if dir == Vector2.ZERO:
		anim.stop()
	elif abs(dir.x) > abs(dir.y):
		if dir.x > 0:
			anim.play("caminar_derecha")
		else:
			anim.play("caminar_izquierda")
	elif dir.y > 0:
		anim.play("caminar_abajo")
	else:
		anim.play("caminar_arriba")
```

`get_vector` lee las flechas, `velocity` es hacia dónde va y `move_and_slide()` lo mueve respetando las colisiones.

![El script del jugador](/cursos/godot/p11-1.webp)

## Paso 5. Cámara

1. Selecciona **Camera2D** y en el Inspector sube **Zoom** a **2 × 2** si el mundo se ve muy pequeño.
2. Activa **Position Smoothing** para que siga al personaje con suavidad.

## Paso 6. Poner el personaje en el mundo

1. Abre `mundo.tscn`.
2. Arrastra `jugador.tscn` desde Sistema de archivos a la vista 2D.
3. Selecciona `Mundo` y activa **Ordering › Y Sort Enabled** (haz lo mismo en la capa `Objetos`). Así el personaje pasa por delante o por detrás de los árboles según su altura.
4. Presiona **F5**. Godot pide la escena principal: elige `mundo.tscn`.

![El personaje caminando en el mundo](/cursos/godot/p12-1.webp)$md$),

  (c, 7, 'Un letrero que da una pista', 'texto', 25, $md$El primer elemento del juego: el personaje se acerca, aparece «Presiona E» y al presionarla se lee una pista. El mismo objeto sirve luego para un NPC, un cofre o una pregunta.

## Paso 1. La escena del letrero

1. Nueva escena con un nodo **Area2D**. Renómbralo `Letrero`.
2. Agrégale estos hijos:
   - **Sprite2D**: la imagen del letrero.
   - **CollisionShape2D**: un **CircleShape2D** un poco más grande que el letrero (es la zona de «estar cerca»).
   - **Label** llamado `Aviso`, con el texto `Presiona E`, encima del letrero.
   - **Label** llamado `Texto`, debajo, donde aparecerá la pista.
3. Guarda como `letrero.tscn`.

### Cómo configurar cada nodo

Se selecciona el nodo en el panel Escena y se llenan sus casillas en el Inspector. «Arrastrar a la propiedad» es soltar un archivo encima de una casilla.

**Sprite2D (la imagen)**

1. La casilla **Texture** aparece en `<vacío>`.
2. En Sistema de archivos busca `demo/assets/MPWSP01/tileset/tileset.png` y suéltalo encima de esa casilla. Se ve el tileset completo.
3. Para dejar solo un objeto, baja a **Region**, marca **Enabled** y haz clic en **Editar región**.
4. En la ventana, cambia **Snap Mode** a **Grid Snap** con paso **16 × 16**.
5. Arrastra un recuadro sobre el objeto que hará de pista y cierra la ventana.

Si usas una imagen suelta (por ejemplo, un personaje de la carpeta `sprites`), basta con arrastrarla a Texture, sin el paso de Region.

**CollisionShape2D:** en **Shape** elige **Nuevo CircleShape2D** y arrastra el punto naranja hasta cubrir el objeto y un poco alrededor (radio de unos 20).

**Label «Aviso»:** en **Text** escribe `Presiona E` y ubícalo encima del objeto. Si la letra es muy grande, en **Theme Overrides › Font Sizes** pon **8**.

**Label «Texto»:** deja Text vacío (el script lo llena) y ubícalo debajo, con letra de tamaño 8.

![La escena del letrero](/cursos/godot/p13-1.webp)

## Paso 2. Script del letrero

```gdscript
extends Area2D

@export_multiline var mensaje := "¡Hola! Soy una pista."
@onready var aviso: Label = $Aviso
@onready var texto: Label = $Texto
var jugador_cerca := false

func _ready():
	aviso.visible = false
	texto.visible = false
	body_entered.connect(_al_entrar)
	body_exited.connect(_al_salir)

func _al_entrar(body):
	if body.name == "Jugador":
		jugador_cerca = true
		aviso.visible = true

func _al_salir(body):
	if body.name == "Jugador":
		jugador_cerca = false
		aviso.visible = false
		texto.visible = false

func _unhandled_input(event):
	if jugador_cerca and event.is_action_pressed("interactuar"):
		texto.text = mensaje
		texto.visible = not texto.visible
```

![El script del letrero](/cursos/godot/p15-1.webp)

## Paso 3. Varios letreros en el mundo

1. En `mundo.tscn`, arrastra `letrero.tscn` varias veces al mapa.
2. Selecciona cada copia y escribe su propia pista en **Mensaje**, en el Inspector. No hace falta tocar el código.
3. Presiona **F5**, acércate a un letrero y presiona **E**.

![Letreros en el mundo](/cursos/godot/p16-1.webp)

![Leyendo una pista](/cursos/godot/p16-2.webp)

> El campo **Mensaje** es donde va el contenido de tu materia: una pista, una pregunta o un dato.

## Problemas comunes

| Problema | Solución |
| --- | --- |
| Los sprites se ven borrosos | Filtro de textura en **Nearest** |
| El personaje atraviesa muros | Faltan colisiones en Physics Layer 0, o se pintaron en otra capa |
| El personaje no se mueve | El script no está en el nodo `Jugador` o hay un error en la salida |
| No aparece «Presiona E» | El nodo del personaje no se llama exactamente `Jugador` |
| La tecla E no hace nada | Falta la acción `interactuar` en el Mapa de entrada |
| El personaje se ve encima de los árboles | Activar Y Sort en `Mundo` y en la capa `Objetos` |
| Error de sangría en el script | Usar tabulaciones, no espacios, al inicio de cada línea |$md$),

  (c, 8, 'El juego «La isla sin color»: historia, llave y HUD', 'texto', 25, $md$El juego tiene cuatro piezas: un **letrero** cuenta la historia, un **guardián** hace una pregunta y entrega la llave, el **cofre** se abre con la llave y aparece una **pantalla de felicitaciones**.

**La historia:** una tormenta gris borró los colores de la isla. Para devolverlos hay que abrir el cofre del artista, y la llave la tiene Capi, el guardián.

## Paso 1. El letrero cuenta la historia

1. Deja un solo letrero en el mundo.
2. En su **Mensaje** escribe: *Una tormenta gris borró los colores de la isla. Busca a Capi, el guardián: él tiene la llave del cofre.*

![El letrero con la historia](/cursos/godot/p17-1.webp)

## Paso 2. El jugador puede guardar la llave

En `jugador.gd`, debajo de la línea de `velocidad`, agrega:

```gdscript
var tiene_llave := false
```

Empieza sin llave; el guardián la cambia a verdadero cuando aciertas.

## Paso 3. El HUD: caja de diálogo y pantalla final

El **HUD** es una capa fija en la pantalla. Ahí se leen la historia, la pregunta del guardián y el mensaje final.

1. Nueva escena con un **CanvasLayer**, renombrado `HUD`.
2. Hijos:
   - **Panel** llamado `Caja`, en la parte de abajo. En **Theme Overrides › Styles › Panel** elige **Nuevo StyleBoxFlat** para darle fondo y borde. Dentro, un **Label** `Texto` con **Autowrap Mode** en *Word (Smart)* y letra de tamaño 12.
   - **Control** llamado `Final`, con el ancla **Rect completo**. Dentro: un **ColorRect** (Rect completo, color oscuro), un **Label** con `¡Felicitaciones! Ganaste una insignia`, un **TextureRect** con `insignia.png` y un **Label** con `Presiona Enter para reiniciar`.
3. Guarda como `hud.tscn` y agrega este script al nodo `HUD`:

```gdscript
extends CanvasLayer

@onready var caja: Panel = $Caja
@onready var texto: Label = $Caja/Texto
@onready var final: Control = $Final

func _ready():
	caja.visible = false
	final.visible = false

func mostrar(mensaje):
	texto.text = mensaje
	caja.visible = true

func ocultar():
	caja.visible = false

func ganar():
	caja.visible = false
	final.visible = true

func _unhandled_input(event):
	if final.visible and event.is_action_pressed("ui_accept"):
		get_tree().reload_current_scene()
```

Tiene tres órdenes que usan los demás objetos: **mostrar** un mensaje, **ocultar** la caja y **ganar**, que muestra la pantalla final. Con Enter el juego vuelve a empezar.

4. Arrastra `hud.tscn` al mundo. Debe quedar al mismo nivel que el letrero, el guardián y el cofre, con el nombre exacto `HUD`.

![La pantalla final del HUD](/cursos/godot/p19-1.webp)

## Paso 4. El letrero habla en el HUD

Reemplaza el script del letrero por este:

```gdscript
extends Area2D

@export_multiline var mensaje := "¡Hola! Soy una pista."
@onready var aviso: Label = $Aviso
@onready var hud = $"../HUD"
var jugador_cerca := false

func _ready():
	aviso.visible = false
	body_entered.connect(_al_entrar)
	body_exited.connect(_al_salir)

func _al_entrar(body):
	if body.name == "Jugador":
		jugador_cerca = true
		aviso.visible = true

func _al_salir(body):
	if body.name == "Jugador":
		jugador_cerca = false
		aviso.visible = false
		hud.ocultar()

func _unhandled_input(event):
	if jugador_cerca and event.is_action_pressed("interactuar"):
		hud.mostrar(mensaje)
```

`$"../HUD"` quiere decir: busca el nodo `HUD` que está al lado, en el mundo.$md$),

  (c, 9, 'El guardián, el cofre y la prueba final', 'texto', 25, $md$## Paso 5. El guardián

1. Nueva escena con un **Area2D**, renombrado `Guardian`.
2. Hijos:
   - **Sprite2D**: en Texture arrastra `sprite4.png` (carpeta `sprites`). Activa **Region** y recorta solo el capibara pequeño.
   - **CollisionShape2D**: **Nuevo CircleShape2D**, con radio de unos 30.
3. Guarda como `guardian.tscn` y agrega este script al nodo `Guardian`:

```gdscript
extends Area2D

@export_multiline var pregunta := "Capi: ¿Qué colores mezclo para obtener verde?\n1) Rojo y blanco    2) Azul y amarillo    3) Negro y rojo"
@export var respuesta := 2
@onready var hud = $"../HUD"
var jugador = null

func _ready():
	body_entered.connect(_al_entrar)
	body_exited.connect(_al_salir)

func _al_entrar(body):
	if body.name == "Jugador":
		jugador = body
		hud.mostrar(pregunta)

func _al_salir(body):
	if body.name == "Jugador":
		jugador = null
		hud.ocultar()

func _unhandled_input(event):
	if jugador and event is InputEventKey and event.pressed:
		if event.keycode == KEY_0 + respuesta:
			jugador.tiene_llave = true
			hud.mostrar("Capi: ¡Correcto! Toma la llave del cofre.")
		elif event.keycode in [KEY_1, KEY_2, KEY_3]:
			hud.mostrar("Capi: Inténtalo de nuevo.")
```

Al acercarte muestra la pregunta. Respondes con las teclas **1**, **2** o **3**. Si aciertas, el jugador recibe la llave. La **Pregunta** y la **Respuesta** se cambian en el Inspector, sin tocar el código.

![El guardián en su escena](/cursos/godot/p22-1.webp)

![Pregunta y respuesta en el Inspector](/cursos/godot/p22-2.webp)

## Paso 6. El cofre

1. Nueva escena con un **Area2D**, renombrado `Cofre`.
2. Hijos: **Sprite2D** con la imagen `cofre_cerrado.png` y **CollisionShape2D** con un círculo de radio 20.
3. Guarda como `cofre.tscn` y agrega este script al nodo `Cofre`:

```gdscript
extends Area2D

@onready var hud = $"../HUD"
var jugador = null

func _ready():
	body_entered.connect(_al_entrar)
	body_exited.connect(_al_salir)

func _al_entrar(body):
	if body.name == "Jugador":
		jugador = body
		hud.mostrar("Presiona E para abrir el cofre.")

func _al_salir(body):
	if body.name == "Jugador":
		jugador = null
		hud.ocultar()

func _unhandled_input(event):
	if jugador and event.is_action_pressed("interactuar"):
		if jugador.tiene_llave:
			$Sprite2D.texture = load("res://assets_taller/cofre_abierto.png")
			hud.ganar()
		else:
			hud.mostrar("Está cerrado. Busca la llave.")
```

Si el jugador tiene la llave, el cofre cambia a la imagen abierta y el HUD muestra la pantalla final. Si no, avisa que está cerrado.

> Si tu imagen del cofre abierto está en otra carpeta, cambia la ruta `res://…` por la suya (clic derecho sobre el archivo › **Copiar ruta**).

![La escena del cofre](/cursos/godot/p23-1.webp)

## Paso 7. Armar y probar

1. En `mundo.tscn`, arrastra `guardian.tscn` y `cofre.tscn` a la vista. Pon el cofre lejos del guardián para que el estudiante explore.
2. Revisa que el HUD esté en el mundo y se llame exactamente `HUD`.
3. Presiona **F5**: lee el letrero, responde al guardián, abre el cofre y gana la insignia.

![¡Felicitaciones! El juego terminado](/cursos/godot/p24-1.webp)

**Reto:** cambia la historia, la pregunta del guardián y la respuesta por un tema de tu clase.$md$);

  insert into aprende.preguntas (curso_id, orden, enunciado, opciones, correcta) values
  (c, 1, '¿Qué hay que cambiar para que el pixel art no se vea borroso?',
    '["El tamaño de la ventana a 1920 × 1080", "El filtro de textura predeterminado a Nearest", "El modo de estiramiento a disabled", "La velocidad de las animaciones"]', 1),
  (c, 2, '¿Para qué se usa una segunda capa TileMapLayer llamada Objetos?',
    '["Para decorar sin borrar el piso pintado en Suelo", "Para que el juego cargue más rápido", "Para guardar los scripts", "Para poner la cámara"]', 0),
  (c, 3, '¿Dónde se dibujan las colisiones para que funcionen en todo el mapa?',
    '["En cada árbol de la vista 2D, uno por uno", "En el script del jugador", "Una sola vez en el TileSet, en Physics Layer 0", "En la Camera2D"]', 2),
  (c, 4, '¿Qué tipo de nodo es el personaje que camina y choca con los muros?',
    '["Area2D", "Sprite2D", "CanvasLayer", "CharacterBody2D"]', 3),
  (c, 5, '¿Por qué la colisión del personaje se ajusta solo a sus pies?',
    '["Para que pueda pasar por detrás de los objetos de forma natural", "Para que camine más rápido", "Porque Godot no permite colisiones grandes", "Para que la cámara lo siga"]', 0),
  (c, 6, 'En el script de movimiento, ¿qué hace move_and_slide()?',
    '["Reproduce la animación de caminar", "Mueve al personaje respetando las colisiones", "Lee las flechas del teclado", "Reinicia la escena"]', 1),
  (c, 7, 'Presionas E junto al letrero y no pasa nada. ¿Cuál es la causa más probable?',
    '["Falta la acción interactuar en el Mapa de entrada o está escrita distinto", "El Y Sort está activado", "El zoom de la cámara es 2 × 2", "El tileset es de 16 × 16"]', 0),
  (c, 8, '¿Cómo se cambia la pista de cada letrero sin tocar el código?',
    '["Duplicando el script", "Escribiendo en el campo Mensaje del Inspector de cada copia", "Cambiando el nombre del nodo", "Editando el TileSet"]', 1),
  (c, 9, '¿Qué hace el HUD en el juego La isla sin color?',
    '["Mueve al personaje", "Pinta el mapa", "Muestra los mensajes en pantalla y la pantalla final de felicitaciones", "Guarda la llave del jugador"]', 2),
  (c, 10, '¿Qué necesita el jugador para abrir el cofre?',
    '["Leer todos los letreros", "Presionar Enter", "Tener la llave, que entrega el guardián al responder bien", "Estar en la capa Objetos"]', 2);
end
$curso$;
