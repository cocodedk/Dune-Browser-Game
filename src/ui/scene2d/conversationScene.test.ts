import { describe, it, expect } from 'vitest'
import { createInitialState } from '../../game-engine/GameState'
import { showsConversationScene } from './conversationScene'

describe('showsConversationScene', () => {
  it('shows in conversation mode where the player stands', () => {
    const world = createInitialState()
    expect(showsConversationScene(world, 'conversation')).toBe(true)
    expect(showsConversationScene(world, 'location')).toBe(false)
  })

  it('keeps the map up while travelling or nowhere known', () => {
    const travelling = createInitialState()
    travelling.player.state = 'traveling'
    expect(showsConversationScene(travelling, 'conversation')).toBe(false)
    const lost = createInitialState()
    lost.player.location = 'nowhere'
    expect(showsConversationScene(lost, 'conversation')).toBe(false)
  })
})
