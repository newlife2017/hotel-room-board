<template>
  <view class="board">
    <view class="sheet">
      <view class="tools">
        <text class="tip">点格子选入住日</text>
        <view class="step">
          <button class="step-btn" :disabled="nights === 1" aria-label="少住一晚" @tap="resize(-1)">−</button>
          <text class="count">{{ nights }} 晚</text>
          <button class="step-btn" :disabled="nights === 7" aria-label="多住一晚" @tap="resize(1)">+</button>
        </view>
      </view>
      <view class="line dates">
        <text class="side">房号</text>
        <view v-for="(day, i) in days" :key="day.date" class="day" :class="{ active: day.active }" @tap="choose(row, i)">
          <text class="week">{{ day.week }}</text>
          <text class="number">{{ day.num }}</text>
        </view>
      </view>
      <view v-for="(room, i) in grid" :key="room.id" class="line room">
        <view class="side" :class="{ chosen: row === i }" @tap="choose(i, offset)">
          <text class="id">{{ room.id }}</text>
          <text class="type">{{ room.type }}</text>
        </view>
        <view v-for="(cell, j) in room.cells" :key="cell.date" :class="cell.cls" role="button"
          :aria-label="cell.desc" @tap="choose(i, j)">
          <text>{{ cell.label }}</text>
        </view>
      </view>
      <view v-if="!stay" class="empty">暂时没有房间</view>
      <view class="legend">
        <view class="item"><view class="dot free" />空房</view>
        <view class="item"><view class="dot booked" />预订</view>
        <view class="item"><view class="dot occupied" />在住</view>
        <view class="item"><view class="dot repair" />维修</view>
        <view class="item"><view class="dot held" />保留</view>
      </view>
    </view>
    <view v-if="stay" class="result">
      <view class="title">
        <text class="room-title">{{ stay.roomId }} <text class="dim">{{ roomType }}</text></text>
        <text class="badge" :class="{ warn: blocked }">{{ saved ? '已模拟排房' : blocked ? '暂不可排' : '可以排房' }}</text>
      </view>
      <view class="summary">{{ checkInText }} 入住 <text class="arrow">→</text> {{ checkOutText }} 离店 · 共 {{ nights }} 晚</view>
      <view class="reason" :class="{ problem: blocked }">{{ message }}</view>
      <button v-if="saved" class="action secondary" @tap="undo">撤回排房</button>
      <button v-else-if="blocked && alternative" class="action" @tap="choose(alternative.index, offset)">改选 {{ alternative.id }}</button>
      <button v-else-if="blocked" class="action inactive" disabled>暂不可排</button>
      <button v-else class="action" @tap="assign">{{ actionText }}</button>
    </view>
  </view>
</template>
<script setup>
import { computed, ref, watch } from 'vue'
import { checkStay, dayAt, labels, stateAt } from './lib/stay.js'

const props = defineProps({
  rooms: { type: Array, required: true },
  start: { type: String, required: true },
  assigned: { type: Object, default: null },
  actionText: { type: String, default: '模拟排房' }
})
const emit = defineEmits(['change', 'assign', 'undo'])
const row = ref(0)
const offset = ref(0)
const nights = ref(2)
const room = computed(() => props.rooms[row.value])
const roomType = computed(() => room.value?.type)
const stay = computed(() => room.value && checkStay(room.value, props.start, offset.value, nights.value))
const saved = computed(() => {
  const last = props.assigned
  return !!(last && stay.value && last.roomId === stay.value.roomId &&
    last.checkIn === stay.value.checkIn && last.checkOut === stay.value.checkOut)
})
const blocked = computed(() => !saved.value && !!stay.value?.conflicts.length)
const format = date => Number(date.slice(5, 7)) + '月' + Number(date.slice(8)) + '日'
const checkInText = computed(() => stay.value && format(stay.value.checkIn))
const checkOutText = computed(() => stay.value && format(stay.value.checkOut))
const alternative = computed(() => {
  if (!blocked.value) return null
  const i = props.rooms.findIndex(r => r.type === roomType.value &&
    !checkStay(r, props.start, offset.value, nights.value).conflicts.length)
  return i < 0 ? null : { index: i, id: props.rooms[i].id }
})
const message = computed(() => {
  if (saved.value) return '已标记所选住宿夜，离店日的安排保持不变。'
  const first = stay.value?.conflicts[0]
  if (!first) return '所选住宿夜均空闲，离店当天不占房。'
  if (offset.value + nights.value > 7) return '已超出这 7 天，请缩短晚数或选更早的入住日。'
  const reason = { booked: '已有预订', occupied: '有住客', repair: '维修中', held: '已保留', unknown: '房态待核对' }
  return format(first.date) + reason[first.state] + '，' +
    (alternative.value ? '同房型 ' + alternative.value.id + ' 可排。' : '请改选日期或房号。')
})

