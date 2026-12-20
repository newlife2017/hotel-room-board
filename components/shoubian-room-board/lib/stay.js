// 输入是门店营业日，不是时间戳。只在 UTC 日历上做加减，避免因时区或夏令时改变日期。
export function dayAt(start, offset) {
  const date = new Date(start + 'T00:00:00Z')
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== start || !Number.isInteger(offset)) {
    throw new RangeError('请传入有效的 YYYY-MM-DD 日期和整数偏移量')
  }
  date.setUTCDate(date.getUTCDate() + offset)
  return date.toISOString().slice(0, 10)
}

export const labels = {
  free: '空', booked: '预订', occupied: '在住', repair: '维修', held: '保留', unknown: '待核'
}

export function stateAt(room, index) {
  const value = room.states?.[index]
  return index < 7 && typeof value === 'string' &&
    Object.prototype.hasOwnProperty.call(labels, value) ? value : 'unknown'
}

export function checkStay(room, start, offset, nights) {
  if (!Number.isInteger(offset) || offset < 0 || offset > 6 ||
      !Number.isInteger(nights) || nights < 1 || nights > 7) {
    throw new RangeError('入住日偏移为 0 至 6，连住晚数为 1 至 7')
  }
  const conflicts = []
  // 只检查住宿夜，离店日可接下一单。
  for (let i = offset; i < offset + nights; i++) {
    const state = stateAt(room, i)
    if (state !== 'free') conflicts.push({ date: dayAt(start, i), state })
  }
  return {
    roomId: room.id, checkIn: dayAt(start, offset),
    checkOut: dayAt(start, offset + nights), nights, conflicts
  }
}
