# dsh-chat-bubbles（中文说明）

给 [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) 的 Web 界面加「气泡小角 + 右侧头像」：你的每条消息变成一个带小角的气泡，头像贴在右侧，像 QQ / 微信。

[English README](../README.md)

- **都落在列边界内**：会话列两侧各留出内边距（默认 44px，窄屏 24px）并同步加宽，两侧头像都落在列边界里，正文宽度保持不变；
- **两侧都有头像**：你的消息带小角和右侧头像；每条 AI 回复在**第一行正文左侧**放一个头像，标出回答从哪里开始，而不是漂到后面的段落；
- **第一行对齐**：两侧头像都压在自己那一行**第一行文字**的中线上（`padding-top + 0.5lh`），单行、多行、带图片都能对正；
- **小角是算出来的**：小角和头像引用同一条「第一行中线」，永远不会各飘各的；
- **自动配合头像插件**：装了 [`dsh-chat-avatar`](https://github.com/Rabbit-bot-No-002/dsh-chat-avatar) 时，两侧都沿用它上传的图片、尺寸、圆形/方形设置，并隐藏它原来贴在行里的头像；没装就只画小角，不会留空框；
- **AI 回复不加气泡**：保持原排版，只在每轮回答开头加一个头像；
- **换头像即时生效**：图片用 `no-store` 拉取再转 `blob:` URL，切回窗口就更新；
- **卸载干净**：停用时它加的节点、属性和 object URL 全部移除。

## 安装

```sh
# Gitee
dsh plugin --profile <profile> add https://gitee.com/Miaomiaoyyy/dsh-chat-bubbles.git

# npm（发布后）
dsh plugin --profile <profile> add dsh-chat-bubbles

# 本地目录
dsh plugin --profile <profile> add link:/path/to/dsh-chat-bubbles
```

把 `<profile>` 换成你启动时用的 profile（桌面应用是 `desktop`，`dsh web` 是 `web`），装完重启应用：客户端插件在启动时组合。

想要头像的图片/尺寸/形状可调，就先装 `dsh-chat-avatar`；只装本插件时只有小角。

## 怎么工作

DSH 没有"每条消息前面/后面加装饰"的插槽，聊天区的类名又是 CSS Modules 哈希，所以本插件：

1. 在每条 `[data-chat-flow-kind="user" | "steering"]` 行里找**最后一个** `[data-message-bubble]`（带附件时前面还有一个附件气泡）；
2. 把 `<img class="dsh-cb-avatar">` 放进这个气泡内部、绝对定位到右侧，头像和尖角因此共用一个坐标系；
3. 用 `clip-path` 在 `::after` 上裁出一个真三角，纵向取同一条第一行中线，颜色 `background: inherit` 跟随气泡底色与主题；
4. 用 CSS 隐藏头像插件的 `.dsh-av-useravatar`，不改它的配置和存储。

## 调参

都在 `client.js` 顶部：

| 变量 | 默认 | 含义 |
|---|---|---|
| `--dsh-bubble-pad-top` | `10px` | 气泡自身 `padding-top`；DSH 改了气泡内边距才需要动 |
| `--dsh-avatar-size` | `32px` | 兜底尺寸，运行时会被头像插件的设置覆盖 |
| `--dsh-tail-w` | `10px` | 小角伸出去多长 |
| `--dsh-tail-h` | `14px` | 小角高度 |
| `--dsh-tail-overlap` | `4px` | 底座压进气泡多深；接缝有毛边就加大 |
| `--dsh-tail-bias` | `0px` | 视觉补偿；`0` 为严格几何居中 |

## 要求

- 带 Web 客户端的 DeepSeek Harness（`dsh` 0.2.x）；
- 支持 `lh` 单位与 `clip-path` 的浏览器内核（任意当前 Chromium / Electron）。

## 已知限制

- 依赖 `data-message-bubble`、`data-chat-flow-kind` 两个**非公开契约**；DSH 改版重命名后，头像和小角会静默消失，直到选择器更新。
- 第一行中线按气泡既定的 padding 与行高计算；DSH 若改动这些值，请调整 `--dsh-bubble-pad-top`。
- 短气泡 + 超大头像（>80px）时，小角会被夹在气泡内，可能看起来略偏。
- 同一时刻只有一个用户头像，不做「不同会话不同头像」。

## 许可

MIT，见 [LICENSE](../LICENSE)。
