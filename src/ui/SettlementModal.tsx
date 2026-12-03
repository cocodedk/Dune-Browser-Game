// src/ui/SettlementModal.tsx
// The pending tribute decision — a functional, centre-screen modal (the
// standing art direction: the player reads only the centre of the screen).
// No polish; WP03 owns presentation. Renders whenever
// `world.pendingSettlement` is non-null and dispatches through
// CommandWiring's settle command exactly like DialoguePanel dispatches
// choices — this component computes no engine rule of its own, only a
// read-only preview via the pure settleQuota (same pattern QuotaLedger's
// projectIncome use — "UI never constructs a second estimate of an engine
// rule", 02 "Ownership contract").

import { useEffect, useState } from 'react'
import { useGameStore } from './store'
import { EventBus } from '../EventBus'
import { settleQuota } from '../game-engine/quota/quota'
import { getDifficultyConfig } from '../game-engine/difficulty'
import { palette, type, space, row, panelShell, button } from './theme'
import { bandMessage, carriedArithmetic, clampAmount, flooredDefault } from './SettlementModal.helpers'

export default function SettlementModal() {
  const { world } = useGameStore()
  const pending = world.pendingSettlement
  const [amount, setAmount] = useState<number | null>(null)

  // Reset the custom amount whenever a NEW decision appears (a different
  // cycleIndex), including after reload — defaultSettleAmount recomputes
  // from the reloaded payload, not a client-side amount carried over.
  useEffect(() => {
    setAmount(null)
  }, [pending?.cycleIndex])

  useEffect(() => {
    if (!pending) return
    const decision = pending
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Enter') settle(amount ?? flooredDefault(decision))
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [pending, amount])

  if (!pending) return null

  const chosen = amount ?? flooredDefault(pending)
  const config = getDifficultyConfig(world.difficulty)
  const minAmount = Math.min(pending.minPartialPayment, pending.legalRange.max)
  // Three calls to the same pure engine function — 03 Beat 7's full-result,
  // minimum-result, and "the patience consequence of the SELECTED amount
  // before confirmation" are three different amounts, not three different
  // rules (W2c's recorded pattern: "the modal calls the engine's own
  // function, never a second estimate").
  const fullPreview = settleQuota(world.quota, pending.legalRange.max, config.quotaMultiplier)
  const minPreview = settleQuota(world.quota, minAmount, config.quotaMultiplier)
  const chosenPreview = settleQuota(world.quota, chosen, config.quotaMultiplier)
  const carriedLine = carriedArithmetic(chosenPreview, pending.arrearsSurchargeRate)

  // W3h / evidence finding F3: `legalRange.max` is capped at `stock`, so
  // when stock falls short of the full due it is "all you hold", not "the
  // full sum" — a button reading "Full (63)" against a stated due of 90
  // contradicts Fenring's own "Not the full sum" line one screen later.
  const isTrueFull = pending.legalRange.max >= pending.amountDue
  const fullResultLabel = isTrueFull ? 'Pay in full' : 'Pay all you hold'
  // When stock can't even reach the true minimum partial, `minAmount`
  // collapses to the same figure as `legalRange.max` — the Full and Minimum
  // previews would otherwise read as two rows with the identical band
  // message. One honest row plus a plain statement of what's out of reach,
  // instead of a duplicated pair (evidence finding F3's "degenerate preset
  // pair").
  const minimumOutOfReach = pending.legalRange.max <= pending.minPartialPayment

  function settle(a: number) {
    EventBus.emit('player:settle_tribute', { amount: a })
  }

  return (
    <div style={styles.overlay}>
      <div style={{ ...panelShell, ...styles.box }}>
        <div style={type.heading}>Company tithe {pending.cycleIndex + 1} is due</div>

        <div style={row}>
          <span style={type.label}>due</span>
          <span style={type.figure}>{pending.amountDue.toFixed(0)}</span>
        </div>
        <div style={row}>
          <span style={type.label}>your saltglass</span>
          <span style={type.figure}>{pending.stock.toFixed(0)}</span>
        </div>
        <div style={row}>
          <span style={type.label}>smallest part payment</span>
          <span style={type.value}>{pending.minPartialPayment.toFixed(0)}</span>
        </div>

        <div style={styles.presets}>
          <button style={button.base} onClick={() => setAmount(pending.legalRange.max)}>
            {fullResultLabel} ({pending.legalRange.max.toFixed(0)})
          </button>
          {!minimumOutOfReach && (
            <button style={button.base} onClick={() => setAmount(minAmount)}>
              Pay the smallest part ({minAmount.toFixed(0)})
            </button>
          )}
        </div>
        {/* Full-payment result and minimum-partial result (03 Beat 7): static
            reference previews, independent of whatever is currently selected
            below. Degenerate case (F3): one honest row instead of a second
            row identical to the first. */}
        {minimumOutOfReach ? (
          <>
            <div style={type.note}>{fullResultLabel}: {bandMessage(fullPreview)}</div>
            <div style={type.note}>
              You hold less than the smallest part payment ({pending.minPartialPayment.toFixed(0)}).
            </div>
          </>
        ) : (
          <>
            <div style={type.note}>{fullResultLabel}: {bandMessage(fullPreview)}</div>
            <div style={type.note}>Smallest part: {bandMessage(minPreview)}</div>
          </>
        )}

        <input
          type="number"
          min={pending.legalRange.min}
          max={pending.legalRange.max}
          // W3i fix: `chosen` (declared above) IS what gets submitted, on
          // Settle and on Enter alike, so this can never show a different
          // number than what an untouched confirm actually pays (the old
          // bug: the display rounded but the submitted amount stayed the
          // raw float). A value the player typed passes through exactly as
          // typed, only clamped to legalRange — never rounded or floored.
          value={chosen}
          onChange={e => setAmount(clampAmount(Number(e.target.value), pending.legalRange))}
          style={styles.input}
        />

        {/* The patience consequence of the CURRENTLY SELECTED amount, before
            confirmation (03 Beat 7) — a distinct "Selected —" prefix keeps
            this line unambiguous against the two static previews above. */}
        <div style={{ ...type.note, marginTop: space.xs }}>
          Your amount — {bandMessage(chosenPreview)}
        </div>
        {carriedLine && <div style={type.note}>{carriedLine}</div>}

        <button
          style={{ ...button.base, ...button.active, marginTop: space.sm }}
          onClick={() => settle(chosen)}
          data-coach="settle-button"
        >
          Settle
        </button>
      </div>
    </div>
  )
}

const styles = {
  overlay: {
    position: 'fixed' as const,
    inset: 0,
    background: 'rgba(6,4,2,0.72)',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 150,
  },
  box: {
    border: `1px solid ${palette.amberGlass}`,
    borderRadius: 6,
    maxWidth: 380,
    width: '90%',
  },
  presets: {
    display: 'flex',
    gap: space.sm,
    marginTop: space.sm,
  },
  input: {
    width: '100%',
    marginTop: space.sm,
    padding: '4px 6px',
    background: palette.panelRaised,
    color: palette.text,
    border: `1px solid ${palette.line}`,
    borderRadius: 2,
  },
}
