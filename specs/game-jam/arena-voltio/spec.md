# SPEC JAM — ARENA VOLTIO jugable: shooter de doble mando en una arena electrificada

> **Status:** Borrador
> **Depends on:** SPEC 05, SPEC 06, SPEC 07
> **Date:** 2026-11-26
> **Objective:** Crear un motor TypeScript en canvas de shooter de doble mando (WASD mueve, flechas disparan en 8 direcciones) en una arena cerrada, con oleadas de cargas hostiles, multiplicador VOLTAJE que sube encadenando bajas y celdas y se pierde al recibir daño, mitigaciones explícitas contra el ghosting del teclado y una entrada nueva `arena-voltio` jugable en el catálogo.

## Por qué existe este spec

Game jam de Arcade Vault, **enfoque acción/arcade**, tema eléctrico (voltaje, cargas, sobrecarga). El catálogo jugable tiene un shooter de rotación con inercia (`rocas`), un rompebloques, un juego de piezas y una serpiente; ninguno separa movimiento y apuntado. ARENA VOLTIO es un diseño original del género "twin-stick" llevado al teclado: el jugador es una chispa encerrada entre cuatro bornes, esquiva cargas que aparecen en oleadas y dispara en 8 direcciones. El tema se nota en la mecánica (multiplicador VOLTAJE alimentado por CARGA, celdas de energía, descarga al recibir daño), en los nombres (Chispa, Errante, Buscador, Bobina, Celda) y en la paleta (cyan eléctrico, amarillo de arco, magenta de sobrecarga).

El esquema WASD + flechas obliga a pulsar hasta 4 teclas a la vez (W+A+↑+←), y muchos teclados de membrana no registran esa combinación (ghosting / key rollover limitado). El navegador no puede detectarlo, así que el spec define mitigaciones de diseño (mira persistente, ventana de gracia diagonal, FUEGO AUTO, giro de mira con una sola tecla, disparo con ESPACIO, aviso en la ficha) y criterios de aceptación para probarlas.

Reutiliza el HUD y el registro genéricos de SPEC 07, así que no toca `components/game-player.tsx`, `lib/engines/types.ts` ni `app/globals.css`.

## Scope

**In:**

- Motor original en TypeScript estricto en `lib/engines/twinstick.ts` (`createTwinStick`), sin globals, siguiendo la estructura de `lib/engines/asteroids.ts` y `lib/engines/snake.ts`.
- Arena rectangular cerrada: zona jugable `x ∈ [16, 784]`, `y ∈ [16, 584]` dentro del lienzo lógico 800 × 600; los muros no matan, solo frenan a la Chispa.
- Chispa (jugador): movimiento en 8 direcciones con WASD a 260 px/s, diagonal normalizada, sin inercia.
- Disparo en 8 direcciones con flechas (dos flechas = diagonal), cadencia de 110 ms, proyectiles a 640 px/s que desaparecen al tocar el muro.
- Mitigaciones de ghosting: mira persistente, gracia diagonal de 80 ms, `F` alterna FUEGO AUTO, `Q`/`E` giran la mira 45°, `ESPACIO` dispara hacia la mira actual, limpieza de teclas en `blur`/pausa, aviso en el `long` del catálogo.
- 3 tipos de enemigo vectoriales: Errante (rebota), Buscador (persigue), Bobina (lenta, 3 impactos).
- Oleadas: oleada `n` = `min(40, 6 + 2 × (n − 1))` enemigos, aparición telegrafiada de 700 ms lejos del jugador, sin oleada máxima. NIVEL = oleada.
- Celdas de energía que sueltan los enemigos (30 % Errante/Buscador, 100 % Bobina), con imán de 60 px y vida de 6 s.
- Multiplicador VOLTAJE `x1..x10`: cada 10 de CARGA suben 1; baja +1 CARGA, celda +3 CARGA; la racha caduca a los 2 s sin bajas ni celdas (CARGA a 0, VOLTAJE se mantiene); recibir daño pone VOLTAJE x1 y CARGA 0.
- 3 vidas; al recibir daño: −1 vida, descarga que elimina enemigos en 150 px (sin puntos) e invulnerabilidad de 2 s. Sin estado `dead`.
- Recolor con hex de `app/globals.css` (tabla en Data model).
- HUD React: JUGADOR · PUNTUACIÓN · VIDAS · NIVEL · VOLTAJE · CARGA · FUEGO.
- Overlay de inicio "PULSA ESPACIO PARA EMPEZAR" + tabla de controles de ARENA VOLTIO; estado `ready` con la arena y la Chispa estática en el centro.
- Pausa con botón, `P`, `Escape` y auto-pausa por visibilidad.
- Registro `arena-voltio` en `lib/engines/registry.ts`.
- Migración `supabase/migrations/<ts>_arena_voltio_playable.sql`: `insert` de la fila nueva con `playable = true`.

**Out of scope (for future specs):**

- Ratón para apuntar, gamepad (Gamepad API), táctil / móvil jugable.
- Redefinir teclas desde la UI, guardar FUEGO AUTO en `localStorage`.
- Detección automática de ghosting o pantalla de test de teclado.
- Power-ups de arma (disparo triple, bombas), jefes, obstáculos internos, varias arenas.
- Vidas extra por puntos.
- Sonido.
- Cover CSS nueva (se reutiliza `cover-invaders`).
- Cambios en `components/game-player.tsx`, `lib/engines/types.ts`, `app/globals.css` o el HUD.
- Anti-trampas / validación server-side de partidas.
- Cambios en leaderboard, Salón o `submitScore` (ya genéricos desde SPEC 06).
- Tests automatizados (no hay test runner configurado).

