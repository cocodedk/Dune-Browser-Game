// src/audio/AudioManager.ts
// Raw WebAudio: the ambient loop and the moment tones (momentTones.ts). The
// EventBus contract (audio:changed, audio:mute) is what StatusBar reads.
//
// Browsers refuse to start an AudioContext without a user gesture, so this
// stays silent and resumes on the player's first interaction.

import { EventBus } from '../EventBus'
import { createAmbientBed } from './ambient'
import type { AmbientBed } from './ambient'
import { playMomentTone, type MomentKind } from './momentTones'

const ASSET_BASE = 'assets/audio'

/** The ambient loop both hosts play. */
export const AMBIENT_DESERT = 'ambient_desert'

export class AudioManager {
  private context: AudioContext | null = null
  private gain: GainNode | null = null
  private source: AudioBufferSourceNode | null = null
  private buffers = new Map<string, AudioBuffer>()
  private currentKey: string | null = null
  private pendingKey: string | null = null
  private _isMuted = false
  private _volume = 0.5
  private unlockBound: (() => void) | null = null
  private bed: AmbientBed | null = null

  constructor() {
    EventBus.on('audio:mute', this.toggleMute)
    this.installUnlockHandler()
  }

  /** Start (or queue) an ambient loop by asset key. */
  playAmbient = (key: string): void => {
    this.pendingKey = key
    void this.tryPlay(key)
  }

  stopAmbient = (): void => {
    if (this.source) {
      try { this.source.stop() } catch { /* already stopped */ }
      this.source.disconnect()
      this.source = null
    }
    this.currentKey = null
    this.emitState()
  }

  setVolume = (volume: number): void => {
    this._volume = Math.max(0, Math.min(1, volume))
    this.applyGain()
    this.emitState()
  }

  toggleMute = (): void => {
    this._isMuted = !this._isMuted
    this.applyGain()
    this.emitState()
  }

  /** A moment's tone; silent while muted, before the first gesture, or without WebAudio. */
  playMoment = (kind: MomentKind): void => {
    const context = this.ensureContext()
    if (!context || !this.gain || this._isMuted || context.state !== 'running') return
    playMomentTone(context, this.gain, kind)
  }

  get isMuted(): boolean {
    return this._isMuted
  }

  dispose = (): void => {
    EventBus.off('audio:mute', this.toggleMute)
    this.removeUnlockHandler()
    this.bed?.stop()
    this.bed = null
    this.stopAmbient()
    void this.context?.close().catch(() => undefined)
    this.context = null
    this.gain = null
    this.buffers.clear()
  }

  // -------------------------------------------------------------------------

  private ensureContext(): AudioContext | null {
    if (this.context) return this.context
    if (typeof window === 'undefined') return null
    const Ctor = window.AudioContext ?? (window as unknown as {
      webkitAudioContext?: typeof AudioContext
    }).webkitAudioContext
    if (!Ctor) return null

    this.context = new Ctor()
    this.gain = this.context.createGain()
    this.gain.connect(this.context.destination)
    this.applyGain()
    return this.context
  }

  private applyGain(): void {
    if (!this.gain || !this.context) return
    const target = this._isMuted ? 0 : this._volume
    this.gain.gain.setTargetAtTime(target, this.context.currentTime, 0.05)
  }

  private async tryPlay(key: string): Promise<void> {
    const context = this.ensureContext()
    if (!context) return

    if (context.state === 'suspended') return // the unlock handler retries

    let buffer = this.buffers.get(key)
    if (!buffer) {
      try {
        // A key the build did not ship is never requested, so a load shows no 404.
        const response = __AUDIO_KEYS__.includes(key) ? await fetch(`${ASSET_BASE}/${key}.ogg`) : null
        if (!response?.ok) {
          // No recorded bed: synthesise one (filtered noise has no loop point).
          this.startSynthesised(context)
          return
        }
        buffer = await context.decodeAudioData(await response.arrayBuffer())
        this.buffers.set(key, buffer)
      } catch {
        this.startSynthesised(context) // missing or undecodable audio never breaks the game
        return
      }
    }

    if (this.currentKey === key && this.source) return
    this.stopAmbient()

    const source = context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.connect(this.gain!)
    source.start()

    this.source = source
    this.currentKey = key
    this.emitState()
  }

  /** Synthesised fallback bed, used when no recorded ambience exists. */
  private startSynthesised(context: AudioContext): void {
    if (this.bed || !this.gain) return
    this.bed = createAmbientBed(context)
    this.bed.start(this.gain)
    this.currentKey = 'synthesised'
    this.emitState()
  }

  /** Track the hour so the wind rises and falls with the sun. */
  setDayFraction = (fraction: number): void => {
    this.bed?.setDayFraction(fraction)
  }

  private installUnlockHandler(): void {
    if (typeof window === 'undefined') return
    this.unlockBound = () => {
      const context = this.ensureContext()
      void context?.resume().then(() => {
        if (this.pendingKey) void this.tryPlay(this.pendingKey)
      }).catch(() => undefined)
      this.removeUnlockHandler()
    }
    window.addEventListener('pointerdown', this.unlockBound, { once: true })
    window.addEventListener('keydown', this.unlockBound, { once: true })
  }

  private removeUnlockHandler(): void {
    if (!this.unlockBound) return
    window.removeEventListener('pointerdown', this.unlockBound)
    window.removeEventListener('keydown', this.unlockBound)
    this.unlockBound = null
  }

  /** Diagnostic snapshot — used by the E2E/debug path, not by the game. */
  debugState = (): Record<string, unknown> => ({
    contextState: this.context?.state ?? 'none',
    hasGain: !!this.gain,
    hasBed: !!this.bed,
    currentKey: this.currentKey,
    muted: this._isMuted,
    volume: this._volume,
  })

  private emitState(): void {
    EventBus.emit('audio:changed', {
      isPlaying: this.currentKey !== null,
      isMuted: this._isMuted,
      volume: this._volume,
    })
  }
}
