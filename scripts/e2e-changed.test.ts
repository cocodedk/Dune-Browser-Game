import { execFileSync } from 'node:child_process'
import { describe, it, expect } from 'vitest'

const SCRIPT = 'scripts/e2e-changed.sh'
const SMOKE = [
  'e2e/game.spec.ts', 'e2e/loadClean.spec.ts', 'e2e/map2d.spec.ts',
  'e2e/map2dLoop.spec.ts', 'e2e/opening.spec.ts', 'e2e/title.spec.ts',
]

/** The specs the script prints for these staged paths. */
function specsFor(...paths: string[]): string[] {
  const out = execFileSync(SCRIPT, { input: paths.join('\n') + '\n', encoding: 'utf8' })
  return out.split('\n').filter(Boolean)
}

describe('e2e-changed.sh', () => {
  it('needs no specs for docs, engine, data or unit tests', () => {
    expect(specsFor('README.md', 'docs/x.md', 'src/game-engine/DialogueSystem.ts',
      'src/data/x.ts', 'src/ui/moments.test.ts')).toEqual([])
  })

  it('runs the map2d specs for a scene2d or map2d change', () => {
    const specs = specsFor('src/ui/scene2d/x.ts')
    expect(specs).toContain('e2e/map2d.spec.ts')
    expect(specs).toContain('e2e/map2dTravel.spec.ts')
    expect(specs).toContain('e2e/scenePledge.spec.ts') // imports src/ui/scene2d
    expect(specs).toContain('e2e/webmcp.spec.ts') // imports src/ui/map2d
    expect(specsFor('src/ui/map2d/y.ts')).toEqual(specs)
  })

  it('runs the opening scene spec and the smoke set for an opening change', () => {
    expect(specsFor('src/ui/opening/x.tsx'))
      .toEqual([...SMOKE, 'e2e/openingScene.spec.ts'].sort())
  })

  it('runs the specs that import a changed e2e helper', () => {
    const helpers = specsFor('e2e/helpers.ts')
    expect(helpers).toContain('e2e/title.spec.ts')
    expect(helpers).toContain('e2e/parity.spec.ts') // through parityDriver.ts
    expect(helpers).toContain('e2e/play/act1.play.spec.ts')
    expect(helpers.every(s => s.endsWith('.spec.ts'))).toBe(true)
    expect(specsFor('e2e/parityDriver.ts')).toEqual(['e2e/parity.spec.ts'])
    expect(specsFor('e2e/play/playSteps.ts')).toContain('e2e/play/opening.play.spec.ts')
  })

  it('takes a helper already reached through another staged helper', () => {
    // A bare `return` handed back the failed [ -z ] status, and set -e quit.
    expect(specsFor('e2e/helpers.ts', 'e2e/parityDriver.ts')).toContain('e2e/parity.spec.ts')
  })

  it('runs a changed spec itself, and nothing for a deleted one', () => {
    expect(specsFor('e2e/faces.spec.ts')).toEqual(['e2e/faces.spec.ts'])
    expect(specsFor('e2e/no-such.spec.ts')).toEqual([])
  })

  it('runs the smoke set for any other change', () => {
    expect(specsFor('src/ui/StatusBar.tsx')).toEqual(SMOKE)
    expect(specsFor('package.json', 'docs/x.md')).toEqual(SMOKE)
  })
})
