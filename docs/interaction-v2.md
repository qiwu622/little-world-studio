# 第二轮交互改造

[返回项目](../README.md) · [维护与验收](maintenance.md)

## 观察和目标

在 1440 × 900 浏览器里，旧版第二步的回信有 8 个输入区域，小剧场有 12 个，小剧场内容 1536px、可视区 754px。短标题、长正文和选项都使用同一套外框与字数提示，用户很难看出选项怎样对应结果。收信时标题位置从 438px 移到 398px，随着正文增长选项也移动。每 60ms 增加两个字符会频繁重新排版。历史事件面板遮住试玩区。

## 先约定行为

1. 底部常驻可滚动的事件流，直接显示时间、事件和参数，保留 100 条。新消息不改变手机大小，浏览历史时不抢位置，清空不干扰正在玩的内容。
2. 固定封面、说明、反馈和操作位置。回信按语义片段陆续淡入，打断时停止旧任务。剧情只切换本幕内容，快速双击不能意外跨两幕。减少动态效果时立即显示文本。
3. 回信按心情切换信纸，可增删选项，给同一心情安排交替回复。电台用节拍格调整局部，支持变速和倒序复奏。小剧场按场景编辑并可指定每条路线的结局。手机玩法真实使用新规则。
4. 新配置兼容旧存档。旧作品仍按原顺序、速度、剧情路线运行。旧数据只在显式发布时写回。高级配置、表单、存储共用校验。隐藏页有错误时自动展示对应编辑区并定位，不能用上次可玩结果覆盖错误原文。
5. 对照检查默认与自定义玩法、重载、非法配置、快速切换、减弱动效、日志清空、短屏和窄屏布局，再从干净源码包构建。

## GitHub 参考与取舍

| 可核对的实现 | 在本项目的具体应用 |
| --- | --- |
| [Storybook ActionLogger](https://github.com/storybookjs/storybook/blob/next/code/core/src/actions/components/ActionLogger/index.tsx) | 只在用户停留底部时自动跟随。保留时间与参数，上翻时提供回到最新 |
| [Streamdown 文本动画](https://github.com/vercel/streamdown/blob/main/packages/streamdown/lib/animate.ts) | 参考分段与错时显示。短中文按标点及长度分块，保留已有片段，避免逐字重绘 |
| [Tone.js Step Sequencer](https://github.com/Tonejs/Tone.js/blob/dev/examples/stepSequencer.html) | 把节拍和速度作为两个不同维度编辑。继续使用本地 Web Audio |
| [Typebot Builder](https://github.com/baptisteArno/typebot.io#readme) | 参考可视化条件分支。两幕只有四条路线，用表格直接指定结果 |
| [React Flow 更新节点](https://github.com/xyflow/xyflow/blob/main/examples/react/src/examples/UpdateNode/index.tsx) | 切换编辑对象时只显示该对象的字段，修改后立即反映到结构化数据 |

仅参考交互做法，没有引入这些项目的依赖。选项与结局按数组下标匹配。旧剧情缺失 `routes` 时使用 `[[0,2],[1,2]]`，第一维是第一幕选择，第二维是第二幕选择，值为从零开始的结局编号。旧电台按正序、126 BPM 示范。回信缺少 `alternate` 时只播放主回信。
