<p align="center"><img src="assets/demo.gif" alt="ARA 1809 demo" width="720"></p>

<p align="center"><img src="assets/logo.svg" alt="ARA 1809 logo" width="120"></p>

# ARA 1809 — Planificador de Ruta por Carretera

**Marcadores para cada día: paradas, límites de conducción, descanso y combustible — solo en tu máquina.**

[English](README.md) · [Português](README.pt-BR.md) · [Español](README.es.md)

![CI](https://github.com/allyxzs/ara1809/actions/workflows/ci.yml/badge.svg)

## Qué hace

ARA 1809 convierte una lista de paradas con distancias en una ruta día a día: reparte tramos en días respetando tus límites de minutos y km por día, inserta días de descanso donde pidas, señala tramos largos y días ajustados y estima combustible y costo.

- Marcadores de carretera por día con tramos, pernocta y nota de paisaje
- Reparto por límites de conducción con alertas de tramo largo, día ajustado y sin descanso
- Estimación de litros y costo desde tu consumo y precio
- Interfaz trilingüe EN (por defecto) / PT / ES con preferencia guardada
- CLI + API JSON local, demo determinista sin conexión, gráfico SVG del propio código

## Interfaz

![ARA 1809](assets/print.png)

## Gráfico generado por el propio código

![chart](assets/grafico.svg)

## Ejecutar localmente

Sin dependencias externas. Solo biblioteca estándar. (TypeScript on Node 22+ (native type stripping), standard library only)

```bash
./bin/ara1809 demo
./bin/ara1809 plan exemplo/rota.json
./bin/ara1809 grafico assets/grafico.svg
./bin/ara1809 serve   # http://127.0.0.1:18090
make check
```

## Demo determinista

```text
ARA 1809 — Road Trip Itinerary Builder (demo, 2026-12-18)
- Day 1 2026-12-18  Aurora Bay -> Coral Cliffs  420 km  5h 15m driving  overnight Coral Cliffs
- Day 2 2026-12-19  rest at Coral Cliffs
- Day 3 2026-12-20  Coral Cliffs -> Lagoon Port  460 km  5h 46m driving  overnight Lagoon Port  [tight_day]
- Day 4 2026-12-21  Lagoon Port -> Sunset Cape  390 km  4h 53m driving  (finish)
1270 km · 4 days (3 driving, 1 rest) · longest day 460 km · fuel 101.6 L · cost 162.56 · warnings: tight_day
```

## Ejemplo de entrada

Mira [`exemplo/`](exemplo/) — datos ficticios y fijos (fecha de referencia 2026-12-18), totalmente sin conexión. Las paradas llevan `kmFromPrev`, `scenic` opcional (1–5) y `restDays`; los límites son `maxDriveMinutesPerDay` y `maxKmPerDay`.

## API local

| Método | Ruta | Descripción |
|---|---|---|
| GET | `/api/health` | `{"ok":true,"agente":"ara1809","porta":18090}` |
| GET | `/api/demo` | resumen determinista de la demo |
| POST | `/api/plan` | planificar una ruta `{stops:[...], maxKmPerDay, ...}` |

## Pruebas

```bash
make test
make check   # pruebas + diff del gráfico byte a byte + demo + ejemplo
```

## Privacidad

Funciona solo en `127.0.0.1`, sin conexión, sin telemetría, sin CDN y sin nube. Tus datos nunca salen de tu máquina. La interfaz es trilingüe (EN por defecto, PT, ES) con la preferencia guardada en `localStorage`.

## Límites honestos

Es un planificador local sobre distancias y límites que aportas. **No** tiene tráfico en vivo, estado de la vía, clima ni precios de combustible, y no reemplaza las indicaciones oficiales de seguridad vial — nunca conduzcas cansado y detente siempre que lo necesites. Las paradas de la demo son ficticias.

## Licencia

MIT © 2026 allyxzs. See [LICENSE](LICENSE).
