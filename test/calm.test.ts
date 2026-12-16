// The calm style has no fight: the clock, the stamina and the field are the
// game. The farm rules are what plays it, so the checks say when they are off.

import { describe, expect, it } from 'vitest'

import { COMBAT_SYSTEMS, checkProject, type Project } from '../src/shared/doc'
import { playableFight } from '../src/shared/game'
import { createProjectOfSize } from '../src/shared/starter-world'

function calm(farmOn: boolean): Project {
  const project = createProjectOfSize({ name: 'Field', cols: 20, rows: 15, menu: false })
  project.combat.kind = 'time-energy'
  project.farm.enabled = farmOn
  project.rules.health = 'none'
  return project
}

describe('days, stamina and no enemies', () => {
  it('is played by the farm, not by a battle screen', () => {
    expect(COMBAT_SYSTEMS['time-energy'].playable).toBe(true)
    expect(COMBAT_SYSTEMS['time-energy'].family).toBe('calm')
    expect(playableFight('time-energy')).toBe(false)
  })

  it('says so when the farm rules are off, and stops saying it once they are on', () => {
    const off = checkProject(calm(false)).find((one) => one.key === 'calm-no-farm')
    expect(off?.level).toBe('error')
    expect(checkProject(calm(true)).some((one) => one.key === 'calm-no-farm')).toBe(false)
  })

  it('asks for no hearts, because there is nobody to lose them to', () => {
    const keys = checkProject(calm(true)).map((one) => one.key)
    expect(keys).not.toContain('combat-without-hearts')
  })
})
