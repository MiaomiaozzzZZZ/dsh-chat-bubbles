/**
 * dsh-chat-bubbles — 用户气泡的"小角" + 气泡内的头像。
 *
 * 核心思路：头像不再由外部插件摆在"行"里，而是我们自己放进**气泡内部**，
 * 和尖角共用同一个坐标系 —— 对齐是算出来的，不是量出来的。
 *
 *   - 头像：<img class="dsh-cb-avatar">，绝对定位在气泡右侧、纵向对准**第一行文字的中线**
 *           （中线 = 气泡 padding-top + 0.5lh，lh 跟随字号设置自动变）；
 *           图片用 fetch(no-store) 取回再转 blob URL，换头像即时生效；
 *   - 尖角：气泡右侧同色三角，纵向取同一条第一行中线，纯 CSS 计算；
 *   - 头像插件原来那个 .dsh-av-useravatar 用 CSS 隐藏，不改它的配置；
 *   - AI 回复不加气泡、不加角。
 *
 * 只读对方公开接口：GET /dsh-chat-avatar/settings 与 /dsh-chat-avatar/avatar。
 */

const CSS = String.raw`
/* ── 调参区 ───────────────────────────────────────────── */
[data-chat-flow-kind] {
  --dsh-bubble-pad-top: 10px; /* 气泡自身 padding-top（DSH 改了这里要同步） */
  --dsh-avatar-size: 32px;  /* 兜底尺寸，JS 会用真实设置覆盖 */
  --dsh-tail-w: 10px;       /* 三角宽度（伸出去的长度） */
  --dsh-tail-h: 14px;       /* 三角高度（上下跨度） */
  --dsh-tail-overlap: 4px;  /* 底座压进气泡的深度，盖住接缝 */
  --dsh-tail-bias: 0px;     /* 视觉补偿：0 = 严格几何居中（当前值） */
  /* 气泡第一行文字的中线：内边距 + 半个行高（lh 跟随字号设置自动变） */
  --dsh-line-center: calc(var(--dsh-bubble-pad-top) + 0.5lh);
}

/* ── 给会话列留出内边距，让两侧头像落在列边界内 ────────── */
/* 选中「直接包含聊天流槽」的那个列元素；找不到时这段不生效，
   头像保持在列外（不会报错，也不会破坏布局）。 */
:has(> [data-slot="conversation.chat.flow"]) {
  --dsh-gutter: 44px;  /* 头像 32 + 间距 12 */
  max-width: calc(var(--dsh-chat-content-width, 748px) + var(--dsh-gutter) * 2);
  padding-inline: var(--dsh-gutter);
  box-sizing: border-box;
}
@media (max-width: 900px) {
  :has(> [data-slot="conversation.chat.flow"]) {
    --dsh-gutter: 24px;
  }
}

/* ── 隐藏头像插件放在行里的旧头像（两侧都接管） ─────────── */
[data-chat-flow-kind="user"] > .dsh-av-useravatar,
[data-chat-flow-kind="steering"] > .dsh-av-useravatar,
[data-chat-flow-kind="assistant-step"] > .dsh-av-aiavatar {
  display: none !important;
}

/* ── 气泡定位上下文 ───────────────────────────────────── */
[data-chat-flow-kind="user"] [data-message-bubble],
[data-chat-flow-kind="steering"] [data-message-bubble] {
  position: relative;
}

/* ── 气泡内的头像 ─────────────────────────────────────── */
[data-chat-flow-kind="user"] .dsh-cb-avatar,
[data-chat-flow-kind="steering"] .dsh-cb-avatar {
  position: absolute;
  left: calc(100% + 8px);
  /* 头像中心落在第一行文字的中线上 */
  top: calc(var(--dsh-line-center) - var(--dsh-avatar-size) / 2);
  width: var(--dsh-avatar-size);
  height: var(--dsh-avatar-size);
  border-radius: 50%;
  object-fit: cover;
  display: block;
  pointer-events: none;
  z-index: 1;
}
[data-chat-flow-kind="user"] .dsh-cb-avatar[data-shape="square"],
[data-chat-flow-kind="steering"] .dsh-cb-avatar[data-shape="square"] {
  border-radius: 25%;
}

/* ── AI 头像：每轮第一条正文行的左侧，纵向对准该行中线 ──── */
[data-chat-flow-kind="assistant-step"] {
  position: relative;
}
[data-chat-flow-kind="assistant-step"] .dsh-cb-ai {
  position: absolute;
  left: calc(0px - var(--dsh-avatar-size) - 8px);
  /* 助手行没有内边距，第一行中线就是半个行高 */
  top: calc(0.5lh - var(--dsh-avatar-size) / 2);
  width: var(--dsh-avatar-size);
  height: var(--dsh-avatar-size);
  border-radius: 50%;
  object-fit: cover;
  display: block;
  pointer-events: none;
  z-index: 1;
}
[data-chat-flow-kind="assistant-step"] .dsh-cb-ai[data-shape="square"] {
  border-radius: 25%;
}

/* ── 同色小角：和头像共用坐标系，永远对准圆心 ─────────── */
[data-dsh-tail]::after {
  content: "";
  position: absolute;
  /* 尖角中心 = 第一行文字中线；再减半个三角高与视觉补偿，最后夹在气泡内 */
  top: max(6px, min(
    calc(var(--dsh-line-center) - var(--dsh-tail-h) / 2 - var(--dsh-tail-bias)),
    calc(100% - var(--dsh-tail-h) - 4px)
  ));
  right: calc(var(--dsh-tail-overlap) - var(--dsh-tail-w));
  width: var(--dsh-tail-w);
  height: var(--dsh-tail-h);
  /* 真三角：不旋转、不带圆角，避免顶点外凸和接缝缺口 */
  clip-path: polygon(0 0, 100% 50%, 0 100%);
  /* 与气泡底色完全一致（主题换色自动跟随） */
  background: inherit;
  pointer-events: none;
}
`

