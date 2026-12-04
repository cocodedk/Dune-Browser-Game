import { describe, it, expect } from 'vitest'
import { isConfirmOpen, registerConfirm } from './confirmOpen'

describe('confirmOpen', () => {
  it('stays open until every confirm step has closed', () => {
    expect(isConfirmOpen()).toBe(false)
    const closeFirst = registerConfirm()
    const closeSecond = registerConfirm()
    expect(isConfirmOpen()).toBe(true)
    closeFirst()
    expect(isConfirmOpen()).toBe(true)
    closeSecond()
    expect(isConfirmOpen()).toBe(false)
  })
})
