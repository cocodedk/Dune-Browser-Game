// src/ui/map2d/ambientAudio.ts
// The 2D host's ambient sound: the same AudioManager the 3D scene uses, so the
// wind follows the hour and the StatusBar mute toggle (audio:mute ->
// audio:changed) works under ?view=2d too.

import { AMBIENT_DESERT, AudioManager } from '../../audio/AudioManager'
import { DAY_SECONDS } from '../../game-engine/TimeSystem'
import { dayFraction } from '../../scene/atmosphere'

export interface AmbientAudio {
  /** Feed the world clock once a frame. */
  update(time: number): void
  dispose(): void
}

export function startAmbientAudio(): AmbientAudio {
  const audio = new AudioManager()
  audio.playAmbient(AMBIENT_DESERT)
  return {
    update: time => audio.setDayFraction(dayFraction(time, DAY_SECONDS)),
    dispose: audio.dispose,
  }
}
