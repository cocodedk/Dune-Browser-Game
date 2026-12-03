import { describe, it, expect, afterEach } from 'vitest'
import { EventBus } from '../EventBus'
import { AudioManager } from './AudioManager'
import { MOMENT_TONES, playMomentTone, type MomentKind } from './momentTones'

// No window or AudioContext in unit tests: the tones must stay silent and
// never throw. A recording stand-in checks what a real context would get.

const KINDS: MomentKind[] = ['pledge', 'delivery', 'tithe']

function fakeContext() {
  const started: number[] = []
  const stopped: number[] = []
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} })
  const node = () => ({ connect: (n: unknown) => n, disconnect() {} })
  const context = {
    currentTime: 10,
    createOscillator: () => ({
      ...node(), type: '', frequency: param(), onended: null,
      start: (t: number) => { started.push(t) },
      stop: (t: number) => { stopped.push(t) },
    }),
    createGain: () => ({ ...node(), gain: param() }),
  }
  return { context: context as unknown as AudioContext, started, stopped }
}

describe('moment tones', () => {
  let audio: AudioManager | null = null
  afterEach(() => { audio?.dispose(); audio = null })

  it('play nothing and do not throw without an AudioContext', () => {
    audio = new AudioManager()
    for (const kind of KINDS) expect(() => audio!.playMoment(kind)).not.toThrow()
    EventBus.emit('audio:mute')
    for (const kind of KINDS) expect(() => audio!.playMoment(kind)).not.toThrow()
  })

  it('schedule every note from now, and stop each one', () => {
    for (const kind of KINDS) {
      const { context, started, stopped } = fakeContext()
      playMomentTone(context, {} as AudioNode, kind)
      expect(started).toEqual(MOMENT_TONES[kind].map(n => 10 + n.at))
      expect(stopped).toEqual(MOMENT_TONES[kind].map(n => 10 + n.at + n.length))
    }
  })

  it('give each moment its own notes', () => {
    const shapes = KINDS.map(k => JSON.stringify(MOMENT_TONES[k]))
    expect(new Set(shapes).size).toBe(KINDS.length)
  })
})
