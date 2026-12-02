# NOVA by Bridgeye (`runnova.ai`) — 60s Warm Light-Editorial 2.5D Motion Graphics Storyboard

**Target Format:** `1080x1920` (9:16 Portrait) | **Duration:** `60.0s` (`1800 frames @ 30 fps`)  
**Visual Identity:** **NOVA Architectural Ivory Drafting Studio** — 100% Warm Light-Editorial theme throughout all 60 seconds, built on an animated architectural drafting grid (`#FAF7F0` to `#F3EDE2`) with crisp `#0F172A` slate ink, `#EA580C` / `#F58A2C` warm amber, and `#059669` emerald accents.

---

## 1. Bespoke Visual Identity System (Tailored to NOVA by Bridgeye)

### Color Palette (100% Warm Light-Editorial — Zero Dark Slideshow Backdrops)
| Token | Hex / Value | Role |
| :--- | :--- | :--- |
| **Ivory Paper Primary** | `#FAF7F0` | Warm architectural paper canvas across all 12 stations |
| **Cream Paper Secondary** | `#F3EDE2` | Subtle radial paper vignette & recessed card surfaces |
| **Drafting Grid Hairline** | `rgba(15, 23, 42, 0.055)` (48px) / `rgba(15, 23, 42, 0.105)` (192px) | Architectural blueprint grid with coordinate ticks (`+`) and parallax drift |
| **Slate Ink Primary** | `#0F172A` | Crisp editorial headlines, SVG linework, and UI chrome borders |
| **Slate Ink Secondary** | `#475569` | Technical captions, metadata labels, and drafting annotations |
| **Warm Amber Primary** | `#EA580C` -> `#F58A2C` | Brand energy, `stroke-dashoffset` pulses, orbital core, laser sweep, and CTAs |
| **Emerald Verified** | `#059669` | Custom HTTPS padlock snap, `12/12` test pass, `0 -> 98` visibility peak, `Make Live` |
| **Pure Card Surface** | `#FFFFFF` | High-contrast light-editorial frames holding all 4 unobstructed real screenshots |

### Typography Pairing
- **Editorial Display Serif:** `Instrument Serif` (Regular + *Italic* for human-first prompt & developer headlines)
- **Technical UI Sans:** `Plus Jakarta Sans` (500–800 weight, `-0.02em` tight tracking, `tabular-nums`)
- **CLI & MCP Mono:** `JetBrains Mono` (`nova pull`, `nova push`, `runnova.ai/api/mcp`, JSON-LD)

### Core 2D/2.5D Motion Rigs & Transitions
- **Velocity-Based Motion Blur:** Dynamic `filter: blur(...)` proportional to spatial camera whip-pan velocity and fast fly-in delta.
- **Tactile Pointer Cursor Rig:** Custom vector pointer cursor with click ripple rings (`0 -> 44px` expanding stroke) and button squash-and-stretch (`scaleX(1.06) scaleY(0.93)` -> spring settle).
- **SVG `stroke-dashoffset` Path Drawing:** Architectural blueprint wires, orbital routing beams, sparklines, and verification arcs.
- **Spatial Camera Choreography:** Smooth `easeInOutCubic` + spring-damped pan/drift between 12 stations on the drafting canvas, with zoom strictly capped at `1.00x–1.10x` (`<= 1.15x`) so zero hero content ever clips outside `1080x1920`.

---

## 2. Verified Factual & Technical Inventory (Zero Invented Figures)

