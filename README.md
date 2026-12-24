# Harix Industries — Photorealistic 3D R&D Workshop (Optimized Blender Scene)

Interactive, freely explorable 3D portfolio and engineering workstation for **Harix Industries**, architected by **Harish Neralla** (B.Tech CSE, SRM Institute of Science and Technology, Kattankulathur • CGPA: `9.78/10.0`).

Powered by the full Malibu workshop scene (`Iron+man+workshop+enviornment.blend1` → optimized with Blender 5.3 into Draco-compressed WebP `.glb` streams) combined with the **Mark VII `.obj` armor suit**, **5 dual-scale `1280×800px` Stark holographic glass monitors**, and **free-roam navigation**.

---

## Browser Optimization Pipeline

- **Geometry Optimization:** `2,621,524` raw Blender polygons smartly decimated down to `796,677` polygons (targeting only hyper-dense sub-props >8k polys while preserving clean architecture and supercar silhouettes), plus **Draco mesh compression** (level 6).
- **Texture Optimization:** 98 oversized `4K`/`2K` packed textures downscaled to `<=1024px` and encoded as **WebP** (`quality=82`), compressing the `782 MB` `.blend1` source down to two progressive bundles:
  - `public/models/workshop_stage.glb` (`6.92 MB` — Building, Lights, Garage, PC, Workshop)
  - `public/models/workshop_vehicles_lounge.glb` (`10.79 MB` — Audi R8 / Porsche 911 / Pagani Huayra & Lounge)
- **Runtime 60 FPS Tuning:** Off-main-thread WASM `DRACOLoader` (`public/draco/`), static matrix freezing, selective shadow casting, `ACESFilmicToneMapping`, `RoomEnvironment` IBL, and subtle `UnrealBloomPass` (`0.92` threshold).

---

## Controls

- **`W A S D` / Arrow Keys** (`Shift` to sprint): Free-roam across the workshop floor with collision bounds.
- **`Q` / `E` (or `Space` / `C`)**: Adjust vertical elevation (`0.85m`–`4.5m`).
- **Mouse Drag-to-Look** or **`[F]` Free-Look** (PointerLock) + **Scroll Wheel** FOV zoom.
- **Click Floor**: Projects a cyan holographic floor waypoint and glides to that spot.
- **Presets (`[ESC]` Chair, `[1]`–`[5]` Monitors, `[6]` Bench, `[7]` Suit, `[8]` Workshop, `[9]` Cars, `[0]` Lounge)**: Pressing any `WASD` key releases into free-roam immediately.
- **`[LOAD .OBJ]`**: Import any custom `.obj` suit file live into the suspended Gantry & Machinist Bench.

---

## Verification & Deployment

```bash
npm install
npm run lint
npm run build
```

Deploy to Vercel (`vercel.json`) and lock `harixindustries.is-a.dev` via `domain-registration/harixindustries.json`.
