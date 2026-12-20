# 酒店手机房态表 · uni-app Vue 3

301 今晚空着，明晚已经订出去了。前台想给客人连排两晚，哪间房合适？

手边酒店的 `shoubian-room-board` 组件按房号逐晚检查，遇到占用就标红。选中的 301 第二晚有预订，同房型 302 连续两晚都有空，点一下就能改选。

<img src="preview.png" width="340" alt="湖畔店房态表，301 第二晚已有预订，建议改选 302">

[在线试排两晚](https://www.shoubianjiudian.com/tool/room-board/)。先看 301 第二晚，再换到 302。网页和组件用同一组模拟房态。

## 跑起来看

用 HBuilderX 导入解压后的项目，选择「运行到浏览器」。数据在本地，不需要登录或接接口。打开后从设备当天开始显示七天。

1. 在湖畔店，默认选中 301，住两晚。点减号，改成一晚就可以排房。
2. 点「重置」，再点「改选 302」。302 第三晚已经订出，但客人当天离店，前两晚都能排。
3. 点「模拟排房」，前两格变成预订。点「撤回排房」即可还原。切换到中心店，点 302 第一格，能看到当天正在维修。
4. 切店会保留各店已排的房间，刷新页面或点「重置」恢复初始数据。

## 放进自己的页面

把 `components/shoubian-room-board` 整个目录复制到项目的 `components` 下。CLI 工程放到 `src/components`，保留其中的 `lib/stay.js`。开启默认 easycom 后可以这样接入。

```vue
<template>
  <shoubian-room-board :rooms="rooms" :start="start" @assign="onAssign" />
</template>

<script setup>
const now = new Date()
const pad = n => String(n).padStart(2, '0')
const start = [now.getFullYear(), pad(now.getMonth() + 1), pad(now.getDate())].join('-')
const rooms = [
  { id: '301', type: '大床房', states: ['free', 'booked', 'free', 'free', 'free', 'free', 'free'] },
  { id: '302', type: '大床房', states: ['free', 'free', 'booked', 'free', 'free', 'free', 'free'] }
]
function onAssign(stay) {
  console.log(stay.roomId, stay.checkIn, stay.checkOut) // 这里只接收选择
}
</script>
```

## 房态和事件

| 参数 | 说明 |
| --- | --- |
| `start` | 必填。第一天的日期，格式为 YYYY-MM-DD。接入时用门店营业日。 |
| `rooms` | 必填。当前店的房间数组，`id` 是店内唯一的房号字符串，`type` 是房型名。切店时同时更新组件的 `:key`。 |
| `states` | 每间房从 `start` 起连续七晚的状态。空房 `free`、预订 `booked`、在住 `occupied`、维修 `repair`、保留 `held`。缺失或未知的状态按待核处理。 |
| `action-text` | 可排时的按钮文字，默认「模拟排房」。 |
| `@change` | 点选房号、日期或修改连住晚数时返回选择和冲突。 |
| `@assign` | 所选房号的每一晚都空闲，点排房按钮时触发。由父页面决定如何保存。 |
| `assigned` 和 `@undo` | 可选。把本店最近一次成功排房的结果传给 `assigned`，再选相同房号和日期可点「撤回排房」，父页面收到 `undo` 后处理。 |

`change` 和 `assign` 都返回 `{ roomId, checkIn, checkOut, nights, conflicts }`。每条冲突有 `date` 和 `state`。连住 1 至 7 晚，只要有一晚超出表内日期，就会返回 `unknown` 并拦下。离店日不计入住宿夜。

[示例页面](pages/index/index.vue)负责切店、回写和撤回。[排房判断](components/shoubian-room-board/lib/stay.js)可以单独调用 `checkStay(room, start, offset, nights)`，入住日相对第一天的偏移量 `offset` 从 0 开始。

空房号和线上可售量要分开看，具体可以对照[手边酒店的房态日历说明](https://www.shoubianjiudian.com/doc/dan/room-status.html)。正式排房前请在服务端重新核实门店、房号和占用，保存成功后再刷新房态。示例不锁房，也不发送订单。

## 测试与许可

用 Node.js 22.23.2 在根目录执行 `node --test tests/stay.test.mjs`。本版在 H5 用浏览器跑过排房和撤回，微信小程序已编译，未做真机测试。组件与示例按 [MIT](LICENSE) 许可使用，请保留版权与许可声明。
