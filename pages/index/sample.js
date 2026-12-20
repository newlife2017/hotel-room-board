import { checkStay, dayAt } from '../../components/shoubian-room-board/lib/stay.js'

export function localDate(now = new Date()) {
  const pad = n => String(n).padStart(2, '0')
  return [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join('-')
}

// 每个数组从今天开始，每格对应一晚。两家店的房号相同，房态分开。
export function makeStores() {
  return [
    {
      id: 'lake', name: '湖畔店',
      rooms: [
        { id: '301', type: '大床房', states: ['free', 'booked', 'free', 'free', 'free', 'free', 'free'] },
        { id: '302', type: '大床房', states: ['free', 'free', 'booked', 'free', 'free', 'free', 'free'] },
        { id: '303', type: '双床房', states: ['occupied', 'occupied', 'free', 'free', 'held', 'free', 'free'] },
        { id: '305', type: '双床房', states: ['repair', 'free', 'free', 'booked', 'booked', 'free', 'free'] },
        { id: '306', type: '家庭房', states: ['free', 'held', 'free', 'free', 'free', 'occupied', 'occupied'] }
      ]
    },
    {
      id: 'center', name: '中心店',
      rooms: [
        { id: '301', type: '大床房', states: ['free', 'free', 'free', 'booked', 'free', 'free', 'free'] },
        { id: '302', type: '大床房', states: ['repair', 'repair', 'free', 'free', 'free', 'free', 'free'] },
        { id: '303', type: '双床房', states: ['free', 'free', 'occupied', 'occupied', 'free', 'free', 'free'] },
        { id: '305', type: '双床房', states: ['held', 'free', 'free', 'free', 'free', 'booked', 'free'] },
        { id: '306', type: '家庭房', states: ['occupied', 'free', 'free', 'held', 'free', 'free', 'free'] }
      ]
    }
  ]
}

// 演示只修改当前店的本地副本。正式业务要由后端检查房态并保存。
export function assignLocal(store, start, stay) {
  const room = store.rooms.find(r => r.id === stay.roomId)
  const offset = Array.from({ length: 7 }, (_, i) => dayAt(start, i)).indexOf(stay.checkIn)
  if (!room || offset < 0) return false
  const latest = checkStay(room, start, offset, stay.nights)
  if (latest.conflicts.length || latest.checkOut !== stay.checkOut) return false
  room.states.fill('booked', offset, offset + stay.nights)
  return true
}
