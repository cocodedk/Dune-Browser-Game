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

/** Character ids with a PNG in public/assets/portraits at build time (vite.config.ts). */
declare const __USER_PORTRAITS__: readonly string[]

/** Sound keys with an .ogg in public/assets/audio at build time (vite.config.ts). */
declare const __AUDIO_KEYS__: readonly string[]