const days = computed(() => Array.from({ length: 7 }, (_, i) => {
  const date = dayAt(props.start, i)
  const weekday = new Date(date + 'T00:00:00Z').getUTCDay()
  return { date, week: '周' + '日一二三四五六'[weekday], num: date.slice(-2),
    active: i >= offset.value && i < offset.value + nights.value }
}))
const grid = computed(() => props.rooms.map((item, i) => ({
  id: item.id, type: item.type,
  cells: days.value.map((day, j) => {
    const state = stateAt(item, j)
    const selected = row.value === i && day.active
    const tone = state === 'free' || saved.value ? 'pick' : 'conflict'
    return {
      date: day.date, label: labels[state],
      cls: 'cell ' + state + (selected ? ' ' + tone : ''),
      desc: item.id + ' ' + day.date + ' ' + labels[state]
    }
  })
})))

function notify() {
  if (stay.value) emit('change', stay.value)
}

function choose(i, j) {
  row.value = i
  offset.value = j
  notify()
}

function resize(step) {
  nights.value = Math.max(1, Math.min(7, nights.value + step))
  notify()
}

function assign() {
  if (!stay.value || blocked.value || saved.value) return
  emit('assign', stay.value)
}

function undo() {
  if (saved.value) emit('undo', props.assigned)
}

watch(() => props.start, () => {
  row.value = offset.value = 0
  nights.value = 2
})
watch(() => props.rooms.length, length => {
  if (row.value >= length) row.value = 0
})
</script>
<style scoped>
.board { color: #163941; font-size: 14px; font-variant-numeric: tabular-nums; }
.sheet, .result { background: white; border-radius: 17px; box-shadow: 0 4px 14px rgba(12, 47, 60, .045); }
.sheet { padding: 12px 10px 0; }
.tools, .title, .step, .line, .legend, .item { display: flex; align-items: center; }
.tools, .title { justify-content: space-between; }
.tools { padding: 0 4px 10px; }
.tip { font-size: 14px; font-weight: 600; }
.step { padding: 2px; border-radius: 10px; background: #eef4f3; }
.step-btn { line-height: 29px; width: 30px; height: 29px; margin: 0; padding: 0; background: white; color: #0d715e; font-size: 19px; border-radius: 8px; box-shadow: 0 1px 3px rgba(30, 64, 71, .10); }
.step-btn[disabled] { color: #a1abae; }
.step-btn::after, .action::after { border: 0; }
.count { width: 51px; text-align: center; font-size: 13px; font-weight: 600; }
.line { padding: 2px 0; }
.side { flex: none; width: 49px; display: flex; flex-direction: column; padding-left: 3px; }
.day, .cell { flex: 1; min-width: 0; margin: 0 2px; border-radius: 7px; text-align: center; }
.dates { color: #72858a; font-size: 12px; padding-bottom: 6px; }
.day { padding: 5px 0; display: flex; flex-direction: column; }
.week { font-size: 10px; }
.number { font-size: 15px; font-weight: 600; color: #304c53; margin-top: 1px; }
.active { background: #e3f6ee; color: #117562; }
.active .number, .chosen .id { color: #06715c; }
.id { font-weight: 650; font-size: 15px; }
.type { color: #70868b; font-size: 10px; margin-top: 1px; }
.cell { height: 42px; line-height: 42px; font-size: 12px; white-space: nowrap; }
.free { background: #f1f5f6; color: #748a90; }
.booked { background: #dbeafe; color: #2757a0; }
.occupied { background: #dfdffb; color: #544ba6; }
.repair { background: repeating-linear-gradient(135deg, #fbe3c0 0, #fbe3c0 3px, #ffedce 3px, #ffedce 6px); color: #8d5017; }
.held { background: #f4e3ef; color: #944776; }
.unknown { background: #f9eee8; color: #943935; }
.pick { background: #107764; color: white; font-weight: 600; }
.conflict { background: #cd4041; color: white; font-weight: 600; }
.legend { justify-content: space-around; padding: 13px 0 15px; font-size: 11px; color: #556e77; }
.dot { width: 10px; height: 10px; margin-right: 4px; border-radius: 3px; }
.dot.free { background: #e1eaed; }
.dot.booked { background: #93bef6; }
.dot.occupied { background: #aaa4ee; }
.dot.held { background: #e8afcf; }
.result { padding: 15px 16px; margin-top: 12px; }
.room-title { font-size: 23px; font-weight: 650; }
.dim { font-size: 14px; font-weight: normal; color: #51656f; }
.badge { background: #def7e9; color: #096a53; padding: 4px 10px; border-radius: 7px; font-size: 12px; font-weight: 600; }
.warn { color: #b62e32; background: #fce8e7; }
.summary { margin-top: 6px; font-size: 14px; }
.arrow { color: #778a92; padding: 0 3px; }
.reason { margin: 10px 0 12px; font-size: 13px; line-height: 1.5; color: #11735c; }
.problem { color: #b62e32; }
.action { font-size: 15px; font-weight: 600; background: #0a715f; color: white; border-radius: 10px; line-height: 44px; }
.secondary { background: #e7f5ef; color: #086454; }
.inactive[disabled] { background: #eef2f3; color: #70858b; }
.empty { text-align: center; padding: 25px 0; color: #647c85; }
@media (max-width: 365px) {
  .sheet { padding-left: 6px; padding-right: 6px; }
  .side { width: 42px; }
  .day, .cell { margin: 0 1px; font-size: 11px; }
  .result { padding: 13px 11px; }
  .summary, .reason { font-size: 12px; }
}
</style>
