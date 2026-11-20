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

/* ── 隐藏头像插件放在行里的旧头像 ─────────────────────── */
[data-chat-flow-kind="user"] > .dsh-av-useravatar,
[data-chat-flow-kind="steering"] > .dsh-av-useravatar {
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

const ROW_SELECTOR = '[data-chat-flow-kind="user"], [data-chat-flow-kind="steering"]'
const BUBBLE_SELECTOR = '[data-message-bubble]'
const AVATAR_CLASS = 'dsh-cb-avatar'
const TAIL_MARK = 'data-dsh-tail'
const SIZE_PROP = '--dsh-avatar-size'

const SETTINGS_URL = '/dsh-chat-avatar/settings'
const AVATAR_URL = '/dsh-chat-avatar/avatar?kind=user'

/** 当前头像状态（从头像插件的设置里镜像过来）。 */
const state = { ready: false, visible: false, size: 32, shape: 'circle', url: null }
let objectUrl = null

/** 取头像插件的设置与图片；换头像后重新调用即可立即生效。 */
async function refresh() {
  try {
    const settingsRes = await fetch(SETTINGS_URL, { cache: 'no-store' })
    const payload = await settingsRes.json()
    const user = payload && payload.settings && payload.settings.user ? payload.settings.user : {}
    const available = payload && payload.available ? payload.available.user === true : false

    const size = Math.min(128, Math.max(16, Math.round(Number(user.avatarSize) || 32)))
    const shape = user.shape === 'square' ? 'square' : 'circle'
    const wanted = user.showAvatar !== false && available

    if (wanted) {
      const imageRes = await fetch(AVATAR_URL, { cache: 'no-store' })
      if (imageRes.ok) {
        const blob = await imageRes.blob()
        if (objectUrl !== null) URL.revokeObjectURL(objectUrl)
        objectUrl = URL.createObjectURL(blob)
        state.url = objectUrl
        state.visible = true
      } else {
        state.visible = false
      }
    } else {
      state.visible = false
    }

    state.size = size
    state.shape = shape
    state.ready = true
  } catch {
    state.visible = false
    state.ready = true
  }
  alignRows()
}

/** 给一个气泡装上（或更新）我们的头像节点。 */
function ensureAvatar(bubble) {
  const existing = bubble.querySelector(':scope > .' + AVATAR_CLASS)
  if (!state.visible || state.url === null) {
    if (existing !== null) existing.remove()
    return
  }
  let img = existing
  if (img === null) {
    img = document.createElement('img')
    img.className = AVATAR_CLASS
    img.alt = '我的头像'
    img.draggable = false
    bubble.appendChild(img)
  }
  if (img.getAttribute('src') !== state.url) img.setAttribute('src', state.url)
  img.setAttribute('data-shape', state.shape)
  bubble.style.setProperty(SIZE_PROP, state.size + 'px')
}

/** 每条用户消息：角挂到正文气泡（最后一个），并把头像放进去。 */
function alignRows() {
  if (!state.ready) return
  for (const row of document.querySelectorAll(ROW_SELECTOR)) {
    const bubbles = row.querySelectorAll(BUBBLE_SELECTOR)
    if (bubbles.length === 0) continue
    const bubble = bubbles[bubbles.length - 1]

    for (const other of bubbles) {
      if (other !== bubble && other.hasAttribute(TAIL_MARK)) other.removeAttribute(TAIL_MARK)
    }
    if (!bubble.hasAttribute(TAIL_MARK)) bubble.setAttribute(TAIL_MARK, '')
    ensureAvatar(bubble)
  }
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
            if (objectUrl !== null) {
              URL.revokeObjectURL(objectUrl)
              objectUrl = null
            }
            state.ready = false
            state.visible = false
            state.url = null
          }
        })
      },
    }
  },
})
