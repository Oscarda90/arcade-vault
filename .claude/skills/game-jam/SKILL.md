---
name: game-jam
description: Game jam de Arcade Vault. Recibe un tema y lanza 3 agentes @game-jam en paralelo, cada uno con un enfoque distinto, que proponen 3 juegos distintos con spec completo (estilo SPEC 07/08/09) en specs/game-jam/<game-id>/spec.md, en Borrador. Úsalo cuando el usuario pida un game jam, varias propuestas de juego sobre un tema, o "3 juegos de <tema>". No escribe código.
argument-hint: 'tema del jam'
allowed-tools: Read, Glob, Agent, AskUserQuestion, Bash(date:*), Bash(ls:*), Bash(grep:*), Bash(cat:*)
---

# /game-jam — 3 juegos en paralelo sobre un tema

Orquesta un game jam: a partir de un tema, lanza **3 instancias del agente `game-jam` en paralelo** y devuelve 3 specs distintos en `specs/game-jam/<game-id>/spec.md`. Tú no diseñas los juegos: asignas enfoques, lanzas, verificas y resumes.

Responde en español, conciso.

## Contexto de sesión

Fecha de hoy:
!`date +%F`

Specs del jam existentes:
!`ls specs/game-jam/`

Catálogo sembrado (ids):
!`grep -n "^  ('" supabase/migrations/*_games_scores.sql`

Motores registrados hoy:
!`cat lib/engines/registry.ts`

## Fases

### 1. Tema

Tema = `$ARGUMENTS`. Si está vacío, pregúntalo con `AskUserQuestion` (ofrece 3 temas de ejemplo) y continúa con la respuesta.

### 2. Enfoques e ids prohibidos

- Asigna **3 enfoques distintos** para garantizar variedad. Por defecto:
  1. **Acción / arcade** — movimiento continuo, esquivar o disparar.
  2. **Puzzle / estrategia** — rejilla o decisiones, ritmo pensado.
  3. **Habilidad / reflejos** — timing, precisión o ritmo.

  Adáptalos si el tema pide otra partición más natural, pero que sigan sin solaparse.
- Ids prohibidos = todos los ids del catálogo sembrado + las carpetas de `specs/game-jam/`.
- Mecánicas ya jugables a no repetir: rotación + empuje con disparo (rocas), piezas que caen en rejilla (caida), paleta y pelota (bloque-buster), serpiente en rejilla (serpentina).

### 3. Lanzar en paralelo

En **un único mensaje**, haz 3 llamadas a la herramienta Agent con `subagent_type: "game-jam"` (una por enfoque). Prompt de cada una:

```
Tema del jam: <tema>
Tu enfoque: <enfoque N> — <descripción>
Fecha de hoy: <YYYY-MM-DD>
Ids prohibidos: <lista>
Los otros dos agentes trabajan en: <enfoque A>, <enfoque B>. No uses su tipo de mecánica.
No repitas mecánicas ya jugables: <lista>.
Diseña UN juego y escribe su spec en specs/game-jam/<game-id>/spec.md siguiendo tus instrucciones. Devuelve el resumen.
```

### 4. Verificar

- Glob `specs/game-jam/*/spec.md`: deben existir los 3 nuevos.
- Comprueba que los 3 ids son distintos entre sí y no están prohibidos, y que las mecánicas no se solapan (lee el Objective y el Scope de cada uno).
- Si falta un spec o hay colisión, relanza **solo** ese agente con la corrección explícita en el prompt (un reintento como máximo; si vuelve a fallar, repórtalo).

### 5. Resumen

Tabla de 3 filas: id · título · enfoque · mecánica (1 línea) · esfuerzo · ruta. Después:

- Siguiente paso: revisar los specs, elegir el/los ganadores, moverlos a `specs/NN-<id>-jugable.md` (NN = mayor de `specs/` + 1), cambiar Status a `Aprobado` y ejecutar `/spec-impl NN-<id>-jugable`.
- Opcional: `@game-planner` para registrarlos en `references/games-suggestions-todo.md`.

## Reglas

- No escribes specs ni código tú mismo; solo los agentes `game-jam` escriben, y solo en `specs/game-jam/<game-id>/`.
- Siempre 3 agentes, siempre en paralelo.
- No promociones ningún spec a `specs/` ni lo marques `Aprobado`: eso lo decide el usuario.
