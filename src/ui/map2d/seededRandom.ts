// src/ui/map2d/seededRandom.ts
// A small deterministic random source (linear congruential), shared by the
// map backdrop's grain and the ASCII storm texture. Pure.

// Numerical Recipes LCG constants, modulus 2^32.
const LCG_MULTIPLIER = 1664525
const LCG_INCREMENT = 1013904223
const LCG_MODULUS = 4294967296

/** Numbers in 0..1, the same sequence for the same seed. */
export function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state * LCG_MULTIPLIER + LCG_INCREMENT) % LCG_MODULUS
    return state / LCG_MODULUS
  }
}
