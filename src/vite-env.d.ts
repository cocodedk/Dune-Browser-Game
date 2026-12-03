// src/vite-env.d.ts
// Ambient declaration for the vite.config.ts `define` block. `vite/client`
// itself is already pulled in via tsconfig.json's "types" array, so no
// triple-slash reference is needed here — just the build-time globals.

/** package.json's `version`, inlined at build time (vite.config.ts). Read
 * by the title screen (ui/title/TitleHome.tsx) for its version identifier. */
declare const __APP_VERSION__: string

/** Whether public/assets/sprites holds both atlas files at build time
 * (vite.config.ts). Read by ui/sprites/atlas.ts, which skips the request without them. */
declare const __HAS_SPRITE_ATLAS__: boolean
