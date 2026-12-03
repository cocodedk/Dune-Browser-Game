// src/ui/QuotaLedger.tsx
// The quota ledger — amount due, days left, and whether current assignments
// will actually get there. This is the single most important element on
// screen: it is where the player learns their plan is failing while there is
// still time to change it.

import { useGameStore } from './store'
import { totalDue, daysRemaining, MAX_PATIENCE } from '../game-engine/quota/quota'
import { projectIncome } from '../game-engine/quota/projection'
import { currentDay } from '../game-engine/TimeSystem'
import { AUTO_SHIP_UNLOCKED_FLAG, AUTO_SHIP_ENABLED_FLAG } from '../game-engine/quota/settlement'
import { palette, type, space, panelShell, row } from './theme'
import { EventBus } from '../EventBus'

/** One line under the auto-pay checkbox: what it does when the tithe falls due. */
const AUTO_PAY_NOTE = 'When a tithe falls due, the full amount is paid without asking. ' +
  "If you hold less, all your saltglass is paid, and paying too little costs the Company's patience."

export default function QuotaLedger() {
  const { world } = useGameStore()
  const { quota, player, troopGroups, glassFields, equipment } = world

  const due = totalDue(quota)
  const days = daysRemaining(quota, currentDay())

  const projection = projectIncome({
    groups: troopGroups,
    fields: glassFields,
    equipment,
    daysRemaining: days,
    currentStock: player.glass,
    amountDue: due,
  })

  const short = !projection.onTrack
  const accent = short ? palette.danger : palette.good
  // The deadline tightens visually as it approaches, so urgency is felt
  // before it is read.
  const urgent = short && days <= 2

  // W3h: the caption below used to gate on `dailyRate > 0`, which is 0 at
  // the deadline itself (daysRemaining === 0, so the projection loop never
  // runs) or during a fresh changeover — both cases where a crew genuinely
  // IS assigned. "No crews are harvesting" then read as false while the
  // crew panel showed otherwise (blind-play finding C3). Gate on the actual
  // assignment instead, and always show the rate (even 0.0) once one exists.
  const anyHarvesting = troopGroups.some(g => g.task === 'harvest')

  // Auto-shipment (02 "Tribute"): unavailable until the first settlement of
  // any band has ever completed. This checkbox is the whole minimal-UI
  // surface for it — full configuration (a custom amount) is WP03.
  const autoShipUnlocked = world.flags[AUTO_SHIP_UNLOCKED_FLAG] === 1
  const autoShipEnabled = world.flags[AUTO_SHIP_ENABLED_FLAG] === 1
  function toggleAutoShip() {
    EventBus.emit('player:set_auto_ship', { enabled: !autoShipEnabled })
  }

  return (
    <div style={panelShell} data-coach="quota-ledger">
      <div style={{ ...type.heading, marginBottom: space.sm }}>Tithe Ledger</div>
      <div style={row}>
        <span style={type.label}>Company's patience</span>
        <span style={{ ...type.value, color: quota.patience < MAX_PATIENCE ? palette.danger : palette.text }}>
          {quota.patience} of {MAX_PATIENCE}
        </span>
      </div>

      <div style={styles.headline}>
        <span style={{ ...type.figure, fontSize: 22, color: accent }}>
          {due.toFixed(0)}
        </span>
        <span style={{ ...type.label, marginLeft: 5 }}>saltglass due</span>
        <span style={{ flex: 1 }} />
        <span style={{ ...type.figure, color: urgent ? palette.danger : palette.text }}>
          {days}
        </span>
        <span style={{ ...type.label, marginLeft: 4 }}>
          {days === 1 ? 'day left' : 'days left'}
        </span>
      </div>

      {quota.arrears > 0 && (
        <div style={row}>
          <span style={type.label}>still owed from last tithe</span>
          <span style={{ ...type.value, color: palette.danger }}>
            {quota.arrears.toFixed(0)}
          </span>
        </div>
      )}
      <div style={row}>
        <span style={type.label}>your saltglass</span>
        <span style={type.value}>{player.glass.toFixed(1)}</span>
      </div>
      <div style={row}>
        <span style={type.label}>expected by the due day</span>
        <span style={type.value}>{projection.projectedTotal.toFixed(0)}</span>
      </div>

      <div style={{ ...styles.verdict, borderColor: accent, color: accent }}>
        {short
          ? `short by ${Math.abs(projection.surplus).toFixed(0)}`
          : `${projection.surplus.toFixed(0)} to spare`}
      </div>

      <div style={{ ...type.note, textAlign: 'center', marginTop: space.xs }}>
        {anyHarvesting
          ? `${projection.dailyRate.toFixed(1)} saltglass a day from your crews' orders`
          : 'No rake crew is cutting glass yet'}
      </div>

      {autoShipUnlocked && (
        <>
          <label style={{ ...row, marginTop: space.xs, cursor: 'pointer' }}>
            <span style={type.label}>pay each tithe automatically</span>
            <input type="checkbox" checked={autoShipEnabled} onChange={toggleAutoShip} />
          </label>
          <div style={type.note}>{AUTO_PAY_NOTE}</div>
        </>
      )}
    </div>
  )
}

const styles = {
  headline: {
    display: 'flex',
    alignItems: 'baseline',
    marginBottom: space.sm,
  },
  verdict: {
    marginTop: space.sm,
    padding: '5px 8px',
    border: '1px solid',
    borderRadius: 2,
    fontSize: 11,
    fontWeight: 700 as const,
    letterSpacing: '0.1em',
    textTransform: 'uppercase' as const,
    textAlign: 'center' as const,
  },
}
