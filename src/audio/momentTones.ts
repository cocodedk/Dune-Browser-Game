// src/audio/momentTones.ts
// Short generated sounds for the moments that matter: a clan pledged, the
// first saltglass delivered, the tithe paid in full (Saltglass S137).
//
// Built from oscillators, like the wind in ambient.ts, so there are no files
// to ship or fail to load. Each tone is a few notes with a quick rise and a
// soft fall; the caller passes the destination, so the manager's own gain
// (volume and mute) applies to them as it does to the wind.

export type MomentKind = 'pledge' | 'delivery' | 'tithe'

interface Note {
  /** Pitch in Hz. */
  freq: number
  /** Start, in seconds after the tone begins. */
  at: number
  /** How long the note sounds, in seconds. */
  length: number
}

const A4 = 440
const C5 = 523.25
const E5 = 659.25
const G5 = 783.99
const G3 = 196
const D4 = 293.66
const G4 = 392

/** Each moment's notes. Different shapes, so the ear tells them apart. */
export const MOMENT_TONES: Readonly<Record<MomentKind, readonly Note[]>> = {
  /** Two rising notes: someone new is with you. */
  pledge: [
    { freq: A4, at: 0, length: 0.35 },
    { freq: E5, at: 0.16, length: 0.6 },
  ],
  /** A quick climb: the first glass is in. */
  delivery: [
    { freq: C5, at: 0, length: 0.25 },
    { freq: E5, at: 0.1, length: 0.25 },
    { freq: G5, at: 0.2, length: 0.5 },
  ],
  /** A low, settled chord: the debt is off your back. */
  tithe: [
    { freq: G3, at: 0, length: 1.1 },
    { freq: D4, at: 0, length: 1.1 },
    { freq: G4, at: 0.12, length: 1 },
  ],
}

/** The loudest a note gets, before the manager's own gain. */
const NOTE_PEAK_GAIN = 0.22
/** Rise time, short enough to sound struck, long enough not to click. */
const NOTE_ATTACK_S = 0.02
/** Exponential ramps cannot reach zero; this is silent. */
const NOTE_SILENT_GAIN = 0.0001
const NOTE_WAVE: OscillatorType = 'triangle'

/** Schedule one moment's notes into `destination`, starting now. */
export function playMomentTone(context: AudioContext, destination: AudioNode, kind: MomentKind): void {
  const now = context.currentTime
  for (const note of MOMENT_TONES[kind]) {
    const start = now + note.at
    const end = start + note.length
    const osc = context.createOscillator()
    osc.type = NOTE_WAVE
    osc.frequency.value = note.freq
    const envelope = context.createGain()
    envelope.gain.setValueAtTime(0, start)
    envelope.gain.linearRampToValueAtTime(NOTE_PEAK_GAIN, start + NOTE_ATTACK_S)
    envelope.gain.exponentialRampToValueAtTime(NOTE_SILENT_GAIN, end)
    osc.connect(envelope).connect(destination)
    osc.onended = () => envelope.disconnect()
    osc.start(start)
    osc.stop(end)
  }
}
