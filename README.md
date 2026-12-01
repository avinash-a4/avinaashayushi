# AVINAASH × AYUSHI — The Living Digital Bouquet

> **Phase 4 — The Living Bouquet (Subtle Cinematic Animation Engine)**
> A living generative 3D typographic sculpture where three red roses, floral centres, curved stems, and lanceolate leaves—constructed entirely from **AVINAASH** and **AYUSHI** typography—breathe with light, shimmer with traveling highlights, and sway organically in cosmic particle drift.

---

## Quick Start

```bash
# Install dependencies
npm install

# Start the development server  (http://localhost:5173)
npm run dev

# Type-check without building
npm run typecheck

# Production build  →  dist/
npm run build

# Preview the production build locally
npm run preview
```

---

## Interactive Controls

| Input | Action |
|---|---|
| Left-drag | Orbit / rotate bouquet 360° |
| Scroll wheel | Zoom in / out to inspect individual glyphs and names |
| Right-drag | Pan camera across bouquet |
| **`A`** | **Pause / Resume** all animation (camera controls remain active) |
| **`R`** | Reset camera to default bouquet framing |
| **`T`** | Cycle typography density (**LOW** / **BALANCED** / **HIGH**) |
| **`P`** | Capture PNG screenshot directly from WebGL canvas |
| `0`–`5` | Diagnostic modes (`0`=Hide Typography, `1`=Guide Meshes, `3`=Unlit, `4`=PRODUCTION, `5`=Atlas) |

---

## Phase 4 Animation Architecture (`src/animation/`)

- `AnimationConfig.ts`: Centralized configuration for cycles, brightness bounds, sway angles, shimmer width, and particle counts.
- `AnimationClock.ts`: Clamped delta-time clock with seamless pause/resume, tab visibility pause, and `prefers-reduced-motion` support.
- `BreathingGlow.ts`: Smooth eased sinusoidal illumination across Central Rose (`5.8s`, `0.90–1.18`), Left/Right Roses (`6.5s`/`7.1s`, independent phase offsets), and green foliage (`7.2s`).
- `TravelingLight.ts`: Continuous `12.0s` Gaussian shimmer sweeping across ribbon progression coordinates in `character.frag.glsl`.
- `BotanicalSway.ts`: Hierarchical `THREE.Group` transforms producing subtle `1.1°–2.4°` organic stem and flower-head sway with zero per-frame allocations.
- `ParticleDrift.ts`: 96 subtle warm-white, soft-pink, and emerald halo particles drifting upward and diagonally via GPU shader (`1` draw call).
- `AmbientTwinkle.ts`: Coordinates calm, non-synchronized multi-frequency starfield twinkling.
- `AnimationManager.ts`: Master `Updatable` orchestrator updating GPU uniforms cleanly every frame.
