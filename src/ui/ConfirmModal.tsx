// src/ui/ConfirmModal.tsx
// A generic centre-screen confirmation step (03-opening-experience.md Beat
// 4: "a concise confirmation... it is not an unlabelled ownership button" —
// the same one-extra-click, centre-screen shape this chunk also gives the
// crew-assign flow). Content is passed in, not authored here.
//
// Its callers in the command column (PledgePanel, CrewCard) sit inside a
// containing block for `position: fixed`; CenterFrame portals to document.body, which is what keeps this box in the
// middle of the screen rather than of its caller.

import { useEffect, useLayoutEffect } from 'react'
import { type, space, button } from './theme'
import CenterFrame, { CENTER_LAYER } from './CenterFrame'
import { registerConfirm } from './confirmOpen'

interface Props {
  title: string
  /** Short paragraphs, rendered in order. */
  lines: string[]
  confirmLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmModal({ title, lines, confirmLabel = 'Confirm', onConfirm, onCancel }: Props) {
  // Counted before paint, so a centred card never shows a frame under it.
  useLayoutEffect(registerConfirm, [])

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Enter') onConfirm()
      else if (e.key === 'Escape') onCancel()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onConfirm, onCancel])

  return (
    <CenterFrame zIndex={CENTER_LAYER.confirm} backdrop="screen">
      <div style={type.heading}>{title}</div>
      {lines.map((line, i) => (
        <p key={i} style={styles.line}>{line}</p>
      ))}
      <div style={styles.actions}>
        <button style={button.base} onClick={onCancel}>Cancel</button>
        <button style={{ ...button.base, ...button.active }} onClick={onConfirm}>
          {confirmLabel}
        </button>
      </div>
    </CenterFrame>
  )
}

const styles = {
  line: {
    ...type.value,
    margin: `${space.xs}px 0`,
    lineHeight: 1.4,
  },
  actions: {
    display: 'flex',
    gap: space.sm,
    marginTop: space.sm,
    justifyContent: 'flex-end' as const,
  },
}
