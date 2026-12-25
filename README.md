# Gretzky (`@Zefa77`) — `ZEFA-01` Disassembling Workstation Portfolio

**[Live Portfolio](https://zefa77.github.io/portfolio/)** · **[GitHub Profile](https://github.com/Zefa77)**

Interactive scroll-driven 3D hardware portfolio built with **React 19**, **TypeScript**, **Vite**, and **Three.js (WebGL2 PBR)** in an **Atelier Cobalt** colorway with flowing gradient titles, interactive per-project mini-widgets, a night-mode live terminal, an overhead 3D knolling bench, and full **"How it works"** architectural breakdowns for all 8 builds.

## Hardware Modules Inside `ZEFA-01`

1. **16:10 OLED Telemetry Display** — [Foxback](https://github.com/Zefa77/foxback) (interactive meltdown detector & secret-scrubbing rescue prompt simulator)
2. **Workstation Motherboard & Clock PCB** — [Lynxpace](https://github.com/Zefa77/lynxpace) (live Work-to-ETA speedometer & scope-spike calculator)
3. **Dual-Fan Spatial Compute GPU** — **Cozy Twilight Globe** (`16,000 km → 5 m` logarithmic altitude & `Float64` ENU handoff scrubber)
4. **RF / OSINT Transceiver & Dipole Card** — [Ghostcheck](https://github.com/Zefa77/ghostcheck) (live 550-site NDJSON scan matrix)
5. **65% Mechanical Control Deck** — [Vocab AI](https://github.com/Zefa77/vocab-ai) (protected-token prompt sharpener diff)

Plus **Nulan**, **Mission Control**, and **Token Luck Checker** in the expandable full-bleed Cobalt bench ledger.

## Local Development

```bash
npm install
npm run dev      # hot-reload dev server
npm run build    # strict TypeScript check + static dist/ bundle
npm run preview  # preview production bundle locally
```

## Deployment

Configured with `base: './'` in `vite.config.ts` and a GitHub Pages workflow in `.github/workflows/deploy.yml` so it deploys cleanly to GitHub Pages (subpath or root).
