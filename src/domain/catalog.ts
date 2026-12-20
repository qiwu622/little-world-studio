import type { Kind, Work } from './model'
export const templates = {
  letter: {
    title: '心情回信',
    desc: '选个心情，收一封小宁的回信。',
    category: '能力馆',
    icon: 'mail',
    theme: -1,
    wake: '小宁，给我写封信',
    config: {
      kind: 'letter',
      moods: [
        {
          label: '疲惫',
          reply: '门口那盏灯还亮着，给你留的。今天就走到这儿吧，鞋子一脱，剩下的事都留给明天。',
        },
        {
          label: '期待',
          reply: '要是好消息今天就到了，记得告诉我。要是还得等，我陪你在码头多坐一会儿。',
        },
        {
          label: '平静',
          reply: '今天海面很安静。刚才一只白鸟从水上掠过去，我想，你也会喜欢这一刻。',
        },
      ],
      signature: '小宁',
    },
  },
  radio: {
    title: '合拍电台',
    desc: '记住小宁弹的旋律，用四个琴键复奏一遍。',
    category: '游戏屋',
    icon: 'radio',
    theme: -1,
    wake: '来一段旋律',
    config: { kind: 'radio', notes: [2, 4, 1] },
  },
  harbor: {
    title: '雾港夜班',
    desc: '停航十年的渡轮请求靠岸，你会怎么选择？',
    category: '小剧场',
    icon: 'port',
    theme: -1,
    wake: '一起去灯塔',
    config: {
      kind: 'harbor',
      intro: '零点，电台里传来三短一长的汽笛。小宁翻开值班簿，发出信号的渡轮，十年前就停航了。',
      first: ['核对船号', '直接开灯'],
      second: ['引船入港', '让它等待'],
      scenes: [
        '船号和失踪的邮船对上了。船长说，最后一袋信里有一封寄给今晚的守塔人。',
        '灯束扫过雾面，海上没有船。电台里却响起你的声音，催你把灯再调亮一点。',
      ],
      endings: [
        {
          title: '归航',
          body: '邮船靠岸了。潮湿的信封里，十年前的你写着「长大以后，我要去守那座灯塔。」',
        },
        { title: '空港', body: '缆绳穿过你的手心。对岸亮起另一座灯塔，里面的你，正向这边招手。' },
        {
          title: '天亮',
          body: '天亮时雾散了，旧航道上露出一排礁石。小宁在值班簿上写下「今夜，无人遇险。」',
        },
      ],
    },
  },
} satisfies Record<Kind, Work>
export const kinds = Object.keys(templates) as Kind[]
export const defaultFor = (kind: Kind): Work => structuredClone(templates[kind])