## Data model

No introduce tablas, columnas ni tipos nuevos. Reutiliza `EngineStats`, `HudExtra`, `EngineEntry` y `statsEqual` (`lib/engines/stats.ts`) de SPEC 07. Añade una fila a `public.games`.

### Registro

```ts
// lib/engines/registry.ts — entrada nueva
"arena-voltio": {
  factory: createTwinStick,
  startLabel: "PULSA ESPACIO PARA EMPEZAR",
  controls: [
    { keys: ["W", "A", "S", "D"], action: "MOVER" },
    { keys: ["←", "↑", "→", "↓", "ESPACIO"], action: "DISPARAR" },
    { keys: ["Q", "E"], action: "GIRAR MIRA" },
    { keys: ["F"], action: "FUEGO AUTO" },
    { keys: ["P", "ESC"], action: "PAUSA" },
  ],
  initialStats: {
    score: 0,
    lives: 3,
    level: 1,
    extras: [
      { key: "volt", label: "Voltaje", value: "x1", tone: "yellow" },
      { key: "charge", label: "Carga", value: "0/10" },
      { key: "fire", label: "Fuego", value: "MANUAL" },
    ],
  },
},
```

Cada `action` es única (es la `key` de React del overlay). `ESPACIO` va en la fila DISPARAR y no en una fila propia para no repetir la acción.

Stats emitidas, solo cuando `statsEqual` es falso:

```ts
{
  score,
  lives,
  level: wave,
  extras: [
    { key: "volt", label: "Voltaje", value: `x${mult}`, tone: mult >= 5 ? "magenta" : "yellow" },
    { key: "charge", label: "Carga", value: mult === 10 ? "MAX" : `${charge}/10` },
    { key: "fire", label: "Fuego", value: autoFire ? "AUTO" : "MANUAL", ...(autoFire ? { tone: "green" } : {}) },
  ],
}
```

### Estado interno del motor

```ts
type EnemyKind = 'errante' | 'buscador' | 'bobina';
type AimIndex = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7; // 0 = →, sentido horario (y hacia abajo): 1 ↘, 2 ↓, 3 ↙, 4 ←, 5 ↖, 6 ↑, 7 ↗

interface Vec { x: number; y: number }
interface Bullet { pos: Vec; vel: Vec }
interface Enemy {
  kind: EnemyKind;
  pos: Vec;
  vel: Vec;          // Errante: velocidad fija; Buscador/Bobina: recalculada cada paso
  hp: number;        // 1 | 3
  flashMs: number;   // destello blanco tras impacto (Bobina)
  angle: number;     // rotación visual
}
interface Spawn { kind: EnemyKind; pos: Vec; ms: number } // telegrafía restante (700 → 0)
interface Cell { pos: Vec; ms: number }                   // vida restante (6000 → 0)
interface Particle { pos: Vec; vel: Vec; ms: number; color: string }

// dentro de la closure de createTwinStick
let player: Vec;
let lives: number;
let invulnMs: number;           // > 0 → invulnerable y parpadea
let aim: AimIndex;              // última mira válida (persistente)
let diagonalGraceMs: number;    // > 0 → se conserva la diagonal previa
let autoFire: boolean;          // FUEGO AUTO; se conserva en restart()
let fireCooldownMs: number;
let bullets: Bullet[];
let enemies: Enemy[];
let spawns: Spawn[];
let cells: Cell[];
let particles: Particle[];
let shockwave: { ms: number } | null; // anillo de descarga (300 ms)
let wave: number;
let toSpawn: number;            // enemigos de la oleada aún no telegrafiados
let spawnTimerMs: number;
let waveBreakMs: number;        // pausa entre oleadas
let mult: number;               // 1..10
let charge: number;             // 0..9
let chainMs: number;            // tiempo restante de racha (2000 → 0)
let score: number;
let keys: Set<string>;          // e.code pulsados
```

### Motor `lib/engines/twinstick.ts`

