<p align="center"><img src="assets/demo.gif" alt="ARA 1809 demo" width="720"></p>

<p align="center"><img src="assets/logo.svg" alt="ARA 1809 logo" width="120"></p>

# ARA 1809 — Planejador de Roteiro de Estrada

**Marcadores para cada dia: paradas, limites de direção, descanso e combustível — só na sua máquina.**

[English](README.md) · [Português](README.pt-BR.md) · [Español](README.es.md)

![CI](https://github.com/allyxzs/ara1809/actions/workflows/ci.yml/badge.svg)

## O que faz

O ARA 1809 transforma uma lista de paradas com distâncias em um roteiro dia a dia: encaixa trechos em dias respeitando seus limites de minutos e km por dia, insere dias de descanso onde você pedir, aponta trechos longos e dias apertados e estima combustível e custo.

- Marcadores de rodovia por dia com trechos, pernoite e nota de paisagem
- Encaixe por limites de direção com alertas de trecho longo, dia apertado e sem descanso
- Estimativa de litros e custo a partir do seu consumo e preço
- Interface trilíngue EN (padrão) / PT / ES com preferência salva
- CLI + API JSON local, demo determinística offline, gráfico SVG do próprio código

## Interface

![ARA 1809](assets/print.png)

## Gráfico gerado pelo próprio código

![chart](assets/grafico.svg)

## Rodar localmente

Sem dependências externas. Só biblioteca padrão. (TypeScript on Node 22+ (native type stripping), standard library only)

```bash
./bin/ara1809 demo
./bin/ara1809 plan exemplo/rota.json
./bin/ara1809 grafico assets/grafico.svg
./bin/ara1809 serve   # http://127.0.0.1:18090
make check
```

## Demo determinística

```text
ARA 1809 — Road Trip Itinerary Builder (demo, 2026-12-18)
- Day 1 2026-12-18  Aurora Bay -> Coral Cliffs  420 km  5h 15m driving  overnight Coral Cliffs
- Day 2 2026-12-19  rest at Coral Cliffs
- Day 3 2026-12-20  Coral Cliffs -> Lagoon Port  460 km  5h 46m driving  overnight Lagoon Port  [tight_day]
- Day 4 2026-12-21  Lagoon Port -> Sunset Cape  390 km  4h 53m driving  (finish)
1270 km · 4 days (3 driving, 1 rest) · longest day 460 km · fuel 101.6 L · cost 162.56 · warnings: tight_day
```

## Exemplo de entrada

Veja [`exemplo/`](exemplo/) — dados fictícios e fixos (data de referência 2026-12-18), totalmente offline. Paradas têm `kmFromPrev`, `scenic` opcional (1–5) e `restDays`; limites são `maxDriveMinutesPerDay` e `maxKmPerDay`.

## API local

| Método | Rota | Descrição |
|---|---|---|
| GET | `/api/health` | `{"ok":true,"agente":"ara1809","porta":18090}` |
| GET | `/api/demo` | resumo determinístico da demo |
| POST | `/api/plan` | planejar uma rota `{stops:[...], maxKmPerDay, ...}` |

## Testes

```bash
make test
make check   # testes + diff do gráfico byte a byte + demo + exemplo
```

## Privacidade

Roda só em `127.0.0.1`, offline, sem telemetria, sem CDN e sem nuvem. Seus dados nunca saem da sua máquina. A interface é trilíngue (EN padrão, PT, ES) com a preferência salva em `localStorage`.

## Limites honestos

É um planejador local sobre distâncias e limites que você fornece. **Não** tem trânsito ao vivo, condições da via, clima nem preços de combustível, e não substitui orientações oficiais de segurança viária — nunca dirija cansado e pare sempre que precisar. As paradas da demo são fictícias.

## Licença

MIT © 2026 allyxzs. See [LICENSE](LICENSE).
