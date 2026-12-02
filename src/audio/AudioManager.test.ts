import { describe, it, expect, afterEach } from 'vitest'
import { EventBus } from '../EventBus'
import { AudioManager } from './AudioManager'

// No window or AudioContext here: the manager must still answer the mute
// toggle, because the StatusBar reads its state from audio:changed.

type AudioState = { isPlaying: boolean; isMuted: boolean; volume: number }

describe('AudioManager without WebAudio', () => {
  const seen: AudioState[] = []
  const record = (state: AudioState) => { seen.push(state) }
  let audio: AudioManager | null = null

  afterEach(() => {
    audio?.dispose()
    audio = null
    EventBus.off('audio:changed', record)
    seen.length = 0
  })

  it('audio:mute flips the mute state and emits audio:changed', () => {
    audio = new AudioManager()
    EventBus.on('audio:changed', record)
    EventBus.emit('audio:mute')
    expect(seen[seen.length - 1]?.isMuted).toBe(true)
    EventBus.emit('audio:mute')
    expect(seen[seen.length - 1]?.isMuted).toBe(false)
    expect(audio.isMuted).toBe(false)
  })

  it('stops answering audio:mute once disposed', () => {
    audio = new AudioManager()
    audio.dispose()
    EventBus.on('audio:changed', record)
    EventBus.emit('audio:mute')
    expect(seen).toHaveLength(0)
  })
})
