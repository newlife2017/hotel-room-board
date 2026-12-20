import test from 'node:test'
import assert from 'node:assert/strict'
import { checkStay, dayAt } from '../components/shoubian-room-board/lib/stay.js'
import { makeStores, assignLocal } from '../pages/index/sample.js'

const start = '2026-12-31'
const [a, b] = makeStores()[0].rooms

test('301 住一晚可排，第二晚有预订', () => {
  assert.deepEqual(checkStay(a, start, 0, 1).conflicts, [])
  assert.deepEqual(checkStay(a, start, 0, 2).conflicts, [{ date: '2027-01-01', state: 'booked' }])
})

test('302 住两晚可排，第三晚的预订和离店日不冲突', () => {
  assert.deepEqual(checkStay(b, start, 0, 2), {
    roomId: '302', checkIn: '2026-12-31', checkOut: '2027-01-02', nights: 2, conflicts: []
  })
  assert.equal(checkStay(b, start, 0, 3).conflicts.length, 1)
})

test('按店回写，二次提交时重新检查房态', () => {
  const [lake, center] = makeStores()
  const stay = checkStay(b, start, 0, 2)
  const before = center.rooms[1].states.slice()
  assert.equal(assignLocal(lake, start, checkStay(a, start, 0, 2)), false)
  assert.equal(assignLocal(lake, start, stay), true)
  assert.equal(assignLocal(lake, start, stay), false)
  assert.deepEqual(lake.rooms[1].states.slice(0, 4), ['booked', 'booked', 'booked', 'free'])
  assert.deepEqual(center.rooms[1].states, before)
})

test('维修、保留、在住都要拦下，未知和跨周房态不能当空房', () => {
  const rooms = makeStores()[0].rooms
  assert.deepEqual([rooms[3], rooms[4], rooms[2]].map(r => checkStay(r, start, 0, 2).conflicts[0].state),
    ['repair', 'held', 'occupied'])
  assert.equal(checkStay(b, start, 6, 2).conflicts[0].state, 'unknown')
  assert.equal(checkStay({ ...a, states: [] }, start, 0, 1).conflicts[0].state, 'unknown')
  assert.equal(dayAt('2028-02-28', 1), '2028-02-29')
  assert.throws(() => checkStay(a, start, 0, 0), RangeError)
})