| Constante                 | Valor                                                                           | Origen   |
| ------------------------- | ------------------------------------------------------------------------------- | -------- |
| Lienzo lógico             | 800 × 600                                                                       | SPEC 05  |
| Zona jugable              | `x ∈ [16, 784]`, `y ∈ [16, 584]`                                                | decisión |
| Chispa: radio / velocidad | 10 px / 260 px/s; diagonal × `1/√2`                                             | decisión |
| Chispa inicial            | `(400, 300)`, `aim = 0` (→)                                                     | decisión |
| Vidas iniciales           | 3                                                                               | decisión |
| Invulnerabilidad          | 2000 ms tras recibir daño; parpadeo cada 100 ms                                 | decisión |
| Descarga                  | elimina enemigos y telegrafías a ≤ 150 px de la Chispa, sin puntos ni celdas    | decisión |
| Cadencia de disparo       | 110 ms                                                                          | decisión |
| Proyectil                 | radio 3 px, 640 px/s, máx. 40 vivos (si hay 40, no se dispara)                  | decisión |
| Gracia diagonal           | 80 ms                                                                           | decisión |
| Errante                   | radio 10, 1 impacto, 10 pts, `min(220, 120 + 8 × (n − 1))` px/s, rebota         | decisión |
| Buscador                  | radio 12, 1 impacto, 20 pts, `min(180, 90 + 6 × (n − 1))` px/s, persigue        | decisión |
| Bobina                    | radio 16, 3 impactos, 50 pts, `min(90, 50 + 3 × (n − 1))` px/s, persigue        | decisión |
| Enemigos por oleada       | `min(40, 6 + 2 × (n − 1))`                                                      | decisión |
| Composición               | `r = random()`: `n ≥ 4 && r < 0.2` → Bobina; `n ≥ 2 && r < 0.55` → Buscador; si no Errante | decisión |
| Intervalo de aparición    | `max(250, 900 − 60 × (n − 1))` ms                                               | decisión |
| Telegrafía                | 700 ms, punto aleatorio a ≥ 220 px de la Chispa y ≥ 40 px del muro               | decisión |
| Pausa entre oleadas       | 1500 ms (la primera oleada empieza 800 ms tras `Space`)                         | decisión |
| Bonus de oleada           | `100 × n` al eliminar el último enemigo de la oleada `n` (sin multiplicador)    | decisión |
| Enemigos vivos máx.       | 60 (si se alcanza, la telegrafía espera)                                        | decisión |
| Celda: drop               | 30 % Errante y Buscador, 100 % Bobina; máx. 12 en pantalla                      | decisión |
| Celda: vida / imán        | 6000 ms (parpadea los últimos 1500 ms) / a ≤ 60 px se acerca a 300 px/s; radio 8 | decisión |
| Puntos por baja           | `base × mult` (mult antes de sumar la CARGA de esa baja)                        | decisión |
| Puntos por celda          | `25 × mult`                                                                     | decisión |
| CARGA                     | baja +1, celda +3; al llegar a 10: `mult += 1`, `charge −= 10`                  | decisión |
| VOLTAJE                   | 1..10; con `mult = 10` la CARGA se queda en 0 y el HUD muestra "MAX"            | decisión |
| Racha                     | `chainMs = 2000` en cada baja o celda; al llegar a 0 → `charge = 0`             | decisión |
| Daño                      | `mult = 1`, `charge = 0`, `chainMs = 0`                                         | decisión |
| Partículas                | 10 por baja, 400 ms, máx. 200                                                   | decisión |
| Subpaso de física         | `dt` dividido en `ceil(dt / 16.67)` subpasos                                    | decisión |
| `dt` máximo               | 50 ms                                                                           | SPEC 05  |
| Score máximo              | `Math.min(score, SCORE_MAX)`                                                    | SPEC 06  |

#### Mira y disparo (mitigación de ghosting)

Vector de flechas: `ax = (ArrowRight ? 1 : 0) − (ArrowLeft ? 1 : 0)`, `ay = (ArrowDown ? 1 : 0) − (ArrowUp ? 1 : 0)`. Flechas opuestas se anulan en su eje.

1. Si `(ax, ay) ≠ (0, 0)`, se calcula su `AimIndex` (`held`).
   - Si `aim` actual es diagonal y `held` es uno de sus dos componentes cardinales (se soltó una de las dos flechas), se arranca `diagonalGraceMs = 80` y `aim` no cambia mientras la gracia dure. Si al terminar la gracia `held` sigue siendo cardinal, `aim = held`.
   - En cualquier otro caso `aim = held` y `diagonalGraceMs = 0`.
2. Si `(ax, ay) = (0, 0)`: `aim` no cambia (mira persistente). Si se sueltan las dos flechas de una diagonal dentro de los 80 ms, la diagonal se conserva.
3. `Q` → `aim = (aim + 7) % 8` (gira 45° antihorario); `E` → `aim = (aim + 1) % 8` (horario). Solo en `keydown`, ignorando `e.repeat`.
4. Se dispara un proyectil en `aim` cuando `fireCooldownMs ≤ 0` y se cumple alguna: hay alguna flecha pulsada, `Space` está pulsado, o `autoFire` es `true`. Tras disparar, `fireCooldownMs = 110`.
5. `F` alterna `autoFire` (solo en `keydown` en `playing`, ignorando `e.repeat`) y emite stats.

Con esto el jugador tiene tres esquemas:

- **Clásico**: WASD + flechas (hasta 4 teclas; puede fallar en teclados con rollover bajo).
- **Mira persistente**: WASD + toques breves de flecha para fijar la mira + `F` (FUEGO AUTO) — nunca más de 3 teclas simultáneas salvo el instante de fijar una diagonal.
- **Una mano**: WASD + `Q`/`E` para girar + `ESPACIO` o `F` para disparar — nunca más de 3 teclas simultáneas, sin flechas.

#### Paso (por subpaso de `h` ms)

