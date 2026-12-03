// src/ui/DialoguePanel.styles.ts
// Split out of DialoguePanel.tsx (chunk W3c) to keep that file's line count
// well clear of the repository cap once the portrait-slot and close-guard
// logic landed. No behavior here — inline style objects only.

import { palette } from './theme'

export const styles = {
  closeBtn: {
    position: 'absolute' as const,
    top: 8,
    right: 12,
    background: 'transparent',
    border: 'none',
    color: '#8b6914',
    fontSize: 22,
    cursor: 'pointer' as const,
    lineHeight: 1,
    padding: '4px 8px',
  },
  portraitRow: {
    display: 'flex',
    alignItems: 'center',
    gap: 12,
  },
  portraitInfo: {
    display: 'flex',
    flexDirection: 'column' as const,
  },
  speaker: {
    color: palette.amberGlass,
    fontWeight: 'bold' as const,
    marginBottom: 4,
    fontSize: 14,
    textTransform: 'uppercase' as const,
    letterSpacing: '0.1em',
  },
  text: {
    color: '#c8a84b',
    lineHeight: 1.6,
    marginBottom: 16,
    fontSize: 15,
    fontStyle: 'italic' as const,
  },
  choices: { display: 'flex', flexDirection: 'column' as const, gap: 8 },
  choiceBtn: {
    background: 'transparent',
    color: palette.amberGlass,
    border: '1px solid #3d2b10',
    borderRadius: 4,
    padding: '10px 16px',
    cursor: 'pointer',
    textAlign: 'left' as const,
    fontSize: 14,
    transition: 'background 0.15s',
  },
}
