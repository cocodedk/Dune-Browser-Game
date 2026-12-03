// src/ui/scene2d/ScenePledgeConfirm.tsx
// The confirm step the scene's Pledge spot opens (Saltglass S133c): the same
// ConfirmModal and wording (confirmCopy.ts) as PledgePanel.tsx's button,
// mounted at the root because the side panel shows only for a selected place.
// The command re-checks the pledge itself, so a stale confirm cannot cheat.

import { useEffect, useState } from 'react'
import { EventBus } from '../../EventBus'
import { useGameStore } from '../store'
import ConfirmModal from '../ConfirmModal'
import { pledgeConfirmCopy } from '../confirmCopy'

export default function ScenePledgeConfirm() {
  const { world } = useGameStore()
  const [open, setOpen] = useState(false)
  const location = world.player.location

  useEffect(() => {
    const show = () => setOpen(true)
    EventBus.on('scene:open_pledge', show)
    return () => EventBus.off('scene:open_pledge', show)
  }, [])

  // Leaving the place closes it, so it never names a place the player has left.
  useEffect(() => { setOpen(false) }, [location])

  const here = world.villages.find(v => v.id === location)
  if (!open || !here) return null

  const confirm = () => {
    setOpen(false)
    EventBus.emit('player:pledge_wreck', { villageId: here.id })
  }
  return <ConfirmModal {...pledgeConfirmCopy(here.name)} onConfirm={confirm} onCancel={() => setOpen(false)} />
}
