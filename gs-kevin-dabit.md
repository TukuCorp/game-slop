# gs-kevin-dabit — Game-Making Setup & Workflows (Oct–Dec 2026)

Lane: Kevin Ngo (`@kevin_t_ngo`) and Nader Dabit (`@dabit3`). Window: **Oct 12 – Dec 12, 2026**.
Evidence labels: `VERIFIED` = primary source fetched with URL + date · `CLAIMED` = creator's own post/README/video assertion · `PARTIAL` = incomplete/garbled inference from a primary source · `NOT FOUND` = searched, absent · `UNVERIFIED` = secondary mention only.

Method note: X posts were read via the public FxTwitter API mirror of the primary tweets (text + `created_at`). Kevin Ngo's three video breakdowns were downloaded (640p MP4), extracted to 16 kHz WAV with ffmpeg, and auto-transcribed in 30 s chunks (Google speech endpoint). Proper nouns are garbled in ASR ("fall" = fal, "Stargate" = Starglade, "11 labs" = ElevenLabs); every load-bearing step below is cross-checked against his repos. GitHub facts come from the `gh` API. YouTube facts from `yt-dlp` metadata.

## Summary

| Creator | Channels found (in window) | Key game tools / repos | Core workflow | Date range |
|---|---|---|---|---|
| **Kevin Ngo** `@kevin_t_ngo` (`kevintngo`, creative engineer @fal) | X (primary, very active) · GitHub (25 repos, ~10 games) · own site `kevintngo.com` (links X/IG/TikTok only) · YouTube own channel: `NOT FOUND` (third-party coverage only) | fal: Nano Banana 3 (`google/nano-banana-3` + `/edit`, `/segment`, `/layer-decomposition`, `/dense-perception`, `/upsample`), GPT Image 2.6 Sunburst, SAM 3 / SAM 3.1, ElevenLabs (TTS v4, Music v2.5, SFX v3 via fal) · repos: `starglade`, `last-lantern` + `game-dev-guide`, `hollowcore`, `cinderwatch`, `ashgate` · Claude (Fable 5.2 / Opus 5.5) writes code | One director's-brief prompt → Claude builds game + a small Python/Node fal pipeline → concept/style-key paintings lock the look and ride along as reference images on almost every fal call → layout sketches painted over by the model → SAM segmentation snaps gameplay to the painting → pixelise/palette/atlas packing → browser-playable build | Posts/repos Nov 15 – Dec 12, 2026 (flagships Dec 7–11) |
| **Nader Dabit** `@dabit3` (Devin @Cognition) | X (primary) · GitHub (517 repos; game work mostly in one gist + tweets, no dedicated game-stack repo found) · YouTube `@naderdabit`: `NOT FOUND` in window (newest upload Aug 10, 2026) · Blog `nader.codes` exists (no game-stack post found in window) | GPT-6.3 Astra · fal Nano Banana 3, Hunyuan3D, Trellis · Devin cloud GPUs (native T4 sessions; DIY AWS g6.2xlarge/L4 box) for Unity/Unreal/Godot · ElevenLabs voices/SFX · Devin Bots (SuperJenny + ~10 sub-bots), iMessage/SMS steering | Describe the game → Devin Game Studio Bot (producer-led bot team) builds/runs/playtests on cloud GPUs in Unity/Unreal/Godot → agent returns before/after screenshots + recorded gameplay video → iterate from phone/iMessage; fal models supply art/animation/lighting maps/sound, Hunyuan3D+Trellis supply 3D | Gist Oct 24; posts Nov 17, Dec 2, Dec 9, Dec 12, 2026 |

Other brief-named creators (`xikhar`, `fofr`, `Donchitos`, `photonstorm`/Phaser, `chongdashu`) are covered by other lanes and excluded here. Two traps avoided: Kevin's Nov 30 "pixel metroidvania / fal MCP" post is him *quoting xikhar*, not his own game; his Dec 1 "bookmark this" post likewise quotes xikhar's breakdown.

---

## 1. Kevin Ngo — `@kevin_t_ngo` / `kevintngo`