| Fact / Metric | Verified Value | Source |
| :--- | :--- | :--- |
| **Product & Maker** | **NOVA** by **Bridgeye** (`runnova.ai`), launched on **Product Hunt Nov 28, 2026** (`105` upvotes in pricing header) | `nova_pricing.png` / Product Hunt |
| **Model Routing** | **160+ AI models** accessible from a single plain-English prompt | `runnova.ai` / Product Hunt |
| **Hero Prompt UI** | `"Hi there, what will you build today?"` · `"Tell Nova what you want to make, like you'd tell a person."` · `Build now` | [`assets/nova_hero.png`](file:///home/alvee/Desktop/2d_motiongraphics/projects/nova_launch/assets/nova_hero.png) |
| **Core Pillars** | `"Architect Fullstack Web Apps by Chatting with AI"` · `Real code you own` · `Tested first` · `Easy to change` | [`assets/nova_features.png`](file:///home/alvee/Desktop/2d_motiongraphics/projects/nova_launch/assets/nova_features.png) |
| **Studio & Split View** | `"From a sentence to something live."` · `01 Describe it` -> `04 Make it live` · `Chat \| Split View \| Live Preview` · `Make Live` | [`assets/nova_cli.png`](file:///home/alvee/Desktop/2d_motiongraphics/projects/nova_launch/assets/nova_cli.png) |
| **Hosting & SEO/GEO** | 1-Click Hosting + Custom HTTPS (`TLS 1.3`); Built-in SEO & GEO metadata + AI visibility score + 1-click fixes | `runnova.ai` / Product Hunt |
| **Collaboration & CLI/MCP** | Instant version history rollbacks + live team cursors; `nova pull` / `nova push`; MCP server `runnova.ai/api/mcp` (Claude Code, Cursor, VS Code, Codex) | `runnova.ai` / Product Hunt |
| **Verified Pricing** | **FREE:** `$0/month` (`40 credits / day`) · **STARTER:** `$14/month` (`100 credits / day`) · **PRO:** `$22/month` (`250 credits / day`) · **MAX:** `$120/month` (`1,500 credits / day`) | [`assets/nova_pricing.png`](file:///home/alvee/Desktop/2d_motiongraphics/projects/nova_launch/assets/nova_pricing.png) |

---

## 3. Multi-Layered SVG Prop & Character Specifications (Zero Emojis)

Characters and props are staged **beside** each other using `translateZ` / 2.5D depth separation (never overlapping or obscuring screenshots):
1. **Builder / Architect Character Rig (2.5D Layered SVG, beside prompt & terminal props):**
   - Multi-layered vector figure: rounded slate torso (`#0F172A`), warm amber collar accent (`#EA580C`), articulated head with subtle breathing bob (`sin(t * 2.4)`), glasses rim, and animated typing/pointing forearm rig positioned beside the prompt card (`translateZ(18px)`).
2. **Orbital Router Core Prop:**
   - Concentric `stroke-dashoffset` dashed brass/amber rings, central `160+` badge, and 8 orbiting model satellites (`Claude`, `GPT-4o`, `Gemini`, `DeepSeek`, `Llama 3`, `Mistral`, `Qwen`, `Grok`) connected by live bezier data pulses.
3. **HTTPS Padlock & Edge Shield Prop:**
   - Multi-part SVG padlock with articulated shackle (`translateY` snap at `t = 22.5s`), `#059669` emerald body highlight, and 3 global edge node pins (`US-East`, `EU-West`, `AP-South`).
4. **Laser SEO/GEO Scanner & `0 -> 98` Radial Gauge Prop:**
   - Articulated amber/emerald laser scan beam sweeping across structured `JSON-LD` & `<meta>` rows + 240px circular SVG gauge (`stroke-dashoffset` arc animating `0 -> 98`).
5. **Multiplayer Team Cursor Trio:**
   - 3 distinct sharp vector pointer arrows (`#EA580C` Maya, `#059669` Liam, `#0F172A` Sora) with name pills gliding along smooth cubic paths beside the version rollback timeline.

---

## 4. 12 Spatial Scenes (60.0s, Safe-Framed Camera XY & Capped Zoom <= 1.10x)

| Scene | Time | Camera XY / Zoom | Motion Rig, Unobstructed Screenshot & Morph Choreography |
| :--- | :--- | :--- | :--- |
| **S1** | `0.0–5.0s` | `(0, 0)` · `1.00x -> 1.04x` | **Preview vs. Real Ship:** Drafting grid draws in via `stroke-dashoffset`. Tactile prompt box types `"Build a full-stack SaaS with auth & billing"`, pointer cursor clicks `Build now` with ripple + squash-and-stretch, morphing into crisp unobstructed [`assets/nova_hero.png`](file:///home/alvee/Desktop/2d_motiongraphics/projects/nova_launch/assets/nova_hero.png) frame beside the Architect SVG character. |
| **S2** | `5.0–10.0s` | `(+40, -18)` · `1.02x -> 1.06x` | **Product Hunt Nov 28 Launch & Ownership:** Whip-pan with velocity motion blur into Product Hunt `Nov 28, 2026` (`105` upvotes) badge + unobstructed [`assets/nova_features.png`](file:///home/alvee/Desktop/2d_motiongraphics/projects/nova_launch/assets/nova_features.png) + 3 staggered pillar cards (`Real code you own`, `Tested first`, `Easy to change`). |
| **S3** | `10.0–15.0s` | `(-36, +24)` · `1.00x -> 1.05x` | **160+ AI Models Orbital Router:** Rotating `160+` central amber core with 8 orbiting model nodes firing `stroke-dashoffset` pulses into 3 live stack modules (`Postgres + Auth`, `Typed API`, `React UI`). |
| **S4** | `15.0–20.0s` | `(+28, +14)` · `1.02x -> 1.07x` | **Live Split View + In-Browser Testing:** Unobstructed [`assets/nova_cli.png`](file:///home/alvee/Desktop/2d_motiongraphics/projects/nova_launch/assets/nova_cli.png) frame + 4-step pipeline (`01 Describe it` -> `04 Make it live`) + live test runner (`12/12 Passed`, `18ms`) + cursor click ripple on `Make Live`. |
| **S5** | `20.0–25.0s` | `(-24, -20)` · `1.01x -> 1.06x` | **One-Click Hosting & Custom HTTPS:** Pointer clicks `Make Live` (squash-and-stretch) -> SVG Emerald padlock shackle snaps shut at `t = 22.5s` on `https://app.yourdomain.com` (`TLS 1.3`, `200 OK`) + 3 edge routing arcs. |
| **S6** | `25.0–30.0s` | `(+32, -10)` · `1.02x -> 1.06x` | **Built-in SEO & GEO Metadata Scanner:** Amber/emerald laser scan sweep glides across `JSON-LD`, `OpenGraph`, and `llms.txt` rows + 3 AI citation cards (`ChatGPT Search`, `Perplexity`, `Google AI Overview`) beside unobstructed [`assets/nova_features.png`](file:///home/alvee/Desktop/2d_motiongraphics/projects/nova_launch/assets/nova_features.png). |
| **S7** | `30.0–35.0s` | `(-18, +18)` · `1.00x -> 1.05x` | **AI Visibility Score (`0 -> 98`) & 1-Click Fixes:** Radial SVG gauge sweeps smoothly `0 -> 98 / 100` as pointer cursor clicks 3 fix cards (`Schema Markup`, `Semantic H1`, `GEO FAQ`) that flip to emerald `Applied`. |
| **S8** | `35.0–40.0s` | `(+22, +22)` · `1.01x -> 1.05x` | **Instant Version Rollbacks & Live Team Cursors:** Interactive timeline scrubber rewinds `v4 -> v2` with amber `stroke-dashoffset` arc + diff preview while 3 multiplayer cursors (`Maya`, `Liam`, `Sora`) glide across the live UI blueprint. |
| **S9** | `40.0–45.0s` | `(-30, -14)` · `1.02x -> 1.07x` | **Terminal Handover (`nova pull` / `nova push`):** Crisp framed terminal card types `nova pull` (syncing code + AI context) and `nova push` (deploying to production) beside unobstructed [`assets/nova_cli.png`](file:///home/alvee/Desktop/2d_motiongraphics/projects/nova_launch/assets/nova_cli.png). |
| **S10** | `45.0–50.0s` | `(+26, -16)` · `1.00x -> 1.05x` | **NOVA MCP Server (`runnova.ai/api/mcp`):** Central MCP hub node (`runnova.ai/api/mcp`) drawing `stroke-dashoffset` data buses to 4 IDE client cards (`Claude Code`, `Cursor`, `VS Code`, `Codex`) with live handshake pulses. |
| **S11** | `50.0–55.0s` | `(-16, +12)` · `1.01x -> 1.06x` | **40 Daily Free Credits & Developer Pricing:** Animated `00 -> 40` daily credits odometer + unobstructed [`assets/nova_pricing.png`](file:///home/alvee/Desktop/2d_motiongraphics/projects/nova_launch/assets/nova_pricing.png) frame + 4 transparent tier pills (`$0`, `$14`, `$22`, `$120`). |
| **S12** | `55.0–60.0s` | `(0, 0)` · `1.04x -> 1.00x` | **Editorial Finale CTA:** Smooth settle back to drafting origin `(0, 0)` with NOVA by Bridgeye wordmark, `"Go beyond the preview."`, pulsing `runnova.ai` pill, and pointer click ripple resolve. |

---

## 5. Audio & Kokoro-82M VO Specification (Locked to Existing `nova_launch_audio.m4a`)

> **Verified:** `gen_audio_nova_launch.py` and `nova_launch_audio.m4a` (`60.00s`, `48 kHz` mastered to `194 kbps` AAC stereo, Kokoro-82M `af_heart @ 0.98x`) are preserved untouched.

| Beat | Window | VO Start | Spoken Kokoro-82M Line (`af_heart @ 0.98x`) | SFX Cue |
| :--- | :--- | :--- | :--- | :--- |
| **01** | `0.0–5.0s` | `0.35s` | Most AI builders stop at a preview. NOVA ships the real thing. | `0.15s` prompt pop; `4.40s` amber whoosh |
| **02** | `5.0–10.0s` | `5.20s` | Launched on Product Hunt, NOVA turns plain English into full-stack apps. | `5.10s` frame settle chime |
| **03** | `10.0–15.0s` | `10.40s` | Route across one hundred sixty AI models from a single prompt. | `10.10s` orbital pulse; `14.40s` glide |
| **04** | `15.0–20.0s` | `15.40s` | Watch code stream in split view, tested live before you ship. | `15.10s` split-pane snap |
| **05** | `20.0–25.0s` | `20.40s` | Hit Make Live for instant hosting and custom HTTPS. | `22.50s` emerald padlock snap |
| **06** | `25.0–30.0s` | `25.40s` | Built-in SEO and GEO scan metadata so search engines cite you. | `25.10s` laser sweep ping |
| **07** | `30.0–35.0s` | `30.40s` | Track your AI visibility score and apply one-click fixes. | `32.20s` gauge tick-up (`0 -> 98`) |
| **08** | `35.0–40.0s` | `35.40s` | Rewind any snapshot in milliseconds, or edit live with your team. | `35.10s` timeline rewind shuffle |
| **09** | `40.0–45.0s` | `40.40s` | Run nova pull in your terminal, edit locally, then nova push live. | `41.20s` terminal keystroke burst |
| **10** | `45.0–50.0s` | `45.35s` | Plug Claude Code, Cursor, and VS Code into NOVA MCP. | `46.50s` MCP bridge connect ping |
| **11** | `50.0–55.0s` | `50.30s` | Start free with forty daily credits and zero surprise overages. | `50.10s` credits counter tick |
| **12** | `55.0–60.0s` | `55.40s` | Go beyond the preview. Build and rank today at runnova.ai. | `58.80s` warm resolve chord |
