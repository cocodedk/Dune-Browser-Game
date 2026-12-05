// src/ui/DialoguePortrait.tsx
// The speaker's portrait slot: a user-supplied image if one exists at
// public/assets/portraits/<portraitId>.png (see data/userPortrait.ts for the
// exact contract, data/portraits.ts's portraitIdFor for the ids), else the
// speaker's hand-drawn face (data/faces) at exactly FACE_SCALE on a lighter
// tile (FACE_TILE_COLOUR, so its dark outline reads on the panel), else a
// portrait frame drawn through drawSprite with the speaker's initials inside. Split out of DialoguePanel.tsx to keep the onError state
// local and DialoguePanel under the file-length cap.
//
// `key={portraitId}` at the call site (DialoguePanel.tsx) is load-bearing:
// it forces a fresh mount — and so a fresh `broken` state — whenever the
// speaker changes, so one speaker's missing image never poisons the next
// speaker's chance to load theirs.

import { useEffect, useRef, useState } from 'react'
import { userPortraitUrl } from '../data/userPortrait'
import { drawSprite } from './sprites/drawSprite'
import { faceFor, type FaceGrid } from '../data/faces'
import { FACE_GRID_PX, FACE_SCALE, FACE_TILE_COLOUR, FACE_TILE_PAD_PX } from '../data/faces/faceConstants'
import { drawFace } from './faces/drawFace'

interface Props {
  /** Undefined when the speaker has no portrait id: always the frame. */
  portraitId?: string
  color: string
  label: string
}

/** The slot's side, in CSS pixels: a face grid at exactly FACE_SCALE. */
const PORTRAIT_PX = FACE_GRID_PX * FACE_SCALE
const CENTRE_PX = PORTRAIT_PX / 2
/** The frame's half-side: inside the canvas, leaving room for its line. */
const FRAME_RADIUS_PX = 30
const INITIALS_FONT = 'bold 20px system-ui, sans-serif'
const MAX_INITIALS = 2

/** "CASTELLAN BRANNOCK" -> "CB". */
function initials(label: string): string {
  return label.split(/\s+/).filter(Boolean).slice(0, MAX_INITIALS).map(w => w[0]).join('')
}

function FramePlaceholder({ color, label }: Omit<Props, 'portraitId'>) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, PORTRAIT_PX, PORTRAIT_PX)
    drawSprite(ctx, 'portraitFrame', CENTRE_PX, CENTRE_PX, FRAME_RADIUS_PX, color)
    ctx.font = INITIALS_FONT
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = color
    ctx.fillText(initials(label), CENTRE_PX, CENTRE_PX)
  }, [color, label])
  return (
    <canvas ref={ref} width={PORTRAIT_PX} height={PORTRAIT_PX} role="img" aria-label={label} style={{ ...styles.box, ...styles.untiled }} />
  )
}

function FaceCanvas({ grid, label }: { grid: FaceGrid; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const ctx = ref.current?.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, PORTRAIT_PX, PORTRAIT_PX)
    drawFace(ctx, grid, FACE_SCALE)
  }, [grid])
  return (
    <canvas
      ref={ref} width={PORTRAIT_PX} height={PORTRAIT_PX} role="img" aria-label={label}
      style={{ ...styles.box, ...styles.pixelated, ...styles.tile }}
    />
  )
}

export default function DialoguePortrait({ portraitId, color, label }: Props) {
  const [broken, setBroken] = useState(false)
  const url = portraitId ? userPortraitUrl(portraitId, __USER_PORTRAITS__) : null

  if (url && !broken) {
    return (
      <img
        src={url}
        alt={label}
        onError={() => setBroken(true)}
        style={{ ...styles.box, ...styles.image, ...styles.pixelated, ...styles.untiled, borderColor: color }}
      />
    )
  }

  const face = portraitId ? faceFor(portraitId) : undefined
  if (face) return <FaceCanvas grid={face} label={label} />

  return <FramePlaceholder color={color} label={label} />
}

const styles = {
  box: {
    width: PORTRAIT_PX,
    height: PORTRAIT_PX,
    flexShrink: 0,
  },
  image: {
    border: '2px solid',
    borderRadius: 4,
    objectFit: 'cover' as const,
  },
  pixelated: {
    imageRendering: 'pixelated' as const,
  },
  // Padding outside the canvas's own box, so the face stays exactly FACE_SCALE.
  tile: {
    background: FACE_TILE_COLOUR,
    padding: FACE_TILE_PAD_PX,
    boxSizing: 'content-box' as const,
  },
  // A slot without the tile keeps the same footprint, so the panel never shifts between speakers.
  untiled: {
    margin: FACE_TILE_PAD_PX,
  },
}