Creative engineer at fal. X bio: "creative engineer @fal"; GitHub bio: "creative engineer at fal", blog `kevintngo.com`, joined X Jan 2026 (`VERIFIED`, profile fetched Dec 12). His site states he posts "films, games and art I make with Claude" (`VERIFIED`, https://kevintngo.com/about).

### 1.1 Setup & Tools

**Flagship A — single-image → 3D playable scene (Monkey King)** `CLAIMED` (Dec 11 video breakdown; steps in §1.2):
- fal **Nano Banana 3** — text-to-image, layer decomposition, dense perception (depth + surface normals) on the *same model later in his Starglade brief*: endpoints `google/nano-banana-3`, `/edit`, `/segment`, `/layer-decomposition`, `/dense-perception` (`task: metric_depth | surface_normals | instance_segmentation`) (`VERIFIED` endpoint list in `starglade/BRIEF.md` §7, fetched from repo).
- A 4-view character painting converted to a 3D model — **tool unnamed** in the transcript (`PARTIAL`; do not read Tripo/Meshy into this specific demo).
- Real-time engine lighting using the model's own depth + normals (click-to-place light; crystals carry lights). Engine not named in tweet/transcript (`NOT FOUND`).

**Flagship B — pixel-art battle arena (Starglade)** `VERIFIED` repo + `CLAIMED` pipeline:
- Repo `kevintngo/starglade` (created Dec 10, 2026; playable at https://kevintngo.github.io/starglade/) — "a small 1v1 MOBA for the browser in sci-fi pixel art" (`VERIFIED`, gh API + README).
- fal **Nano Banana 3 first for all visible art**: map, props, characters, minions, effects, HUD; then Python pipeline (`tools/lib/`: `fal.py` queue client ≤6 in flight with spend log, `pixelize.py` grid-fitting pixeliser, `palette.py` OKLab palette snap, `normals.py`, `sheet.py`, `preview.py`) cuts/pixelises/packs atlases (`VERIFIED` README "How it was made" + `tools/lib/README.md`).
- Audio: SFX painted as spectrograms by Nano Banana 3, converted by `tools/audio/` (Griffin-Lim/hybrid inversion → 44.1 kHz WAV/OGG); music + voices via **ElevenLabs on fal** (`elevenlabs/tts/eleven-v4`, `elevenlabs/music/v2.5`, checked with `fal-ai/elevenlabs/speech-to-text/scribe-v2`) (`VERIFIED` `BRIEF.md` §13.10, §13.16; README).
- Code written with **Claude** (README). Engine: TypeScript/Vite/WebGL2, fixed 60 Hz sim, headless bot matches (`npm run matches`, Playwright tours) (`VERIFIED` `package.json`/README).
- Measured model facts he publishes: 2K 16:9 ≈ 40 s / ~$0.06 per call; 2K 1:1 sprite sheet = 256 art px across (8 source px/art px); prompt text alone does *not* control pixel density — a guide image already on the target grid does; transparent PNG works but soft glows die in binary alpha, so glow is re-added as engine light/emissive (`VERIFIED`, `BRIEF.md` §4/§7 + `tools/lib/README.md` "Findings 2026-12-09").

**Anime shooter (Hollowcore)** `CLAIMED` (tweet Dec 7: "fal, Claude Fable 5.2, and Gemini 4 Neon"; transcript §1.2):
- fal **GPT Image 2.6** (concept art, textures, icons), **ElevenLabs** (SFX, music, radio-operator voice), **Gemini 4 Neon** as a listening/QC step over audio takes.
- **Blender-from-code 3D cast**: a script stacks simple shapes into each character; cel shading (2 flat tones + ink outline) in-engine. (Not image-to-3D here.)
- Repo `kevintngo/hollowcore` (created Dec 6, 2026) (`VERIFIED`, gh API).

**Supporting stack post** (Nov 15, in-thread): "Made in 4 days in UE 5.9. Code: Claude Fable 5.2 and Opus 5.5 · Concept art, textures: GPT Image 2.6 via fal · 3D models, rigs: Tripo · Sound effects: ElevenLabs via fal · Levels: scripted in Blender · Animation: Mixamo mocap · Music: scored in code on CC0 samples" (`VERIFIED` tweet text + date; workflow `CLAIMED`).
Interpretation: his older stack used Tripo + Blender + Mixamo; the Dec flagships replace those steps with Nano Banana 3's own layers/depth/normals and code-built Blender shapes. `PARTIAL` (inference).

**Related repos checked** (`VERIFIED` via gh API, created/updated in window): `last-lantern` (Dec 3, tower defense; full written guide, §1.2), `game-dev-guide` (Dec 3, Astro site holding the guide + 42 concepts), `cinderwatch` (Nov 24, 3D isometric tower defense, all assets code-generated per README), `ashgate` (Dec 8, "real-time 3D characters in a painted reactor" — same painted-world pattern; *not* confirmed as the Monkey King demo's repo), `procedural-rpg`/`Brushwild` (Nov 24), `voidlight-vigil` (Dec 6; its `tools/fal.mjs` — adapted from AnyScene — documents GPT Image 2.6 + Tripo H3.5/H3.1 image-to-3D as his general pattern). **Monkey King demo repo: `NOT FOUND`** (code search `monkey`/`Monkey King`/`cloud crystal` across his repos: no hits; only `AnyScene` reference in `voidlight-vigil`).

**YouTube**: own channel `NOT FOUND` (his about page links only X/Instagram/TikTok; YouTube search finds third-party coverage, e.g. SectionA-A "HOLLOWCORE: The 106-Word Prompt…" Dec 10, 2026 — third-party, `UNVERIFIED` for his pipeline). His substitute: the making-of video + captions committed inside `game-dev-guide` (`public/guides/the-last-lantern/making-of.mp4` + `making-of.en.vtt`) (`VERIFIED`, repo tree).

### 1.2 Step-by-step workflows

**A. Monkey King — one image becomes a place** (X video, Dec 11, 2026, 130 s; `CLAIMED`, ASR transcript cross-checked with `starglade/BRIEF.md` §7 endpoint definitions):
1. One prompt → one image: a dry stone hall, carved pillars, glowing crystals, three stone bananas on the far wall. Everything in the scene derives from this painting.
2. Ask the same model for **layers**: it separates foreground (roots, crystals) from background and *paints in what was hidden behind them* (occlusion fill) — i.e. `/layer-decomposition` with inpainted layer 0.
3. Ask for **depth** (returned as a colour "rainbow" where colour = distance ⇒ `metric_depth`) and **surface normals** (per-pixel facing direction). Depth gives the room its shape; normals preserve fine carving.
4. Rebuild as a lit 3D space: the hall starts dark; click a wall to throw a light — normals shade it, depth casts the shadows, carving stands out.
5. Population: the model paints the Monkey King **from four sides**; those views become a 3D model with a blank face; each facial expression is its own small painting.
6. Loose/pickable things: **lift each crystal out of the painting via the layers**, fill in the floor behind it, so he can pick one up, carry it behind a pillar, and its light travels with it.
7. The cloud is made the same way: one painting → cut out with its own depth + normals → carries a light so the carving glows as he flies past.

**B. Starglade — pixel-art battle arena** (X video Dec 10, 2026, 154 s + repo `BRIEF.md`/README/`tools/lib/README.md`; `CLAIMED` workflow, `VERIFIED` artifacts):
1. Start from **one style-key painting**; almost every later fal request carries it as a reference image ("match density/palette/style; do not copy content").
2. Paint **large**, then snap to the grid: own `pixelize.py` detects/fits the model's pixel cells, takes one dominant colour per cell, snaps to a 201-colour OKLab world palette. Plan sizes in art pixels (he measured grids per endpoint/aspect instead of trusting prompts).
3. Map: lay out the arena first as a **flat colour plan** (each colour = a surface); Nano Banana 3 paints over the plan **piece by piece with finished neighbours pasted in**, so slabs/cracks run across the joins. Ground is one continuous 3840×2304 painting; standing props are separate sprites (`PARTIAL`: middle sentences of the ASR chunk covering seams/animation-copy are garbled; the plan→paint→stitch method is corroborated by BRIEF §5/§12.1 rules).
4. Animation: copy a finished frame, describe each next frame in a sentence, one request returns the strip — for effects (e.g. a crystal shattering ×10 frames); champions are the hard case: **600+ frames each in 8 directions**, every run frame starts as a rough pose the model paints over.
5. Lighting pass: every sprite/ground also gets a **normal map** (dense-perception `surface_normals` at 2K/high, decoded `v=rgb/255*2−1`, put on the albedo's exact cells) → the engine lights the scene for real (crystals glow on nearby leaves; a passing spell lights the stones).
6. **SFX as paintings**: describe each sound as shapes on a spectrogram (time → right, pitch → up): "a thin rising line, a bright vertical crack, a scatter of sparks" with a 3×3 sprite sheet of the sound source in the top 75% and a pure-black Inferno STFT strip in the bottom 25%; a script inverts the palette, rebuilds phase (Griffin-Lim/hybrid), and writes 44.1 kHz audio. Verify by measure (re-spectrogram, onsets), not by ear.
7. Music/voices: ElevenLabs via fal (tracks per game state; announcer + per-champion barks; every take transcript-checked with Scribe v2, re-rolled on mismatch).
8. Ship: TypeScript/Vite/WebGL2 browser build; headless bot-vs-bot matches and Playwright screenshot tours as the test gate.

**C. The Last Lantern — the written template for B** (guide + captions in `game-dev-guide`; `VERIFIED` files, `CLAIMED` steps): director's-brief prompt to the coding agent → pipeline of 4 fal models (GPT Image 2.6, SAM 3, ElevenLabs Music, ElevenLabs SFX) driven by few-lines-of-JSON jobs + a small Python sender → concept paintings (keyframe, cast line-up to scale, building sheet) sent as references thereafter → code-drawn flat-colour layout sketch → GPT Image paints over it → **SAM 3 finds the painted road/pads and gameplay snaps to them** → each animation = one edit request (sheet in, 8-frame transparent GIF out) → script pins feet, scales, packs atlases → per-level Lab colour correction in the shader instead of regenerating art.

**D. Hollowcore (anime shooter)** (Dec 7 video; `CLAIMED`): one short Claude prompt ("do what we did for The Last Lantern, but a shooter…") → concept paintings lock zones/cast/weapons → GPT Image 2.6 textures/icons, floors/walls per zone mixed two-at-a-time with noise in-engine → first-person paper characters scrapped; Claude rebuilds the cast as code-stacked Blender 3D shapes, cel-shaded → ElevenLabs SFX/music/voices, Gemini 4 Neon listens to takes and reports what it hears for QC. (`PARTIAL` on the exact Gemini step — sentence truncated in ASR.)

### 1.3 Actionable takeaways for `game-slop`
- Steal the **style-key + reference-on-every-call** rule and the **layout-sketch → paint-over → SAM-snap** loop; it is documented end-to-end in two of his repos and fits our Phaser/browser + papercraft/pixelcore projects without new paid services beyond fal calls we already budget.
- Adopt his **measured-density discipline**: probe the model's real pixel grid, pixelise in auto mode, snap to one palette, keep alpha binary, and put glow in the engine (lights/emissive), not baked into sprites.
- For image→3D scenes, his recipe is **layers (with occlusion fill) + metric depth + normals from the same image model** — enough to make a painting walkable/lit and to lift pickable props out of it. Cheaper than a separate image-to-3D pass when only a diorama is needed.
- **Spectrogram SFX** is a concrete, repo-implemented trick (`tools/audio/` prompt/convert/check split) if we ever need bespoke effects without an audio model account.
- QC by measure: headless bot matches + screenshot tours (`npm run matches`) — the same posture as this repo's "verify with shot.py before calling done."

### 1.4 Sources (Kevin Ngo)
| # | Source | Date | Label |
|---|---|---|---|
| K1 | X: pixel-art battle arena breakdown (video 154 s) — https://x.com/kevin_t_ngo/status/2131041299927339474 | Dec 10, 2026 15:00 UTC | VERIFIED (post/date); CLAIMED (steps) |
| K2 | X: play link reply (→ Starglade) — https://x.com/kevin_t_ngo/status/2131042709276413953 | Dec 10, 2026 15:05 UTC | VERIFIED |
| K3 | X: Monkey King single-image→3D breakdown (video 130 s) — https://x.com/kevin_t_ngo/status/2131199934905094341 | Dec 11, 2026 01:30 UTC | VERIFIED (post/date); CLAIMED (steps); PARTIAL (3D tool unnamed) |
| K4 | X: anime shooter breakdown (Hollowcore, video 160 s) — https://x.com/kevin_t_ngo/status/2130000845865697423 | Dec 7, 2026 18:05 UTC | VERIFIED; CLAIMED |
| K5 | X: UE 5.9 stack (Fable 5.2/Opus 5.5, GPT Image 2.6/fal, Tripo, ElevenLabs, Blender, Mixamo) — https://x.com/kevin_t_ngo/status/2122086007533380068 | Nov 15, 2026 21:55 UTC | VERIFIED text; CLAIMED workflow |
| K6 | GitHub `kevintngo/starglade` + `BRIEF.md` §4/§7/§13.10/§13.16, `tools/lib/README.md`, `tools/audio/build.py`, README "How it was made" — https://github.com/kevintngo/starglade | created Dec 10, 2026 | VERIFIED |
| K7 | Playable build — https://kevintngo.github.io/starglade/ | live Dec 10–12, 2026 | VERIFIED (linked from K2) |
| K8 | GitHub `kevintngo/game-dev-guide` (`guides.ts`, Last Lantern guide page, `making-of.en.vtt`) + `kevintngo/last-lantern` — https://github.com/kevintngo/game-dev-guide | created Dec 3, 2026 | VERIFIED; CLAIMED steps |
| K9 | GitHub `kevintngo/hollowcore` (created Dec 6), `cinderwatch` (Nov 24), `ashgate` + `docs/PIPELINE.md` (Dec 8), `voidlight-vigil/tools/fal.mjs` (Tripo H3.5/H3.1 pattern) — https://github.com/kevintngo | Nov–Dec 2026 | VERIFIED (existence/dates); CLAIMED (patterns) |
| K10 | Own site / about (X·IG·TikTok links only) — https://kevintngo.com/about | fetched Dec 12, 2026 | VERIFIED; YouTube own channel NOT FOUND |
| K11 | Third-party YouTube coverage (SectionA-A Hollowcore, Dec 10) — https://www.youtube.com/watch?v=yrILRBPPsY8 | Dec 10, 2026 | UNVERIFIED for his pipeline (not used as evidence) |
| K12 | Monkey King demo repo — searched all 25 `kevintngo` repos + code search | Dec 12, 2026 | NOT FOUND |

---

## 2. Nader Dabit — `@dabit3`

Devin @Cognition (X bio: "Devin @cognition | Member of Growth Staff"; GitHub `dabit3`, 517 public repos, blog `nader.codes`) (`VERIFIED`, profiles fetched Dec 12). He is a **platform/demo voice** for Cognition's gaming push rather than a solo fal-pipeline builder like Kevin: the stack post is a curation of models + Devin's cloud GPUs + phone steering, and the one from-scratch environment write-up is a Devin-on-AWS gist.

### 2.1 Setup & Tools
From his Dec 12 stack post (`VERIFIED` text; each item `CLAIMED` as available/used):
- **GPT-6.3 Astra** — lead coding model.
- **fal Nano Banana 3** — art, animation, lighting maps, **and sound**.
- **Hunyuan3D + Trellis** — 3D models (image/text→3D; note: distinct from Kevin's Tripo pattern).
- **Devin GPUs** — "building, running and playtesting games in Unity, Unreal or Godot at scale" (Cognition's own tweet Dec 2; Jenny Xu's template post specifies **T4 GPUs** + Neon).
- **ElevenLabs** — character voices, dialogue, sound effects.
- **Phone / iMessage** as the control surface: "you can do all this from your phone or iMessage and don't even need a computer."

Supporting posts:
- **Devin Bots studio (Nov 17 long post)** (`VERIFIED`/`CLAIMED`): gaming is a Cognition platform focus; `@xujennyc` set him up with a suite of gaming Bots running a small studio for **Windfable**, a Unity RPG for iPhone Duo. "SuperJenny" leads ~10 Bots, rolls requests into one inbox; **every Bot gets its own macOS + Xcode + Unity**, builds for iOS, and physically playtests Duo states ("folded as a phone", "unfolded as a wide tablet"); every change returns before/after screenshots side-by-side + gameplay video; overnight bots catch/repro/fix bugs. His CTO bot is on **iMessage** ("text him anything… talk to *all of my bots* via SMS"). Voice context: his DevRelBot records real-UI demo videos with its own computer/accounts + ElevenLabs API key — "that's a voice clone using @ElevenLabs!"
- **Game Studio template (Dec 9, Jenny Xu @xujennyc; quoted by Nader Dec 9)** (`VERIFIED` quote-tweet text): SuperJenny as producer coordinating a full studio from idea → playable builds in the cloud; build for Xbox/PC/mobile/web in Unreal, Unity, Roblox, Godot; steer/test/play from mobile or desktop backed by **T4 GPUs, Neon**, latest models.
- **Cognition launch (Dec 2)** (`VERIFIED`): "Devin just got a GPU — Build, playtest, and ship games from anywhere in Unity, Unreal Engine, Godot, and more… over $9000 in credits for Indie Devs."
- **DIY Unreal-on-AWS gist (Oct 24)** (`VERIFIED` file contents): Devin **Outpost** build box `c7i.8xlarge` Ubuntu 24.04 + Devin CLI systemd worker; separate **GPU test box** `g6.2xlarge` (NVIDIA L4, Deep Learning Base AMI) running real Xorg on `:0` 1920×1080; workflow: outpost builds Unreal → rsyncs the packaged game to the GPU box → plays it with `xdotool` → records with `ffmpeg` "so both Devin and I can watch it"; helper session holds AWS keys, starts/stops (never terminates) the GPU box. This is his hands-on wiring diagram when not using native Devin GPUs — and conceptually identical: **build box ≠ playtest box; evidence returns as recorded video**.
- GitHub Oct–Dec check (`VERIFIED`, gh API): no dedicated "AI gaming stack" repo. Closest: `dabit3/gpuix-apps` (Oct 16; twelve GPUIX desktop apps incl. a procedural FPS "krieg" and RPG "wasteland" — marginal to the stack) and the gist above. `forwarddeployed`/`exact` checked — not games. A tutorial **repo** for the stack: `NOT FOUND`.

### 2.2 Step-by-step workflow (as documented)
1. **Start from your phone**: text the brief/task via iMessage/SMS to the CTO/SuperJenny bot (or the Game Studio template in Devin). No local machine required (`CLAIMED`, Nov 17 + Dec 12 posts).
2. **Producer bot scaffolds the studio**: SuperJenny sets up environment/project structure per genre/platform (Unreal/Unity/Roblox/Godot; Xbox/PC/mobile/web), spawning ~10 specialist bots each with its own macOS/VM + engine install (Windfable case) (`CLAIMED`).
3. **Asset generation on fal**: Nano Banana 3 for art, animation frames, lighting maps and sound; **Hunyuan3D/Trellis** for 3D models; **ElevenLabs** for voices/dialogue/SFX — all orchestrated by GPT-6.3 Astra-driven Devin (`CLAIMED`, Dec 12 post; no per-model wiring/code published in window — `PARTIAL`).
4. **Build/run/playtest on cloud GPUs**: native Devin GPU sessions (T4 per template post) or the DIY AWS pair (build outpost → rsync package → GPU box plays via xdotool, records via ffmpeg). For mobile targets, bots run the build on provisioned macOS/Xcode simulators/devices incl. Duo fold states (`VERIFIED` gist mechanics; `CLAIMED` template claims).
5. **Evidence back to the human**: before/after screenshots + gameplay video on every change; overnight autonomous bug-hunt/fix loops; human steers the next iteration from the phone (`CLAIMED`, Nov 17).
6. **Ship**: "build, playtest, and ship games from anywhere" (Cognition Dec 2) across Unity/Unreal/Godot and PC/Xbox/mobile/web targets (template post). No step-by-step shipping runbook published in window (`NOT FOUND`).

### 2.3 Actionable takeaways for `game-slop`
- The transferable pattern is not any single model — it's the **loop**: agent builds on a remote/cloud box, *plays the actual game*, and returns **screenshots + recorded gameplay** before asking for direction. We already enforce the local analogue (headless browser tours, `shot.py`); Nader's version shows why: "Gaming still is so challenging relative to other types of software engineering" (Dec 9) — the video evidence is the debugging surface.
- **Split build vs playtest machines** (his gist): keep the coding agent off the GPU box; ship packaged builds (`rsync`), drive with `xdotool`/input scripts, capture with ffmpeg. On this Windows/browser stack the equivalent is: agent edits → headless Chrome playtest → PNG/video back.
- **Phone-first steering** = one inbox/producer bot + iMessage. For solo work here that maps to: keep the brief in one file (`BRIEF.md` is Kevin's version of the same idea) and let agents report evidence, not prose.
- Model shortlist to evaluate against Kevin's fal-only pipeline: **Hunyuan3D/Trellis** (Nader) vs **Tripo** (Kevin's Nov stack) vs **Nano Banana 3 layers+depth+normals + code-built Blender shapes** (Kevin's Dec demos) — three different answers to "where does 3D come from"; pick per asset type, don't standardise blindly.
- The "$9000 indie credits" (Dec 2) is a vendor offer in a launch tweet (`CLAIMED`); treat as marketing until terms are read — no terms fetched in this lane.

### 2.4 Sources (Nader Dabit)
| # | Source | Date | Label |
|---|---|---|---|
| D1 | X: AI gaming stack (GPT-6.3 Astra; fal Nano Banana 3 + Hunyuan3D/Trellis; Devin GPUs Unity/Unreal/Godot; ElevenLabs; phone/iMessage) — https://x.com/dabit3/status/2131554438590726648 | Dec 12, 2026 00:59 UTC | VERIFIED (text/date); CLAIMED (stack) |
| D2 | X: cloud GPUs + Game Studio Bot / Unreal — https://x.com/dabit3/status/2130808420878168164 | Dec 9, 2026 23:34 UTC | VERIFIED; CLAIMED |
| D3 | X (Jenny Xu, quoted in D2): Game Studio template live in Devin; SuperJenny producer; Xbox/PC/mobile/web; Unreal/Unity/Roblox/Godot; T4 GPUs + Neon — https://x.com/xujennyc/status/2130697694943543617 | Dec 9, 2026 16:14 UTC | VERIFIED via quote-tweet fetch; CLAIMED |
| D4 | X (Cognition): "Devin just got a GPU… Unity, Unreal Engine, Godot… over $9000 in credits" — https://x.com/cognition/status/2128179682491486613 | Dec 2, 2026 17:29 UTC | VERIFIED; CLAIMED (offer) |
| D5 | X: migrated 100% to Devin Bots (iMessage CTO; Windfable Unity RPG iPhone Duo; SuperJenny ~10 bots, macOS+Xcode+Unity each, before/after shots + gameplay video; ElevenLabs voice clone) — https://x.com/dabit3/status/2122755275182469515 | Nov 17, 2026 18:14 UTC | VERIFIED; CLAIMED |
| D6 | GitHub gist: "Unreal Engine on Devin and AWS" (`devin-unreal.md`: c7i.8xlarge outpost, g6.2xlarge L4 GPU box, Xorg :0, xdotool + ffmpeg record loop) — https://gist.github.com/dabit3/6467b15cfd36d0a28fa6705d1764297d | created Oct 24, 2026 | VERIFIED |
| D7 | GitHub `dabit3` repos pushed Oct–Dec 2026 (517 total; no game-stack repo; nearest `gpuix-apps` Oct 16, `exact`, `forwarddeployed` checked) — https://github.com/dabit3 | fetched Dec 12, 2026 | VERIFIED; dedicated stack repo NOT FOUND |
| D8 | YouTube `@naderdabit` (channel UC7mca3O0DmdSG2Cr80sOD7g): newest upload Aug 10, 2026 (Figma MCP); prior May 11, 2026 (Devin tutorial) — https://www.youtube.com/@naderdabit/videos | checked Dec 12, 2026 | VERIFIED; Oct–Dec 2026 uploads NOT FOUND |

---

## Appendix — evidence quality & gaps
- Kevin's video steps are `CLAIMED` + ASR-derived; two ASR segments (Starglade seams/animation-copy, Hollowcore's Gemini-QC sentence) are `PARTIAL` and were not papered over with guesses. The Monkey King 3D-conversion tool and engine are unnamed in all fetched sources (`NOT FOUND`/`PARTIAL`).
- Nader's stack items are each named in exactly one short post (D1); no repo, thread, or tutorial in-window documents the fal→Hunyuan3D/Trellis→engine wiring (`NOT FOUND`). His gist (D6) is the only executable-level wiring he published in the window, and it covers compute/playtest, not asset generation.
- No costs were verified for Nader's stack; Kevin's per-call costs above are his published figures in `starglade/BRIEF.md`/`tools/lib/README.md` (`CLAIMED`).
- Window discipline: pre-Oct 12 material (e.g. Nader's May 2026 Devin tutorial, Kevin's Jul–Sep posts on his about page) was excluded from claims and used only for channel identification.
