import { execFileSync } from 'node:child_process'
import { describe, it, expect } from 'vitest'

const SCRIPT = 'scripts/check-tier.sh'
const UNIT_TIER = ['lint', 'types', 'unit']
const SHOP_TIER = ['lint', 'shop', 'types', 'unit']
const FULL_TIER = ['build', 'e2e', 'lint', 'types', 'unit']

/** The checks the script prints for these staged paths. */
function checksFor(...paths: string[]): string[] {
  const out = execFileSync(SCRIPT, { input: paths.join('\n') + '\n', encoding: 'utf8' })
  return out.split('\n').filter(Boolean)
}

describe('check-tier.sh', () => {
  it('needs nothing for docs', () => {
    expect(checksFor('README.md', 'docs/x.png')).toEqual([])
  })

  it('needs lint, types and unit for engine, data and unit tests', () => {
    expect(checksFor('src/game-engine/DialogueSystem.ts')).toEqual(UNIT_TIER)
    expect(checksFor('src/data/x.ts')).toEqual(UNIT_TIER)
    expect(checksFor('src/ui/moments.test.ts')).toEqual(UNIT_TIER)
    expect(checksFor('scripts/check-tier.test.ts')).toEqual(UNIT_TIER)
  })

  it('adds the shop type check only for the shop, its tests included', () => {
    expect(checksFor('vehicle-shop/ornihopter/src/x.ts')).toEqual(SHOP_TIER)
    expect(checksFor('vehicle-shop/ornihopter/src/x.test.ts')).toEqual(SHOP_TIER)
  })

  it('runs build and Playwright, but not the shop check, for anything else', () => {
    expect(checksFor('src/ui/StatusBar.tsx')).toEqual(FULL_TIER)
    expect(checksFor('src/ui/opening/OpeningScene.tsx')).toEqual(FULL_TIER)
    expect(checksFor('package.json', 'docs/x.md')).toEqual([...FULL_TIER, 'shop'].sort())
  })
})
