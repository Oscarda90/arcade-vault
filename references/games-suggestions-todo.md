# Sugerencias de juegos — ToDo

_Mantenido por el agente game-planner. Última actualización: 2026-11-26_

## Pendientes

- [ ] **INVASORES** (`invasores`) · SHOOTER · esfuerzo M · origen mock · sugerido 2026-11-26 · **RECOMENDADA**
  - Por qué encaja: mock existente (URL, `cover-invaders`, color green, orden 5). Shooter fijo, distinto del vectorial libre de ROCAS. Teclado puro, lives+level nativos del HUD.
  - Puntuación: puntos por alien según fila (10/20/30), nave nodriza bonus aleatorio (50–300), bonus por oleada limpia. Fin: 0 vidas o aliens tocan la superficie. Primer alien ya da ≥ 1.
  - Riesgos: sin referencia en `started-games/` (diseño desde cero). Escudos destructibles por píxel = complejidad; simplificar a bloques. Ajustar `long` si se omiten escudos.
  - Siguiente paso: `/nuevo-juego invasores`
- [ ] **RANARIA** (`ranaria`) · ARCADE · esfuerzo M · origen mock · sugerido 2026-11-26
  - Por qué encaja: mock existente; mecánica de cruce por carriles, nueva en la plataforma. Teclado por pasos.
  - Puntuación: +10 por carril avanzado nuevo, +50 por nenúfar ocupado, bonus por tiempo restante, bonus por ronda completa. Fin: 0 vidas.
  - Riesgos: temporizador por vida (extra `tiempo`); colisión con troncos/arrastre requiere cuidado. Sin referencia.
  - Siguiente paso: `/nuevo-juego ranaria`
- [ ] **GLOTÓN** (`gloton`) · ARCADE · esfuerzo L · origen mock · sugerido 2026-11-26
  - Por qué encaja: mock existente; laberinto + persecución, muy distinto a los actuales.
  - Puntuación: punto 10, píldora 50, espectros 200/400/800/1600 en cadena, laberinto limpio → nivel+1. Fin: 0 vidas.
  - Riesgos: IA de 4 espectros, movimiento en grilla con giro anticipado, laberinto propio (no copiar el clásico). Sin referencia.
  - Siguiente paso: `/nuevo-juego gloton`
- [ ] **DUELO PIXEL** (`duelo-pixel`) · VERSUS · esfuerzo S · origen mock · sugerido 2026-11-26
  - Por qué encaja: única categoría VERSUS; motor simple. Solo vs CPU (2 jugadores locales fuera de scope).
  - Puntuación: requiere conversión — p.ej. +1 por rebote devuelto, +100 por punto ganado; fin al perder N puntos. Revisar `long` (promete 2 jugadores).
  - Riesgos: score natural es 11-x, no acumulativo; diseño de conversión decide si es divertido competir.
  - Siguiente paso: `/nuevo-juego duelo-pixel`

### Ronda 2 · 2026-11-26 (consolidado de 4 game-planner paralelos · estado: sugerido)

Notas: `cat` solo admite ARCADE|PUZZLE|SHOOTER|VERSUS → ARCADE salvo shooters/puzzles; categoría nueva = migración aparte. Todos origen original. Top 4 global (S, géneros ausentes): `fusion`, `salto-neon`, `descenso`, `nucleo`.

#### Acción / Shooter (cat SHOOTER)

- [ ] `nucleo` · **NÚCLEO** · S · torreta orbital defiende núcleo central de oleadas en espiral · riesgo bajo · **top categoría / top 4**
- [ ] `arena-voltio` · **ARENA VOLTIO** · M · twin-stick en arena, WASD+flechas, multiplicador · riesgo ghosting de teclado
- [ ] `tormenta-neon` · **TORMENTA NEÓN** · L · shmup vertical con power-ups y jefes · riesgo contenido/balance
- [ ] `sonda-abisal` · **SONDA ABISAL** · M · scroll lateral en caverna procedural con oxígeno · riesgo caverna siempre pasable
- [ ] `cupula` · **CÚPULA** · M · defensa antimisiles, mira por teclado, explosiones en cadena · riesgo puntería con teclado; diferenciar nombre/arte/mecánica propia

#### Puzzle (cat PUZZLE)

- [ ] `fusion` · **FUSIÓN NEÓN** · S · grilla 4x4/5x5, deslizar y fundir iguales · riesgo diferenciar nombre/arte/mecánica propia · **top categoría / top 4**
- [ ] `gotera` · **GOTERA** · M · pares de gotas, grupos de 4+ estallan con cadenas por gravedad · riesgo parecerse a CAÍDA; diferenciar nombre/arte/mecánica propia
- [ ] `cristales` · **CRISTALES** · M · match-3 8x8 con cursor y límite de movimientos · riesgo swap con teclado + reshuffle
- [ ] `burbujero` · **BURBUJERO** · M-L · lanzador de burbujas en grilla hex, techo baja · riesgo geometría hex/snap
- [ ] `caudal` · **CAUDAL** · M · colocar tuberías antes de que avance el fluido · riesgo score 0 → dar ≥1 por pieza (id renombrado de `tuberia`)

#### Reflejos / Plataformas / Carreras (cat ARCADE)

- [ ] `salto-neon` · **SALTO NEÓN** · S · runner lateral automático con salto variable · riesgo bajo · **top categoría / top 4**
- [ ] `carril-cero` · **CARRIL CERO** · M · autopista top-down 5 carriles con combustible · riesgo solape con RANARIA
- [ ] `ascenso` · **ASCENSO** · S-M · plataformas vertical, láser que sube, propulsor · riesgo diferenciar nombre/arte/mecánica propia
- [ ] `orbita` · **ÓRBITA** · S · un botón, saltar entre anillos esquivando barreras · riesgo poca profundidad
- [ ] `tunel-prisma` · **TÚNEL PRISMA** · M · túnel poligonal pseudo-3D, rotar para pasar huecos · riesgo pseudo-3D + fotosensibilidad; diferenciar nombre/arte/mecánica propia

#### Deportes / Estrategia / Experimental (cat ARCADE)

- [ ] `descenso` · **DESCENSO** · S · esquí vertical con puertas y racha · riesgo bajo · **top categoría / top 4**
- [ ] `pulso` · **PULSO** · M · ritmo 4 carriles DFJK con WebAudio procedural · riesgo latencia de audio
- [ ] `aro-neon` · **ARO NEÓN** · M · tiro a canasta con barras oscilantes ángulo/fuerza · riesgo colisión con aro
- [ ] `pendulo` · **PÉNDULO** · M · balanceo con cuerda entre anclajes, un botón · riesgo física de cuerda
- [ ] `bastion` · **BASTIÓN** · L · tower defense en grilla con cursor y 3 torretas · riesgo balance + UI por teclado

## En spec / implementados

- [x] **ROCAS** (`rocas`) · SPEC 05 · Implementado
- [x] **CAÍDA** (`caida`) · SPEC 07 · Implementado
- [x] **BLOQUE BUSTER** (`bloque-buster`) · SPEC 08 · Implementado
- [x] **SERPENTINA** (`serpentina`) · SPEC 09 · Implementado

## Descartados

_(ninguno)_