1. Movimiento de la Chispa: `mx = D − A`, `my = S − W`; normalizar si ambas ≠ 0; `player += v × 260 × h / 1000`; recortar a `[16 + 10, 784 − 10]` × `[16 + 10, 584 − 10]`.
2. Mira y disparo según la sección anterior; `fireCooldownMs −= h`, `diagonalGraceMs −= h`.
3. Proyectiles: avanzar; eliminar si salen de la zona jugable.
4. Telegrafías: `ms −= h`; al llegar a 0 se convierten en `Enemy` con su velocidad de la oleada actual (Errante: ángulo aleatorio).
5. Enemigos: Errante avanza y refleja `vx`/`vy` al tocar el muro; Buscador y Bobina: `vel = normalize(player − pos) × velocidad`. `flashMs −= h`.
6. Colisión proyectil–enemigo (círculo–círculo): se elimina el proyectil, `hp −= 1`, `flashMs = 80`. Si `hp = 0`: `score += base × mult`, partículas, drop de celda, `charge += 1`, `chainMs = 2000`, comprobar subida de VOLTAJE.
7. Celdas: `ms −= h`; si a ≤ 60 px, avanzar hacia la Chispa a 300 px/s; si tocan la Chispa (radios 8 + 10): `score += 25 × mult`, `charge += 3`, `chainMs = 2000`, comprobar subida; si `ms ≤ 0` desaparece.
8. Racha: `chainMs −= h`; si pasa de > 0 a ≤ 0 → `charge = 0`.
9. Colisión enemigo–Chispa (si `invulnMs ≤ 0`): `lives −= 1`, `mult = 1`, `charge = 0`, `chainMs = 0`, descarga (anillo magenta de 0 a 150 px en 300 ms) que elimina enemigos y telegrafías a ≤ 150 px, `invulnMs = 2000`. Si `lives = 0` → fin.
10. Oleada: si `toSpawn > 0`, `spawnTimerMs −= h` y al llegar a 0 se crea una telegrafía (si hay < 60 enemigos) y se reinicia el intervalo. Si `toSpawn = 0`, no hay enemigos ni telegrafías y `waveBreakMs` no está corriendo: `score += 100 × wave`, `waveBreakMs = 1500`. Al terminar la pausa: `wave += 1`, `toSpawn = min(40, 6 + 2 × (wave − 1))`, borde de la arena con pulso de glow de 600 ms.
11. Partículas: avanzar y caducar.

Subida de VOLTAJE: `while (charge >= 10 && mult < 10) { mult += 1; charge -= 10 }`; si `mult = 10`, `charge = 0`.

Al final del frame (no por subpaso) se compara con las últimas stats y se emite `onStats` si `statsEqual` es falso.

Estados: `ready` → (`Space`) → `playing` ⇄ `paused` → `gameover`. No usa `dead`. En `ready` se dibujan la arena y la Chispa estática con su indicador de mira; no hay enemigos. El `keydown` de `Space` que arranca no dispara (se elimina de `keys`). `restart()` va directo a `playing` con Chispa en `(400, 300)`, `aim = 0`, 3 vidas, oleada 1 (que empieza a los 800 ms), score 0, `mult = 1`, `charge = 0`, listas vacías, teclas limpias; `autoFire` se conserva.

Fin: al perder la última vida se conserva el último frame con la Chispa en magenta y se llama `onGameOver(score)` una sola vez.

Teclas (por `e.code`): `KeyW`/`KeyA`/`KeyS`/`KeyD` mueven; `ArrowUp`/`ArrowDown`/`ArrowLeft`/`ArrowRight` apuntan y disparan; `Space` empieza en `ready` y dispara en `playing`; `KeyQ`/`KeyE` giran la mira; `KeyF` alterna FUEGO AUTO; `KeyP`/`Escape` pausa (ignorando `e.repeat`). `keyup` de una tecla que no estaba en `keys` (keydown perdido por ghosting) se ignora sin error. `blur` de `window`, `pause()`, `resume()` y `restart()` vacían `keys`.

Paleta (hex de los tokens de `app/globals.css`):

| Elemento                 | Color                                                        |
| ------------------------ | ------------------------------------------------------------ |
| Chispa                   | cyan `#00f5ff` (`--cyan`) con glow                           |
| Chispa al morir          | magenta `#ff006e` (`--magenta`) con glow                     |
| Indicador de mira        | cyan `#00f5ff` (`--cyan`), 60 % opacidad                     |
| Proyectil                | amarillo `#f5ff00` (`--yellow`) con glow                     |
| Errante                  | amarillo `#f5ff00` (`--yellow`) con glow                     |
| Buscador                 | magenta `#ff006e` (`--magenta`) con glow                     |
| Bobina                   | verde `#00ff88` (`--green`) con glow; destello `#e6e9ff` (`--ink`) |
| Telegrafía               | color del enemigo, 40 % opacidad, sin glow                   |
| Celda                    | oro `#ffcf3a` (`--gold`) con glow                            |
| Descarga                 | magenta `#ff006e` (`--magenta`), 3 px                        |
| Muro de la arena         | cyan `#00f5ff` (`--cyan`), 2 px, con glow (más intenso en el pulso de oleada) |
| Bornes de esquina        | bronce `#d97a3a` (`--bronze`)                                |
| Pistas de circuito       | `rgba(0, 245, 255, 0.05)`                                    |
| Fondo                    | `#000`                                                       |

Formas (vectoriales):

- Chispa: estrella de 4 puntas (radio exterior 12, interior 4) que gira 4 rad/s; indicador de mira = triángulo de 6 px a 20 px del centro en la dirección `aim`.
- Proyectil: segmento de 8 px en la dirección de vuelo, 3 px de grosor.
- Errante: rombo de 20 × 20 que gira.
- Buscador: cuadrado de 22 × 22 con un cuadrado interior de 10 × 10, gira 2 rad/s.
- Bobina: hexágono de radio 16 con tantos anillos interiores como `hp` (radios 4, 8, 12).
- Telegrafía: círculo que se contrae de radio 30 al radio del enemigo durante 700 ms.
- Celda: pila de 10 × 14 con borne superior de 4 × 2 y un rayo de 3 trazos dentro.
- Arena: rectángulo `(16, 16)–(784, 584)`; 4 bornes de 14 × 14 en las esquinas con "+" y "−" alternos dibujados con líneas; rejilla de pistas cada 40 px.
- Partículas: segmentos de 4 px.

