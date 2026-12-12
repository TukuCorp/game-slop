# Nano Banana 3 Game Asset & Stack Guide

Distilled from `@dabit3`, `@fofrAI`, and `@kevin_t_ngo` X bookmarks (Dec 2026).

## 1. End-to-End AI Gaming Stack (`@dabit3`)
Source: https://x.com/dabit3/status/2131554438590726648

- **Planning / Code**: GPT-6.3 Astra (or Claude / Gemini coding agent)
- **2D Art, Animation, Lighting Maps & Sound**: `@fal` Nano Banana 3
- **3D Models**: Hunyuan3D and Trellis (via `@fal`)
- **Build, Run & Playtest at Scale**: Devin GPUs (Unity, Unreal, or Godot)
- **Voice, Dialogue & SFX**: `@elevenlabs`

## 2. Transparent Multi-Frame Sprite Sheets with Nano Banana 3 (`@fofrAI`)
Sources:
- Prompt post: https://x.com/fofrAI/status/2130387363301879969
- Live AI Studio applet (`sprite_hop`): https://x.com/fofrAI/status/2130759957435863046 (`https://aistudio.google.com/apps/bundled/sprite_hop?fullscreenApplet=minimal`)

### Key API Parameters
- Model: `gemini-nano-banana-3`
- Native 4-channel RGBA transparency:
  - `response_format.background: 'transparent'`
  - `mime_type: 'image/png'`

### Reusable Builder Prompt
> Build a fast, simple, finessed web app showcasing Nano Banana 3 (gemini-nano-banana-3) native 4-channel RGBA transparency (response_format.background: 'transparent', mime_type: 'image/png') and multi-frame character consistency. Let people upload any photo as the basis of the sprite. Tuck a few fresh, non-cliche examples behind an Examples drawer, not the main nav. Allow users to pick a view (platformer, isometric, top-down) and an action ("jump"), generate a crisp transparent multi-frame sprite sheet in parallel, test it on a clean interactive canvas (no game graphics or scenery), and export the transparent PNG sheet plus JSON atlas.

## 3. Image-First Game Production Workflows (`@kevin_t_ngo`)
- **Single-Image → 3D Playable Scene**: Generate one hero scene image with Nano Banana 3 on `fal`, then convert it into a 3D navigable world where the character (e.g., Monkey King on a cloud) can fly through and collect items directly from the scene.
  - Source: https://x.com/kevin_t_ngo/status/2131199934905094341
- **Image-First Pixel Art Battle Arena**: Start every game asset as a Nano Banana 3 image on `fal` — map, characters, spells, and even sound effects (e.g., spectrogram/visual-to-audio pipelines).
  - Source: https://x.com/kevin_t_ngo/status/2131041299927339474
