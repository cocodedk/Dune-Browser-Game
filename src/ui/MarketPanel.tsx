// src/ui/MarketPanel.tsx
// The smuggler's stock. Only shown when the player is standing in his den —
// the market being somewhere you travel to is what makes the trip a cost.
//
// Saltglass S133a: the den's Trade spot opens it dead centre in CenterFrame,
// like every other box the player reads; × and Escape close it. App.tsx
// mounts it only at the den, so leaving closes it too.

import { useEffect, useState } from 'react'
import { EventBus } from '../EventBus'
import { useGameStore } from './store'
import { availableStock, MARKET_STOCK } from '../game-engine/market/market'
import { palette, type as typo, space, button } from './theme'
import CenterFrame, { CENTER_LAYER } from './CenterFrame'
import { styles as dialogueStyles } from './DialoguePanel.styles'
import { buyLabel, marketTitle, shortOfTitheLine } from './marketCopy'
import { daysRemaining, totalDue } from '../game-engine/tithe/tithe'
import { currentDay } from '../game-engine/TimeSystem'

const DEN_KIND = 'smuggler_den'
const STANDING_FLAG = 'smuggler.standing'

export default function MarketPanel() {
  const { world, selectedGroupId, selectGroup } = useGameStore()
  const { player, equipment, troopGroups } = world
  const [open, setOpen] = useState(false)
  const here = world.villages.find(v => v.id === player.location)
  const atDen = here?.kind === DEN_KIND && player.state === 'idle'

  useEffect(() => {
    const show = () => setOpen(true)
    EventBus.on('scene:open_market', show)
    return () => EventBus.off('scene:open_market', show)
  }, [])

  const shown = open && atDen && here !== undefined
  // Escape belongs to the market only while it is the box in front: not
  // while it is hidden (the player set off) nor under a conversation or the
  // tithe decision, which handle Escape themselves.
  const ownsEscape = shown && world.dialogue === null && world.pendingSettlement === null

  // Setting off from the den closes the market, so it never reopens by itself.
  useEffect(() => { if (!atDen) setOpen(false) }, [atDen])

  useEffect(() => {
    if (!ownsEscape) return
    // Captured and stopped, so the same press does not also leave the place
    // (map2d/input2d.ts backs out of a location on Escape): one press, one step.
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      e.stopPropagation()
      setOpen(false)
    }
    window.addEventListener('keydown', onKey, true)
    return () => window.removeEventListener('keydown', onKey, true)
  }, [ownsEscape])

  const unissued = equipment.filter(e => e.groupId === null)
  const standing = typeof world.flags[STANDING_FLAG] === 'number' ? (world.flags[STANDING_FLAG] as number) : 0
  // The single stock-query authority (02 "Market"): this panel renders only
  // what it returns, never the raw MARKET_STOCK table.
  const stock = availableStock({ glass: player.glass, standing, act: world.act })
  // S144: the same due and day count the Tithe Ledger shows.
  const titheDue = totalDue(world.tithe)
  const titheDays = daysRemaining(world.tithe, currentDay())

  // A lone crew is not an ambiguous choice, so it auto-targets. With more
  // than one, "issue to the first crew" is exactly what 02 "Equipment"
  // forbids — the player must pick, and the button stays disabled with no
  // pick made.
  const targetId = troopGroups.length === 1 ? troopGroups[0].id : selectedGroupId

  // Equipment sitting in a crate helps nobody, so it can be issued right here.
  const issuePanel = unissued.length > 0 && troopGroups.length > 0 && (
    <div style={styles.issueBlock}>
      <div style={styles.subTitle}>Unissued</div>
      {troopGroups.length > 1 && (
        <select
          style={styles.select}
          value={selectedGroupId ?? ''}
          onChange={e => selectGroup(e.target.value || null)}
        >
          <option value="">choose a crew…</option>
          {troopGroups.map(g => (
            <option key={g.id} value={g.id}>{world.villages.find(v => v.id === g.homeWreckId)?.name ?? g.homeWreckId} ({g.size} hands)</option>
          ))}
        </select>
      )}
      {unissued.map(item => (
        <div key={item.id} style={styles.issueRow}>
          <span style={styles.itemName}>{MARKET_STOCK.find(s => s.kind === item.kind)?.label ?? item.kind}</span>
          <button
            style={{ ...styles.btn, ...(targetId ? {} : styles.btnDisabled) }}
            disabled={!targetId}
            onClick={() =>
              EventBus.emit('player:issue_equipment', { equipmentId: item.id, groupId: targetId })
            }
          >
            issue to crew
          </button>
        </div>
      ))}
    </div>
  )

  if (!shown || !here) return null

  return (
    <CenterFrame zIndex={CENTER_LAYER.market} backdrop="scene">
      <button onClick={() => setOpen(false)} style={dialogueStyles.closeBtn} aria-label="Close">×</button>
      <div style={styles.title}>{marketTitle(here.name)}</div>
      {stock.map(item => {
        const affordable = player.glass >= item.price
        const shortLine = affordable ? shortOfTitheLine(titheDue - (player.glass - item.price), titheDays) : null
        return (
          <div key={item.kind} style={styles.row}>
            <div style={styles.info}>
              <span style={styles.itemName}>{item.label}</span>
              <span style={styles.desc}>{item.description}</span>
              {shortLine && <span style={styles.short}>{shortLine}</span>}
            </div>
            <button
              style={{ ...styles.buyBtn, ...(affordable ? {} : styles.btnDisabled) }}
              disabled={!affordable}
              onClick={() => EventBus.emit('player:buy_equipment', { kind: item.kind })}
            >
              {buyLabel(item.price)}
            </button>
          </div>
        )
      })}
      {issuePanel}
    </CenterFrame>
  )
}

const styles = {
  title: { ...typo.heading, marginBottom: space.sm },
  subTitle: { ...typo.note, textTransform: 'uppercase' as const, fontStyle: 'normal' as const, marginBottom: 4 },
  row: {
    display: 'flex', justifyContent: 'space-between',
    alignItems: 'center', gap: space.sm, marginBottom: space.sm,
  },
  info: { display: 'flex', flexDirection: 'column' as const },
  itemName: { color: palette.text, fontSize: 12 },
  desc: typo.note,
  short: { ...typo.note, color: palette.danger },
  buyBtn: { ...button.base, color: palette.text, borderColor: palette.amberGlass, padding: '4px 10px' },
  btnDisabled: button.disabled,
  issueBlock: { marginTop: space.sm, paddingTop: space.sm, borderTop: `1px solid ${palette.lineSoft}` },
  issueRow: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  btn: button.base,
  select: {
    ...button.base, width: '100%', marginBottom: space.sm, color: palette.text,
  },
}