Sin texto dibujado en canvas: el número de oleada va al HUD (NIVEL).

Puntuación:

- Errante 10 × VOLTAJE, Buscador 20 × VOLTAJE, Bobina 50 × VOLTAJE, celda 25 × VOLTAJE, oleada `n` superada = `100 × n`.
- Oleada 1 limpia sin celdas (6 Errantes a x1): `6 × 10 + 100 = 160`.
- Con 4 celdas recogidas en la oleada 1: CARGA 6 + 12 = 18 → VOLTAJE x2 tras la primera vez que llega a 10; aprox. 60–90 por bajas + 25–50 por celdas + 100.
- A VOLTAJE x10: Buscador = 200, Bobina = 500.
- Estimación alta: 40 oleadas, 40 enemigos por oleada con media ~30 pts a x10 = 12 000 por oleada + bonus `100 × n` → ~560 000 en total, muy por debajo de `SCORE_MAX` (9 999 999). `Math.min(score, SCORE_MAX)` igualmente.
- Una partida típica supera 1: basta una baja. Una partida terminada con FIN antes de la primera baja da 0 (el modal mostrará el error de puntuación no válida, aceptable según el contrato).

### Catálogo

```sql
-- supabase/migrations/<ts>_arena_voltio_playable.sql
insert into public.games (id, title, short, long, cat, cover, color, playable, sort_order)
values (
  'arena-voltio',
  'ARENA VOLTIO',
  'Esquiva la sobrecarga y dispara en ocho direcciones.',
  'Eres una chispa encerrada en una arena electrificada. Muévete con WASD y dispara con las flechas mientras oleadas de cargas hostiles brotan del suelo. Encadena bajas y recoge celdas para subir el VOLTAJE: un solo golpe y vuelve a x1. ¿Tu teclado no registra tantas teclas a la vez? Activa FUEGO AUTO con F y gira la mira con Q y E.',
  'SHOOTER',
  'cover-invaders',
  'magenta',
  true,
  (select max(sort_order) + 1 from public.games)
);
```

Hoy el máximo `sort_order` es 8 (`duelo-pixel`), así que la fila queda con 9.

## Estructura de archivos

```
lib/engines/twinstick.ts                            # NUEVO: createTwinStick(canvas, cb)
lib/engines/registry.ts                             # MODIFICA: registra arena-voltio
supabase/migrations/<ts>_arena_voltio_playable.sql  # NUEVO: insert de la fila
```

`components/game-player.tsx`, `components/game-canvas.tsx`, `lib/engines/types.ts`, `lib/engines/stats.ts`, `app/globals.css`, `lib/games.ts` y `app/juegos/[id]/jugar/page.tsx` no cambian. No se crea `public/games/arena-voltio/`. `lib/supabase/database.types.ts` no se regenera (solo cambian filas).

## Implementation plan

1. Releer `lib/engines/asteroids.ts`, `lib/engines/snake.ts` y `lib/engines/stats.ts` como referencia de estructura. Consultar `node_modules/next/dist/docs/01-app/` solo si surge algo de framework.
2. Crear `lib/engines/twinstick.ts`: factory con escalado `devicePixelRatio`, loop rAF con `dt` ≤ 50 ms y subpasos de ≤ 16,67 ms, estado `ready` dibujando arena, bornes, pistas y Chispa con indicador de mira, `destroy()` idempotente. Registrar `arena-voltio`. Verificar: con la fila aún inexistente la ruta no resuelve el juego; comprobar la escena temporalmente montando el motor desde la entrada del registro en `/juegos/arena-voltio/jugar` tras el paso 9, o revisar que `npm run build` compila.
3. Movimiento: `Space` en `ready` → `playing`, WASD con diagonal normalizada y recorte a la arena. Listeners `keydown`/`keyup`/`blur` en `window`, ignorar `input`/`textarea`/contenteditable, `preventDefault` en las teclas del juego fuera de `gameover`. Verificar: la Chispa se mueve en 8 direcciones a la misma velocidad y no sale de la arena.
4. Mira y disparo: vector de flechas, mira persistente, gracia diagonal de 80 ms, `Q`/`E`, `Space`, `F` con FUEGO AUTO, cadencia de 110 ms, tope de 40 proyectiles. Verificar: soltar ↑+← a la vez deja la mira en ↖; con FUEGO AUTO la Chispa dispara sin pulsar nada.
5. Enemigos y oleadas: telegrafía de 700 ms a ≥ 220 px, Errante/Buscador/Bobina con velocidades por oleada, composición por oleada, intervalo de aparición, pausa de 1500 ms, bonus `100 × n`, pulso del muro. Verificar: la oleada 1 trae 6 Errantes; la 2 trae 8 con Buscadores; Bobinas desde la 4.
6. Puntuación y VOLTAJE: puntos por baja y celda, CARGA, racha de 2 s, subida de VOLTAJE, tope x10 ("MAX"), celdas con drop, imán y caducidad, `onStats` con `statsEqual`, `Math.min` con `SCORE_MAX`. Verificar: HUD actualiza PUNTUACIÓN, NIVEL, VOLTAJE, CARGA y FUEGO.
7. Daño y fin: colisión enemigo–Chispa, −1 vida, VOLTAJE x1, descarga de 150 px, invulnerabilidad de 2 s con parpadeo, fin con Chispa magenta y `onGameOver(score)` una sola vez. Verificar: perder 3 vidas abre el modal con la puntuación real.
8. Dibujo final y ciclo de vida: formas y paleta de la tabla, partículas, glow solo en objetos principales; `pause`/`resume` (P, Escape, botón) vaciando `keys`, `visibilitychange` → `pause()` si `playing`, `end()` → `gameover` + `onGameOver(score)` una sola vez, `restart()` conservando `autoFire`. Verificar: salir y volver no duplica rAF ni listeners; `npm run lint` y `npm run build` pasan.
9. `npx supabase migration new arena_voltio_playable` con el SQL del Data model; `npm run db:push`; MCP `execute_sql` (`select id, title, cat, cover, color, playable, sort_order from public.games where id = 'arena-voltio'`) y `get_advisors` (security); reiniciar `npm run dev` (caché `"use cache"` del catálogo). Verificar: ARENA VOLTIO aparece en `/biblioteca` con filtro SHOOTER; con sesión, GUARDAR en `/juegos/arena-voltio/jugar` y el puntaje aparece en `/juegos/arena-voltio` y `/salon`.

