// src/data/userPortrait.ts
// The user-supplied 2D portrait drop-in slot (chunk W3c — closes the open
// item recorded in project memory: "future figures are 2D ChatGPT images,
// need a portrait slot in dialogue UI").
//
// Contract, also documented for the user in public/assets/portraits/README.md:
//
//   public/assets/portraits/<characterId>.png
//   - characterId matches data/characters.ts's Character.id (e.g. aurel,
//     brannock, harrow) — see the README's id/name table — or, for an
//     archetype speaker, the id data/portraits.ts's portraitIdFor gives.
//   - square, pixel art at 64×64 or a whole multiple (128×128) suggested, face
//     centered and filling most of the frame (DialoguePortrait.tsx renders it
//     at 64×64, pixelated, with object-fit: cover).
//
// Pure (characterId, shipped ids) -> URL or null, so the resolution logic is unit-testable
// with no DOM. DialoguePanel prefers this image over the hand-drawn
// face (data/faces) and the initials frame; onError falls back to them (see ui/DialoguePortrait.tsx). The
// folder ships with the README and a .gitkeep only — no sample binaries — so this always
// falls back today. Saltglass S128: only ids in `shipped` (the caller passes
// __USER_PORTRAITS__, the PNGs vite.config.ts found) get a URL, so a load
// shows no 404.

// No leading slash — matches audio/AudioManager.ts's own
// ASSET_BASE convention (a relative URL resolved against the document,
// not an absolute one), so this keeps working the same way audio assets do
// if the app is ever served from anything other than the domain root.
export function userPortraitUrl(characterId: string, shipped: readonly string[]): string | null {
  return shipped.includes(characterId) ? `assets/portraits/${characterId}.png` : null
}