const USER_ROW_SELECTOR = '[data-chat-flow-kind="user"], [data-chat-flow-kind="steering"]'
const AI_ROW_SELECTOR = '[data-chat-flow-kind="assistant-step"]'
const BUBBLE_SELECTOR = '[data-message-bubble]'
const AVATAR_CLASS = 'dsh-cb-avatar'
const USER_AVATAR_CLASS = 'dsh-cb-user'
const AI_AVATAR_CLASS = 'dsh-cb-ai'
const TAIL_MARK = 'data-dsh-tail'
const SIZE_PROP = '--dsh-avatar-size'

const SETTINGS_URL = '/dsh-chat-avatar/settings'
const avatarUrl = kind => '/dsh-chat-avatar/avatar?kind=' + kind

/** 一侧头像的运行时状态（从头像插件的设置里镜像过来）。 */
const emptySide = () => ({ visible: false, size: 32, shape: 'circle', url: null })
const state = { ready: false, user: emptySide(), ai: emptySide() }
const blobUrls = { user: null, ai: null }

/** 拉一次头像插件的设置与两侧图片；换头像后重新调用即可立即生效。 */
async function refresh() {
  try {
    const settingsRes = await fetch(SETTINGS_URL, { cache: 'no-store' })
    const payload = await settingsRes.json()
    const settings = (payload && payload.settings) || {}
    const available = (payload && payload.available) || {}

    for (const kind of ['user', 'ai']) {
      const side = state[kind]
      const raw = settings[kind] || {}
      side.size = Math.min(128, Math.max(16, Math.round(Number(raw.avatarSize) || 32)))
      side.shape = raw.shape === 'square' ? 'square' : 'circle'

      const wanted = raw.showAvatar !== false && available[kind] === true
      if (!wanted) {
        side.visible = false
        continue
      }
      const imageRes = await fetch(avatarUrl(kind), { cache: 'no-store' })
      if (!imageRes.ok) {
        side.visible = false
        continue
      }
      const blob = await imageRes.blob()
      if (blobUrls[kind] !== null) URL.revokeObjectURL(blobUrls[kind])
      blobUrls[kind] = URL.createObjectURL(blob)
      side.url = blobUrls[kind]
      side.visible = true
    }
    state.ready = true
  } catch {
    state.ready = true
  }
  alignRows()
}

/** 把一侧头像装到容器里（或按当前状态移除）。 */
function ensureAvatar(host, side, className, alt) {
  const existing = host.querySelector(':scope > .' + className)
  if (!side.visible || side.url === null) {
    if (existing !== null) existing.remove()
    return
  }
  let img = existing
  if (img === null) {
    img = document.createElement('img')
    img.className = AVATAR_CLASS + ' ' + className
    img.alt = alt
    img.draggable = false
    host.appendChild(img)
  }
  if (img.getAttribute('src') !== side.url) img.setAttribute('src', side.url)
  img.setAttribute('data-shape', side.shape)
  host.style.setProperty(SIZE_PROP, side.size + 'px')
}