## Acceptance criteria

- [ ] `npm run build` y `npm run lint` terminan sin errores.
- [ ] `npm run db:push` no reporta cambios pendientes; existe la fila `arena-voltio` con `title = 'ARENA VOLTIO'`, `cat = 'SHOOTER'`, `cover = 'cover-invaders'`, `color = 'magenta'`, `playable = true` y `sort_order = 9`; el resto de filas sin cambios.
- [ ] `get_advisors` (security) sin avisos nuevos.
- [ ] `git diff main -- components/game-player.tsx lib/engines/types.ts app/globals.css` está vacío.
- [ ] `/biblioteca` muestra ARENA VOLTIO con la cover `cover-invaders` y aparece al filtrar SHOOTER.
- [ ] `/juegos/arena-voltio/jugar` muestra en el CRT la arena con muro cyan, 4 bornes bronce y la Chispa en el centro con la mira hacia la derecha, y el overlay "PULSA ESPACIO PARA EMPEZAR" con las filas MOVER, DISPARAR, GIRAR MIRA, FUEGO AUTO y PAUSA.
- [ ] Espacio arranca la partida sin disparar y la primera telegrafía aparece ~0,8 s después.
- [ ] WASD mueven la Chispa; en diagonal recorre la misma distancia por segundo que en recto (260 px/s); no atraviesa el muro.
- [ ] Cada flecha dispara en su dirección y dos flechas adyacentes disparan en diagonal; la cadencia es de ~9 proyectiles por segundo.
- [ ] Al soltar todas las flechas la mira se queda en la última dirección (indicador visible).
- [ ] Tras disparar en ↖ con ↑+←, soltar las dos flechas con hasta 80 ms de diferencia deja la mira en ↖, no en ↑ ni en ←.
- [ ] `Q` gira la mira 45° antihorario y `E` 45° horario; mantenerlas pulsadas no gira de forma continua.
- [ ] `ESPACIO` en `playing` dispara hacia la mira actual.
- [ ] `F` alterna FUEGO entre MANUAL y AUTO en el HUD; en AUTO la Chispa dispara sin pulsar teclas de disparo; JUGAR DE NUEVO conserva el modo elegido.
- [ ] **Ghosting, esquema clásico:** en un teclado de membrana, mantener W+A y pulsar ↑+←; si el teclado pierde una tecla, la partida no se bloquea, ninguna tecla queda "pegada" al soltarlas todas y la Chispa se detiene.
- [ ] **Ghosting, esquema mira persistente:** con FUEGO AUTO, mantener W+A mientras se toca ↑+← brevemente: la Chispa sigue moviéndose en ↖ y disparando en ↖ sin mantener ninguna flecha.
- [ ] **Ghosting, esquema una mano:** sin tocar las flechas, mover con WASD, girar con `Q`/`E` y disparar con `ESPACIO` cubre las 8 direcciones de disparo con un máximo de 3 teclas simultáneas.
- [ ] Cambiar de ventana (alt-tab) con teclas pulsadas y volver: ninguna tecla queda pulsada.
- [ ] `/juegos/arena-voltio` muestra el `long` con el aviso "Activa FUEGO AUTO con F y gira la mira con Q y E".
- [ ] La oleada 1 trae exactamente 6 Errantes; la oleada 2 trae 8 enemigos y puede incluir Buscadores; no aparecen Bobinas antes de la oleada 4.
- [ ] Ningún enemigo aparece a menos de 220 px de la Chispa y cada aparición se anuncia con un anillo que se contrae durante ~0,7 s, durante el cual no hace daño.
- [ ] Al eliminar el último enemigo de la oleada `n` se suman `100 × n` y NIVEL pasa a `n + 1` tras ~1,5 s.
- [ ] Errante a x1 suma 10, Buscador 20, Bobina 50 (tras 3 impactos); celda a x1 suma 25.
- [ ] Una baja suma 1 a CARGA y una celda 3; al llegar a 10/10, VOLTAJE sube a x2 y CARGA vuelve al resto; a x2 un Errante suma 20.
- [ ] Pasar 2 s sin bajas ni celdas pone CARGA a 0/10 sin bajar VOLTAJE.
- [ ] En x10 CARGA muestra MAX y VOLTAJE no sube más; VOLTAJE se muestra en magenta desde x5.
- [ ] Recibir un golpe resta 1 vida, pone VOLTAJE x1 y CARGA 0/10, elimina los enemigos a ≤ 150 px y deja la Chispa parpadeando 2 s sin recibir daño.
- [ ] Perder la última vida deja la Chispa en magenta y abre el modal FIN DEL JUEGO con la puntuación real.
- [ ] Las celdas parpadean antes de desaparecer a los 6 s y se acercan solas a ≤ 60 px.
- [ ] El HUD muestra JUGADOR, PUNTUACIÓN, VIDAS, NIVEL, VOLTAJE, CARGA y FUEGO, y se actualiza durante la partida sin re-renderizar cada frame.
- [ ] JUGAR DE NUEVO deja PUNTUACIÓN 0, VIDAS 3, NIVEL 01, VOLTAJE x1, CARGA 0/10, Chispa en el centro, jugando inmediatamente.
- [ ] PAUSA, `P` y `Escape` congelan la arena y muestran "EN PAUSA"; REANUDAR / `P` / `Escape` la continúan; cambiar de pestaña deja el juego en pausa.
- [ ] Una tecla de movimiento o disparo mantenida durante la pausa no se aplica al reanudar hasta volver a pulsarla.
- [ ] FIN durante la partida abre el modal con la puntuación actual.
- [ ] Las teclas del juego (flechas, Espacio, WASD, Q, E, F) no hacen scroll ni reactivan botones con foco.
- [ ] Salir y volver a entrar no duplica la velocidad del juego, rAF ni listeners.
- [ ] Con sesión, GUARDAR deja una fila en `scores` con `game_id = 'arena-voltio'` y el puntaje aparece en `/juegos/arena-voltio` (leaderboard, PARTIDAS, MEJOR GLOBAL) y en `/salon` pestaña ARENA VOLTIO sin reiniciar el servidor.
- [ ] Invitado ve "INICIA SESIÓN PARA COMPETIR" y no puede guardar.
- [ ] `/juegos/rocas/jugar`, `/juegos/caida/jugar`, `/juegos/bloque-buster/jugar` y `/juegos/serpentina/jugar` se ven y juegan igual que antes.
- [ ] Un juego no jugable (p.ej. `/juegos/gloton/jugar`) sigue mostrando el simulador y "PARTIDA DEMO · NO PUNTÚA".
- [ ] En viewport táctil emulado el overlay muestra "REQUIERE TECLADO".
- [ ] El canvas se ve nítido con `devicePixelRatio` 2.
- [ ] Con 60 enemigos y 200 partículas en pantalla el juego mantiene ~60 fps en un portátil medio.
- [ ] Sin errores de hidratación ni de consola en `/juegos/arena-voltio/jugar`.

