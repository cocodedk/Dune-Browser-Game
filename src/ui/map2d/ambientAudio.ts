// src/ui/map2d/ambientAudio.ts
// The 2D host's ambient sound: the same AudioManager the 3D scene uses, so the
// wind follows the hour and the StatusBar mute toggle (audio:mute ->
// audio:changed) works in the 2D view too. The same manager plays each
// moment's tone (Saltglass S137), so mute and volume cover those as well.

import { AMBIENT_DESERT, AudioManager } from '../../audio/AudioManager'
import { DAY_SECONDS } from '../../game-engine/TimeSystem'
import { dayFraction } from '../../scene/atmosphere'
import { watchMoments } from '../moments'

export interface AmbientAudio {
  /** Feed the world clock once a frame. */
  update(time: number): void
  dispose(): void
}

export function startAmbientAudio(): AmbientAudio {
  const audio = new AudioManager()
  audio.playAmbient(AMBIENT_DESERT)
  const unwatch = watchMoments(audio.playMoment)
  return {
    update: time => audio.setDayFraction(dayFraction(time, DAY_SECONDS)),
    dispose: () => {
      unwatch()
      audio.dispose()
    },
  }
}
