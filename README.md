# dsh-chat-bubbles

Chat avatars and speech-bubble tails for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) — your messages get a bubble with a little tail and your picture on the right, like QQ or WeChat.

[中文说明](docs/README.zh.md)

- **Inside the column** — the conversation column reserves a gutter on each side (44px, 24px on narrow screens) and grows by the same amount, so both avatars sit inside the column edge while the text keeps its width;
- **Both sides** — your messages get a tail plus a right-side avatar; each AI reply gets one avatar at the **left of its first text line**, so it marks where the answer starts instead of drifting into a later paragraph;
- **First-line alignment** — every avatar is vertically centered on its bubble/row's *first text line* (`padding-top + 0.5lh`), so one-line, multi-line and image messages all line up;
- **Tail is computed, not measured** — the tail and the avatar share that center line, so they never drift apart;
- **Companion-aware** — when [`dsh-chat-avatar`](https://github.com/Rabbit-bot-No-002/dsh-chat-avatar) is installed, its pictures, sizes and circle/square shapes are reused for both sides, and its old in-row avatars are hidden;
- **Tail only when alone** — without an avatar plugin it still draws a clean tail, no empty frames;
- **AI replies stay bubble-less** — they keep their normal layout; only the avatar is added at the start of each reply;
- **Instant picture refresh** — the picture is fetched with `no-store` and shown through a `blob:` URL, so a new avatar appears as soon as you come back to the window;
- **Clean unload** — every node, attribute and object URL it adds is removed when the plugin is disabled.

## Install

```sh
# Gitee
dsh plugin --profile <profile> add https://gitee.com/Miaomiaoyyy/dsh-chat-bubbles.git

# npm (once published)
dsh plugin --profile <profile> add dsh-chat-bubbles

# a local checkout
dsh plugin --profile <profile> add link:/path/to/dsh-chat-bubbles
```

Replace `<profile>` with the profile you launch (`desktop` for the Desktop app, `web` for `dsh web`), then restart the app: client plugins are composed at boot.

Optional companion: install `dsh-chat-avatar` first if you want the avatar picture, size and shape controls. Without it this plugin decorates the bubble with a tail only.

## How it works

DSH has no slot for per-message chrome, and the chat subtree uses hashed CSS-module class names. The plugin therefore:

1. picks the **last** `[data-message-bubble]` inside each `[data-chat-flow-kind="user" | "steering"]` row (an attachment bubble can precede the text bubble);
2. puts its own `<img class="dsh-cb-avatar">` **inside that bubble**, absolutely positioned to its right, so the avatar and the tail share one coordinate system;
3. for AI turns, picks the **first** `assistant-step` row with text in each `data-chat-turn` and puts one avatar at its left, centered on that row's first line;
4. draws the tail with `clip-path` on `::after`, its center calculated from the same first-line center, its color inherited from the bubble (`background: inherit`) so it follows the theme;
5. hides the avatar plugin's `.dsh-av-useravatar` / `.dsh-av-aiavatar` with CSS — its configuration and storage are never touched.

## Tuning

All knobs live at the top of `client.js`:

| Variable | Default | Meaning |
|---|---|---|
| `--dsh-bubble-pad-top` | `10px` | The bubble's own `padding-top`; change it only if DSH changes the bubble's padding |
| `--dsh-avatar-size` | `32px` | Fallback size; the avatar plugin's setting overrides it at runtime |
| `--dsh-tail-w` | `10px` | How far the tail sticks out |
| `--dsh-tail-h` | `14px` | Tail height |
| `--dsh-tail-overlap` | `4px` | How deep the tail's base sinks into the bubble; raise it if a seam appears |
| `--dsh-tail-bias` | `0px` | Visual compensation; `0` is strict geometric centering |

## Requirements

- DeepSeek Harness with the Web client (`dsh` 0.2.x);
- A browser engine with `lh` units and `clip-path` (any current Chromium/Electron).

## Known limitations

- The decoration depends on `data-message-bubble` and `data-chat-flow-kind`, which are **not published contracts**; a DSH update that renames them makes the tail and avatar disappear silently until the selector is updated.
- The first-line center is calculated from the bubble's documented padding and line height. If DSH changes those, adjust `--dsh-bubble-pad-top`.
- A very large avatar (`> 80px`) in a short bubble is clamped so the tail stays inside the bubble, which can look slightly off-center.
- No per-message identity: there is exactly one user picture at a time.

## License

MIT — see [LICENSE](LICENSE).