## Decisions

- **Yes:** diseño autónomo de game jam; todas las decisiones son propuesta pendiente de revisión.
- **Yes:** entrada nueva `arena-voltio` (`insert`) en vez de reutilizar un mock. `invasores` es un shooter de cañón horizontal: convertirlo en twin-stick traicionaría su ficha.
- **No:** reutilizar `invasores` ni `rocas`.
- **Yes:** `cat = 'SHOOTER'`, `color = 'magenta'`, `cover = 'cover-invaders'`. La cover (enemigos de colores + un punto cyan abajo) encaja con "chispa contra cargas" sin tocar `app/globals.css`; magenta lo distingue de `invasores` (verde).
- **No:** cover CSS nueva. Exigiría modificar `app/globals.css`; va en otro spec si se quiere.
- **Yes:** WASD mueve y flechas disparan, como pidió el usuario; ESPACIO también dispara hacia la mira.
- **Yes:** mira persistente + gracia diagonal de 80 ms. Las dos flechas casi nunca se sueltan en el mismo frame; sin gracia, la diagonal "salta" a cardinal al soltar.
- **Yes:** FUEGO AUTO con `F`, por defecto MANUAL y conservado en `restart()`. Respeta el esquema pedido por el usuario y quita una tecla mantenida a quien tenga ghosting.
- **No:** FUEGO AUTO activado por defecto (el jugador no entendería por qué dispara solo) ni guardarlo en `localStorage` (estado fuera del motor; otro spec).
- **Yes:** `Q`/`E` giran la mira 45°. Permiten las 8 direcciones sin pulsar dos flechas a la vez; los clusters WASD+Q/E suelen estar optimizados contra ghosting en teclados de juego.
- **No:** teclas de bloqueo de mira (`Shift`): con mira persistente y FUEGO AUTO ya se puede disparar en una dirección fija mientras se mueve; añadiría una fila más sin ganancia.
- **No:** teclas de mira alternativas en otra zona (IJKL, teclado numérico): IJKL repite el problema de 4 teclas y el numérico no existe en portátiles.
- **No:** ratón para apuntar. Lo resolvería del todo, pero cambia el juego y el `canvas` necesitaría listeners extra; propuesta para un spec aparte.
- **Yes:** aviso de ghosting en el `long` del catálogo. El overlay solo admite filas de controles (`keys` + `action`); no se toca `game-player.tsx` para añadir texto libre.
- **Yes:** limpiar `keys` en `blur`, pausa, reanudar y reiniciar, e ignorar `keyup` sin `keydown`. El ghosting y el alt-tab dejan eventos huérfanos.
- **No:** detección automática de ghosting: el navegador no recibe el `keydown` perdido, así que no hay señal fiable.
- **Yes:** VOLTAJE x1..x10 alimentado por CARGA (baja +1, celda +3, cada 10 sube); racha de 2 s que solo borra la CARGA; daño a x1. Cumple "sube al encadenar y recoger, se pierde al recibir daño" sin castigar doble una pausa corta.
- **No:** perder VOLTAJE al caducar la racha (demasiado punitivo con oleadas que tardan en aparecer) ni multiplicador continuo decimal (HUD ruidoso).
- **Yes:** 3 vidas, descarga de 150 px e invulnerabilidad de 2 s sin estado `dead`. Evita muertes en cadena y mantiene el flujo.
- **No:** una sola vida (castiga demasiado el ghosting) ni vidas extra por puntos.
- **Yes:** muros que frenan, no matan. El peligro son las cargas.
- **Yes:** telegrafía de 700 ms a ≥ 220 px. Ninguna aparición mata sin aviso.
- **Yes:** 3 tipos de enemigo con desbloqueo por oleada y sin oleada máxima; NIVEL = oleada.
- **No:** jefes, obstáculos o separación entre enemigos (los Buscadores pueden solaparse; legible y barato).
- **Yes:** subpasos de ≤ 16,67 ms. A 640 px/s y `dt` de 50 ms un proyectil avanzaría 32 px y atravesaría un Errante (26 px de ventana).
- **Yes:** HUD con VIDAS, NIVEL y extras VOLTAJE, CARGA, FUEGO. FUEGO hace visible el modo para depurar el ghosting.
- **No:** texto "OLEADA N" en canvas: contradice la regla de no dibujar HUD en canvas; el pulso del muro y NIVEL bastan.
- **Yes:** una fila por `action`; ESPACIO va en DISPARAR para no repetir la `key` de React (lección de SPEC 08).
- **Yes:** reutilizar `EngineEntry`, `statsEqual` y el HUD de SPEC 07 sin tocarlos; leaderboard heredado de SPEC 06.
- **No:** sonido ni táctil. Van en su propio spec.
- **Yes:** la migración es el último paso. `arena-voltio` no existe en el catálogo (ni acepta puntajes) hasta que el motor está completo.

