<template>
  <view class="page">
    <view class="mast">
      <view class="bar">
        <view class="tabs">
          <button v-for="(branch, i) in stores" :key="branch.id" class="tab"
            :class="{ current: i === index }" @tap="index = i">{{ branch.name }}</button>
        </view>
        <button class="reset" @tap="reset"><text class="rotate">↺</text> 重置</button>
      </view>
      <view class="heading">
        <text class="date">{{ range }}</text>
        <text class="hint">模拟数据</text>
      </view>
    </view>
    <view class="wrap">
      <shoubian-room-board :key="boardKey" :rooms="store.rooms" :start="today"
        :assigned="store.last" @assign="onAssign" @undo="onUndo" />
      <view class="foot">
        <text>只看当前门店的房号占用，线上库存另查。</text>
        <text>切店保留本次操作，重置会恢复两家店。</text>
      </view>
    </view>
  </view>
</template>
<script setup>
import { computed, ref } from 'vue'
import { assignLocal, makeStores, localDate } from './sample.js'
import { dayAt } from '../../components/shoubian-room-board/lib/stay.js'

const today = ref(localDate())
const stores = ref(makeStores())
const index = ref(0)
const store = computed(() => stores.value[index.value])
const revision = ref(0)
const boardKey = computed(() => store.value.id + revision.value)
const range = computed(() => {
  const from = today.value
  const until = dayAt(from, 6)
  const fmt = d => Number(d.slice(5, 7)) + '月' + Number(d.slice(-2)) + '日'
  return fmt(from) + ' — ' + fmt(until)
})

function onAssign(stay) {
  const current = store.value
  const room = current.rooms.find(r => r.id === stay.roomId)
  if (!room) return
  const previous = room.states.slice()
  if (assignLocal(current, today.value, stay)) {
    current.last = { ...stay, previous }
  }
}

function onUndo() {
  const current = store.value
  const last = current.last
  if (!last) return
  const room = current.rooms.find(r => r.id === last.roomId)
  room.states = last.previous
  current.last = null
}

function reset() {
  today.value = localDate()
  index.value = 0
  stores.value = makeStores()
  revision.value++
}
</script>
<style scoped>
.page { max-width: 620px; margin: 0 auto; }
.mast { color: white; background: linear-gradient(125deg, #103d42 30%, #175859); padding: 13px 18px 36px; }
.bar, .heading, .tabs { display: flex; align-items: center; justify-content: space-between; }
.tabs { padding: 3px; border-radius: 11px; background: #092e34; }
.tab, .reset { margin: 0; padding: 0 16px; height: 33px; line-height: 33px; background: transparent; border-radius: 8px; color: #c2dad8; font-size: 14px; }
.tab::after, .reset::after { border: 0; }
.current { color: #103d42; font-weight: 600; background: #c3f6dc; }
.reset { color: #e0f4ea; padding: 0; font-size: 13px; }
.rotate { font-size: 19px; vertical-align: -1px; }
.heading { margin-top: 16px; }
.date { font-size: 21px; font-weight: 600; }
.hint { font-size: 11px; color: #c4ece0; letter-spacing: 1px; }
.wrap { padding: 0 12px 18px; margin-top: -20px; }
.foot { padding-top: 15px; color: #657c83; text-align: center; font-size: 12px; line-height: 1.75; }
.foot text { display: block; }
</style>