/** 用户消息：角与头像都挂到正文气泡（行内最后一个）。 */
function alignUserRows() {
  for (const row of document.querySelectorAll(USER_ROW_SELECTOR)) {
    const bubbles = row.querySelectorAll(BUBBLE_SELECTOR)
    if (bubbles.length === 0) continue
    const bubble = bubbles[bubbles.length - 1]

    for (const other of bubbles) {
      if (other !== bubble && other.hasAttribute(TAIL_MARK)) other.removeAttribute(TAIL_MARK)
    }
    if (!bubble.hasAttribute(TAIL_MARK)) bubble.setAttribute(TAIL_MARK, '')
    ensureAvatar(bubble, state.user, USER_AVATAR_CLASS, '我的头像')
  }
}

/** AI 回复：每轮只在「第一条有正文的行」左侧放一个头像。 */
function alignAiTurns() {
  const byTurn = new Map()
  for (const row of document.querySelectorAll(AI_ROW_SELECTOR)) {
    if (row.hasAttribute('data-turn-process-hidden')) continue
    if (row.getAttribute('data-chat-group-part') === 'reasoning') continue
    const turn = row.getAttribute('data-chat-turn')
    if (turn === null) continue
    if (!byTurn.has(turn)) byTurn.set(turn, [])
    byTurn.get(turn).push(row)
  }

  const wanted = new Set()
  for (const rows of byTurn.values()) {
    const first = rows.find(row => (row.innerText || '').trim() !== '')
    if (first !== undefined) wanted.add(first)
  }

  for (const img of document.querySelectorAll('.' + AI_AVATAR_CLASS)) {
    const row = img.parentElement
    if (row === null || !wanted.has(row)) {
      img.remove()
      if (row !== null) row.style.removeProperty(SIZE_PROP)
    }
  }
  for (const row of wanted) ensureAvatar(row, state.ai, AI_AVATAR_CLASS, 'AI 头像')
}

/** 两侧一起对齐。 */
function alignRows() {
  if (!state.ready) return
  alignUserRows()
  alignAiTurns()
}

window.__ModuleLoader__.load({
  id: 'dsh-chat-bubbles',
  factory() {
    return {
      apply(ctx) {
        // 样式：随插件生命周期注入 / 移除
        ctx.effect(() => {
          if (document.getElementById('dsh-chat-bubbles-style') !== null) return () => {}
          const style = document.createElement('style')
          style.id = 'dsh-chat-bubbles-style'
          style.dataset.plugin = 'dsh-chat-bubbles'
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        })

        // 头像状态 + 布局重算
        ctx.effect(() => {
          let timer = null
          let frame = 0
          const run = () => {
            timer = null
            cancelAnimationFrame(frame)
            frame = requestAnimationFrame(() => { alignRows() })
          }
          const schedule = () => {
            if (timer !== null) return
            timer = window.setTimeout(run, 90)
          }
          // 换头像后切回窗口即刷新（对方设置有变化也能跟上）
          const onFocus = () => { void refresh() }

          const observer = new MutationObserver(schedule)
          observer.observe(document.body, { childList: true, subtree: true })
          window.addEventListener('resize', schedule)
          window.addEventListener('focus', onFocus)

          void refresh()

          return () => {
            observer.disconnect()
            window.removeEventListener('resize', schedule)
            window.removeEventListener('focus', onFocus)
            if (timer !== null) window.clearTimeout(timer)
            cancelAnimationFrame(frame)
            for (const img of document.querySelectorAll('.' + AVATAR_CLASS)) {
              img.remove()
            }
            for (const bubble of document.querySelectorAll('[' + TAIL_MARK + ']')) {
              bubble.removeAttribute(TAIL_MARK)
              bubble.style.removeProperty(SIZE_PROP)
            }
            for (const kind of ['user', 'ai']) {
              if (blobUrls[kind] !== null) {
                URL.revokeObjectURL(blobUrls[kind])
                blobUrls[kind] = null
              }
              Object.assign(state[kind], emptySide())
            }
            state.ready = false
          }
        })
      },
    }
  },
})