## Risks

| Risk                                                                 | Mitigation                                                                                                           |
| -------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Ghosting: el teclado no registra W+A+↑+← (3–4 teclas)                | Mira persistente, gracia diagonal, FUEGO AUTO (`F`), giro de mira `Q`/`E`, disparo con ESPACIO; aviso en la ficha; criterios de los 3 esquemas. |
| Teclas "pegadas" por `keyup` perdido o alt-tab                       | `keys` se vacía en `blur`, pausa, reanudar y reiniciar; `keyup` sin `keydown` se ignora; criterio explícito.         |
| Ghosting también en WASD+Q/E o WASD+Espacio en algunos teclados      | Tres esquemas alternativos; si falla uno, FUEGO AUTO + toques de flecha sigue funcionando. Ratón como spec futuro.   |
| La diagonal salta a cardinal al soltar las flechas                   | Gracia de 80 ms; criterio explícito.                                                                                 |
| Proyectiles atraviesan enemigos con `dt` grande                      | Subpasos de ≤ 16,67 ms.                                                                                              |
| Muerte injusta al aparecer un enemigo encima                         | Telegrafía de 700 ms sin daño, a ≥ 220 px; invulnerabilidad de 2 s y descarga tras cada golpe.                      |
| Rendimiento con muchas entidades y `shadowBlur`                      | Topes (60 enemigos, 40 proyectiles, 12 celdas, 200 partículas); glow solo en objetos principales, no en partículas ni pistas. |
| `onStats` cada frame por CARGA/racha                                 | Emisión al final del frame solo si `statsEqual` es falso; CARGA cambia por eventos, no por tiempo.                   |
| Partida con 0 puntos (FIN antes de la primera baja)                  | Aceptado por el contrato: el modal muestra el error de puntuación no válida.                                         |
| Caché del catálogo no ve la fila nueva en dev                        | Reiniciar `npm run dev`; documentado en el paso 9.                                                                   |
| `sort_order` colisiona si otro spec del jam inserta antes            | `(select max(sort_order) + 1 from public.games)` en el `insert`.                                                     |
| Puntaje supera `SCORE_MAX`                                           | Imposible en la práctica (~560 000 en 40 oleadas); `Math.min(score, SCORE_MAX)` igualmente.                          |

## What is **not** in this spec

- Ratón, gamepad, táctil / móvil.
- Redefinir teclas, persistir FUEGO AUTO, test de teclado.
- Power-ups de arma, jefes, obstáculos, varias arenas, vidas extra.
- Cover CSS propia.
- Sonido.
- Cambios en el reproductor o el HUD.
- Anti-trampas.
- Tests automatizados.

Each one of those, if it lands, goes in its own spec.
