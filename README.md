# `Zefa77` — `ZEFA-01` Disassembling Workstation Portfolio

**[Live Portfolio](https://zefa77.github.io/portfolio/)** · **[GitHub Profile](https://github.com/Zefa77)**

Interactive scroll-driven 3D hardware portfolio built with **React 19**, **TypeScript**, **Vite**, and **Three.js (WebGL2 PBR)** featuring tactile studio-stone surfaces, click-to-inspect 3D hardware modules with in-place **"How it works"** breakdowns, auto-playing per-project live demos, an interactive night-mode terminal, and an overhead 3D knolling bench.

## The 4 Shipped Modules Inside `ZEFA-01`

1. **16:10 OLED Telemetry Display** — [Foxback](https://github.com/Zefa77/foxback) (auto-playing meltdown detector & secret-scrubbing `[r]` rescue prompt simulator)
2. **Workstation Motherboard & Clock PCB** — [Lynxpace](https://github.com/Zefa77/lynxpace) (live 1 Hz Work-to-ETA speedometer & automatic `+24s` scope-spike demo)
3. **RF / OSINT Transceiver & Dipole Card** — [Ghostcheck](https://github.com/Zefa77/ghostcheck) (auto-sweeping 550-site NDJSON dot-matrix scanner on `127.0.0.1` with `0` DB rows)
4. **65% Mechanical Control Deck** — [Vocab AI](https://github.com/Zefa77/vocab-ai) (auto-cycling 0.8B LoRA prompt sharpener with protected verbatim token locking)

## Local Development

```bash
npm install
npm run dev      # hot-reload dev server
npm run build    # strict TypeScript check + static dist/ bundle
npm run preview  # preview production bundle locally
```

## Deployment

Configured with `base: './'` in `vite.config.ts` and a GitHub Pages workflow in `.github/workflows/deploy.yml` so it deploys cleanly to GitHub Pages (subpath or root).
