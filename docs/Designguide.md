# KIKE PHOTOBOOTH — Master Design, Asset & Animation Guide

**Project owner:** Tristan Bautista  
**Brand:** kike. photobooth  
**Mascot:** Keki / Kike (character name used interchangeably in our conversation)  
**Document version:** 1.0 — December 19, 2026  
**Purpose:** Reusable reference for AI image generation, character animation, art direction, UI/UX design, and implementation in the existing Vite project.  
**Language:** Taglish explanations + English production prompts.

> Basahin o i-attach ang file na ito sa bagong conversation para maipagpatuloy ang design nang hindi na uulitin isa-isa ang lahat ng instructions. Attach din ang original Keki reference at screenshot ng current page kung may gagawing bagong image. This document is a consolidated reconstruction of our discussion and available production artifacts, not a verbatim transcript or a complete source-code repository.

## Table of contents

1. Project vision and design rules
2. Character identity / mascot bible
3. Animation techniques actually used
4. From image prompt to animated asset (workflow)
5. Reusable master prompts
6. Cinematic Sakura world and door sequence
7. Landing page and supporting pages
8. Gallery showcase and animated photo-strip production
9. Character gesture recipes
10. Python sprite animation recipe and video export
11. Frontend integration (Vite / React / HTML)
12. Responsive design, accessibility, and performance
13. Asset naming and inventory
14. Development roadmap and verification
15. Copy-paste instruction for future AI conversations

---

## 1. Project vision and design rules

Kike Photobooth is a warm, whimsical online photobooth for the people you love. The visual experience should feel like entering a small Sakura world, creating happy memories with Keki, and keeping those memories as photo strips. Original mascot artwork is the visual foundation, not stock illustrations or generic cards.

### Core design decisions

- **Mood:** romantic, playful, cozy, nostalgic, magical, springtime, polished.
- **World:** Sakura coastline, blue sea, green hills, winding stone trail, wooden fence, flowers, a large cherry blossom tree with a magical arched wooden door.
- **Interior UI:** cream and soft pink, gentle blush gradients, Sakura branches around outer corners, clear negative space.
- **Mascot:** glossy pink jelly/candy Keki, expressive, rounded, expressive poses, recurring throughout the experience.
- **Typography:** large editorial serif headings, italic rose accent on second line, readable sans-serif for body and controls.
- **Layout:** asymmetrical editorial composition, large artwork, restrained typography; avoid generic repeated rectangular cards where a continuous illustrated environment works better.
- **Animation:** character action rather than only image bounce. The actual eyes, mouth, hands, and limb positions must visibly change when action is requested.
- **Consistency:** same character design, lighting, palette and rendering across every page. New actions must not create a new mascot species.
- **Keep things editable:** headings, body text, buttons, tabs, filters, forms, icons, labels, and navigation belong in HTML/React, not baked into asset images.
- **Asset composition:** background, character, props, and effects as separate files/layers whenever practicable. This allows placement and animation to change without regenerating the entire page.
- **Accessibility and usability:** readable contrast, semantic controls, obvious destinations, responsive layouts, and a reduced-motion alternative.

### Design tokens

The standalone destination-page prototype used the following actual CSS colors. Additional accent choices are suggested where needed, rather than exact colors sampled from every reference.

| Token | Color | Role |
|---|---|---|
| Cream | `#FFF5E9` | Main page background |
| Paper | `#FFFAF4` | Panels / photo paper |
| Ink | `#49172A` | Dark burgundy headings |
| Muted | `#76535B` | Body text |
| Rose | `#B83857` | Main CTA, italics, active controls |
| Line | `#E9CCCB` | Thin dividers and borders |
| Blush (suggested) | `#F7DCE0` | Selected tabs, gentle highlights |
| Matcha (suggested) | `#D8E2A8` | Nature theme accent |
| Ocean (suggested) | `#B8DDEB` | Ocean theme accent |

Fonts used in the prototype: Georgia / Times New Roman (headings) and system UI / Segoe UI (body). Optional brand alternatives: one editorial serif family (e.g. Fraunces or Playfair Display) plus one sans-serif family (e.g. Inter). Choose one pair and stick with it; do not assume these optional fonts were the existing site's actual fonts.

---

## 2. Mascot bible — how to keep Keki recognizable

### Visual identity lock

- Pink jelly / gummy candy, smooth rounded marshmallow-like oval bean body.
- Separate floating oval/capsule above the head, glossy like a pink candy pebble.
- Tiny rounded arms and feet; no human fingers unless a tiny simplified hand gesture is required.
- Expressive dark wine-red shiny eyes or curved smiling eyes.
- Small warm orange-pink open mouth; two tiny pale cream cheek dots per cheek.
- Soft translucent pink shading, polished high-specular highlights, gentle subsurface-looking glow.
- Soft warm studio light and subtle grounded contact shadow.
- Friendly innocent expression, cute proportions, clean silhouette.
- Full body visible unless the requested asset is a close-up portrait/photo strip.
- No ears, hair, horns, human clothes or arbitrary facial redesign. Keep original shape and proportions.
- Earlier experiments included yellow mascots, but the Sakura brand uses the pink Keki.

### Expressions pack

The earlier pack `Kike_Transparent_Assets.zip` contained ten separate WebP expressions:

Happy, laughing, excited, in love, crying, angry, surprised, sleepy, thinking, and shy.

The reference images are more authoritative than verbal prompts. For a generated revision, explicitly say: use the attached Keki as the identity reference; change only the required gesture or prop.

### Rendering terms

**2.5D** refers to flat raster sprites or layers that look three-dimensional using illustrated depth, light, perspective, shadows, and overlapping layers. Keki looks like a stylized glossy 3D model, but the animations produced here were not rigged Blender models. The output is a series of 2D images, not a full 3D scene or skeleton.

---

## 3. Animation techniques actually used

| Technique | What it does | Where used / applicable |
|---|---|---|
| Identity-preserving image generation | Generate new artwork based on original character and reference | Most character sprites and scenery |
| Sprite atlas / pose sheet | Several distinct hand, eye, face and body positions on one transparent raster | Walking, waving, pointing, laughing, gallery hero |
| Frame-by-frame sprite animation | Sequence pose images with individual timing | Animated WebP assets, GIF |
| Layer-based 2.5D compositing | Render independent character, foreground, background, shadow and effects in each frame | Door / coastline cinematic loops |
| Keyframe interpolation | Move position, scale and other numeric parameters along a path | Walking toward or away from the magical door |
| Easing | Smoothstep or similar easing to accelerate/decelerate naturally | Door opening, camera movement, character path |
| Perspective scale | Smaller character when walking farther away; larger on approach | Winding path scene |
| Alpha compositing | Blend transparent RGBA layers without opaque rectangular backgrounds | Characters, props, petals, and shadows |
| Alpha masks / clipping | Hide pixels behind a door or keep movement inside a specific area | Door aperture and vegetation patches |
| Localized image deformation | Move small vegetation patches using affine transforms and feathered masks | Gentle and strong Sakura wind experiments |
| Camera crop / zoom | Crop a background plate, then resize on each video frame | Early cinematic intro; fixed camera preferred later |
| Particle effects | Falling/rotating Sakura blossoms and front-layer wipes | Sakura fullscreen reveal and environmental effects |
| Soft cloud transition | Composite blurred overlapping puffs and fade toward cream/pink | Early magical door reveal |
| Contact shadows | Slightly blurred ellipse anchored near the mascot's feet | 2.5D scene integration |
| Seamless loop preparation | Return to matching initial pose/location/state; some video scripts assert raw frame equality | Static-camera door enter/exit and wind loops |
| Local photo-slot cel changes | Swap actual expressions inside photo-strip slots while holding frame/ribbon still | Latest animated gallery photo frames |
| WebP alpha + animation export | Store multiple RGBA frames with durations and infinite loop | Hero/support/privacy/contact/footer/gallery art |
| H.264 encoding | Serialize RGB frames and encode an MP4 | Full-screen cinematic scenes |

### Important distinction: why moving the image is not enough

Rejected approach: taking one static full-body PNG and translating, rotating or scaling it forever, then claiming Keki is waving. This only animates the image container, not the gesture.

Desired approach: generate multiple pose cels. For example:

1. hand down, smiling;
2. elbow/arm raised, eyes open;
3. hand further outward, changing expression;
4. hand returned to resting pose.

These images are then displayed in sequence. Real articulated animation would use a properly segmented rig or fully animated model; the generated pose method is a practical substitute for web assets. A little body bounce or prop sparkle can be added, but it must not replace the gesture itself.

### Techniques not required or not necessarily used

- **GSAP** is a suggested browser animation library for scroll reveals, parallax, moving layers, and timelines. It does not automatically create new facial expressions or hand poses from a single flattened image. Our rendered WebPs do not require GSAP.
- **CSS keyframes** are useful for a separate petal layer, hovering, or subtle ambient motion; they cannot invent a new face or hand pose.
- **2D skeletal rigging (Spine, Live2D, Rive, etc.)** is a possible upgrade with separated body parts and joints. It was not the actual method of our finished sprite assets.
- **True 3D rigging (Blender or equivalent)** is another possible upgrade, not a technology used to render the generated original mascot poses.
- **AI image-to-video services** may help produce smoother motion, but results are not guaranteed to preserve identity or transparency. Our verified local video scripts create 2.5D compositions and encode them with FFmpeg.

---

## 4. Production workflow — from prompt to animated asset

### Stage A: reference & brief

1. Attach the most faithful Keki reference image and the target page screenshot.
2. Specify the page, exact character count, motion, props, palette, and placement.
3. Decide whether the deliverable should be a transparent WebP, static WebP, GIF, MP4, or a sprite atlas.
4. Decide camera angle, size, scene perspective and the intended number of poses.

### Stage B: generate separate art

1. Create a background-only plate: no mascot, no UI text.
2. Generate transparent isolated character poses in a grid with large gutters, no labels.
3. If needed, generate a separate prop, e.g. camera, photo strip, frame, envelope, shield, door leaf, or decoration.
4. Keep same lighting, angle, character silhouette, and proportions.
5. For family shots, plan distinct actions for each individual. Independent sprites are ideal if they must animate at their own rhythms.
6. Generate a fallback poster from the best initial pose.

### Stage C: normalize sprite cells

- Read the image as RGBA.
- Crop atlas cells with consistent row/column order.
- Inspect alpha for accidental opaque background or clipped objects.
- Remove disconnected alpha artifacts only where safe. The latest gallery workflow used a thresholded alpha mask, largest connected component, and a little dilation to retain its soft edge. If a separate floating antenna, prop, petal or accent is disconnected, keep it intentionally rather than deleting it.
- Crop tight to the visible subject; place it on a common transparent canvas.
- Align the feet or sitting base around one ground anchor. Match character body scale when hands/props stick out further in different poses; do not just center each crop without checking for jitter.
- Inspect a contact sheet on both dark and light backgrounds.

### Stage D: sequence poses correctly

- Use a state map, e.g. idle → wave → point → wink → laugh → idle.
- Hold readable expressions, rather than changing poses every video frame.
- For simple mascot loops aim around 3–6 seconds with several distinct poses.
- Add 2–4 transitional drawings per major gesture if smoother motion is needed. More output frames alone do not make a 4-pose animation smooth.
- Apply optional independent effects: floating petals, hearts, camera shutter flash, small shine.
- Use seamless end state or a naturally cyclic transition.
- Composite layer-specific shadows, props, and scenery only when the output is a composed scene.

### Stage E: export and validate

- WebP transparent character: RGBA canvas, lossy quality around 85–92 as a starting point, or lossless when needed.
- Save static poster as well for reduced motion.
- MP4: 1920×1080 baseline, 30 fps, H.264, yuv420p, fast start; separate lightweight web version where appropriate.
- GIF: fallback for compatibility, generally has larger files and weaker transparency/color fidelity than WebP; animation palette should be optimized.
- Verify dimensions, duration, loop state, number of frames, alpha, no clipping, file size, and visual changes.
- Test the result on the website itself; asset-level QA does not prove website integration.

---

## 5. Master prompts (copy-paste templates)

The English prompts below reconstruct the useful constraints we used; they are reusable templates rather than exact transcripts of every original image-generation request. Replace bracketed placeholders.

### A. Master character + identity

```text
Create a production-ready asset for my original Kike Photobooth
brand. Use my attached pink Keki mascot as the identity reference.
Preserve its glossy rose-pink jelly bean body, floating oval capsule
above the head, tiny rounded arms and feet, expressive wine-red eyes,
cream cheek dots, warm open mouth, rounded proportions and soft
highlights. Same original character, same soft warm studio lighting.

Action: [specific pose and object].
Expression: [happy, sleepy, winking, laughing, surprised].
Camera: [front or three-quarter view], stable angle.
Composition: isolated full body with feet and props visible.
Background: genuinely transparent RGBA.
Style: luminous stylized 3D-looking candy mascot, suitable for 2.5D
sprite animation, not a flat vector icon.

No text, labels, watermarks, duplicate characters, cropped limbs,
random outfits, redesigned face, or opaque backdrop.
```

### B. Production sprite sheet — actual character gesture

```text
Use the attached Keki character as a strict identity reference.
Generate a transparent RGBA production sprite atlas arranged in
exactly 2 columns x 2 rows. Four separate full-body pose cels:
top left: relaxed happy starting pose.
top right: raises one hand and waves, opens eyes.
bottom left: winks and points toward [prop].
bottom right: laughs and returns hand toward [prop].
Every pose must actually change its arms, eyes, mouth or limbs.
Do not merely rotate, bounce, scale, or translate one image.

Keep the same character proportions, head-to-body ratio, color,
camera angle, light direction, feet baseline, prop design and scale.
Leave generous equal gutters and margins. No overlap, labels,
grid lines or background. Entire silhouette is visible in each cell.
This is artwork for a frame-by-frame 2.5D animation, not a final
video. The output must be separable into individual pose images.
```

To improve continuity, make a 3×3 or 4×2 sheet with intermediate poses; label cell order in the prompt, not visually on the image. If the model ignores the grid, regenerate, or use individual generation calls with the same identity reference.

### C. Minimal Sakura background

```text
Generate only a wide 16:9 website background for Kike Photobooth.
Pale warm cream and gentle peach blush watercolor gradients,
delicate pink cherry blossom branches entering from top left and
bottom right corners, scattered soft pink petals near the edges.
Keep central 75–80% quiet, light, and unobstructed for editable
HTML copy, buttons and gallery art. Soft painterly pastel botanical
illustration, refined, subtle, warm lighting. No tree trunk across
the center, no full landscape, no characters, no photographs,
no text, no UI, no watermarks. Export high-resolution WebP.
```

### D. Sakura seaside landscape / homepage

```text
Create an enchanting wide Japanese-spring coastal landscape for
my Kike Photobooth landing page. Painterly cinematic storybook
scene, blue sea and distant cliffs to the left, sunlit green hills,
winding stone path with rustic wooden fence, wildflowers, a huge
cherry blossom tree at the right with ivy and an arched wooden
magical door at the base. Warm natural sunlight, soft spring breeze.
Keep left-upper area relatively unobstructed for white editorial text.

In a character-populated variant: one Keki waves near the door,
one sleeps beneath the large tree, two stand close by the fence
looking out at the sea, one pointing and one watching, smaller
Kekis in the distant meadow. Preserve realistic depth through scale.
Do not place characters or essential props under the main CTA text.

No generated interface text/buttons or watermarks.
For compositing: create a clean background-only plate first;
generate characters separately, each with genuine alternate poses.
```

### E. Cinematic animated scene

```text
Storyboard a loop for the supplied Sakura landscape and Keki.
Static camera, same composition in all frames. Begin with Keki
facing the viewer and waving. Keki walks along the path toward
the magical door with alternating foot poses and naturally changing
arm poses. Character becomes slightly smaller with distance.
Keki reaches for the door handle, opens the wooden door, goes
inside, waves from the visible doorway, closes the door, and later
returns to the starting point. Foreground petals fall in soft wind;
only foliage and petals move, not the entire background.
Finish at the same pose, position, camera and door state as start.
Separate visual layers and keep the character identity consistent.
1920x1080, 30 fps target, no audio, loopable MP4 or WebP.
```

For a one-time entrance transition, use a foreground pink cloud / Sakura blossom wipe to cream instead of returning to the original frame. A one-time intro and a seamless ambient loop are different deliverables.

### F. Selfie duo / Polaroid

```text
Two original glossy pink Keki mascots sit together shoulder to
shoulder, feet visible, taking a shared selfie. One holds a blush
pink smartphone up with its arm; the other smiles and poses toward
the phone. Include two separate ivory photo strips behind them,
with four tiny duo portraits, consistent Keki identity. Generate
pose variants: prepare selfie, eyes open and wave, wink with a
heart, laugh together, look at phone, return to relaxed pose.
Optional tiny flash sparkle at shutter moment.
Keep phone in the same hand, stable camera, gentle warm lighting,
transparent background, no text, no slide unless requested.
```

### G. Fourth-frame charm atlas

```text
Create a transparent horizontal asset atlas of four upright
photobooth souvenir strips, front-facing, equally sized, large
gutters, no tilt. Each has a rose-pink satin loop and tied bow
at the top, exactly four equal stacked landscape photo slots,
and portraits of two original glossy pink Keki mascots.

Strip 1: Classic Cream, warm ivory frame.
Strip 2: Sakura Pink, pink frame with little cherry blossoms.
Strip 3: Matcha Garden, pastel green frame with vines and white flowers.
Strip 4: Ocean Breeze, pastel blue frame with waves and starfish.

Photo poses: one happy and one winking, both laughing, one pointing
to cheek while the other smiles, both cuddling with a heart.
Keep dimensions and styling consistent, modest soft shadows.
Transparent RGBA, no text, no labels, no extra objects.
```

---

## 6. Cinematic Sakura world and door sequence

### Background architecture

The original environment is a painting, not a 3D world model. Preserve camera perspective by using one clean background plate, a separate opened-door artwork variant, and a localized door mask. In the actual scripts, the rendered scene used a 1920×1080 canvas.

Layer stack (back to front):

1. Sea, sky, hills, coastal garden, tree and trail background.
2. Door / portal region and opened-door variant.
3. Distant characters, scaled based on perspective.
4. Ground shadow.
5. Foreground Keki's currently selected pose.
6. Door leaf and aperture mask for occlusion.
7. Localized vegetation movement, if rendered in the relevant stage.
8. Foreground falling petals, cloud wipe or sparkle, as desired.
9. Website UI overlay (HTML; never burned into video unless making a design mockup).

### Actual compositing details from render scripts

- Walk sprite sheet: 4 distinct poses.
- Reach sprite sheet: 4 distinct poses.
- Wave sprite sheet: 3 poses, often played in the order 0,1,2,1.
- Front-facing walking sprite sheet: 4 poses for exit / return.
- Smoothstep easing formula: `u*u*(3-2*u)` after clamping u to 0..1.
- The open-door image was composited only into a localized mask with a feathered edge.
- For the wooden leaf, the original script cropped the door and compressed its horizontal width toward the right hinge to approximate 3D opening. This is a perspective trick, not a physical rotation in 3D space.
- A doorway aperture mask limited visibility of the character when behind the door. This prevents the mascot from incorrectly appearing in front of the closed leaf.
- The character's x/y location and height were interpolated. Contact shadows were blurred and grounded at the feet.
- Early one-time intro used a dynamic camera zoom and a cloud wipe toward cream; later versions used a fixed crop / camera and a loop.
- Local wind effects were generated using small vegetation-only patches, color selection, feathering and sinusoidal affine movement. The whole background was kept steady.
- Some loop scripts prepared 300 frames at 30 fps (10 seconds), or 360 frames (12 seconds). They asserted equality of first and last uncompressed RGB frames before FFmpeg encoding. Encoded frames may differ slightly due to compression.
- Early intro clips used 150 frames at 30 fps (5 seconds); do not assume all source files are 5-second seamless loops.

### Direction / character placement decisions

- Keki near the door waves toward the viewer.
- Sleeping Keki should stay near the base of the large tree, doing a breathing motion.
- Two Kekis near the fence watch the sea, one points and the other responds, rather than two merely playing.
- Background Kekis are visually smaller, suggesting depth. Avoid oversized foreground clones in distant locations.
- Mobile portrait and tablet artwork variants recompose the scene; a center-cropped desktop image can hide the characters or door.
- The website hero typography sits in the quieter left sky/sea area, not over the waving or sleeping mascot.

### Jelly slide phase

Earlier concept: translucent pink enchanted glass / gummy slide with Sakura accents. One Keki slides while holding a rose-gold phone, looks at the screen, poses and takes a selfie. Use distinct arm and facial cels plus a stationary slide or a separate path. Later, the second section evolved into two seated Kekis taking a selfie with photo strips behind them.

## 7. Landing page and supporting pages

The user has iterated on the hero and subsequent sections in their own local project at localhost:5173. We produced visual assets and a standalone destination-page prototype, but do not claim the full production app or all routes are deployed.

### 7.1 Homepage hero

**Visual:** Full bleed Sakura coastline with original Keki family, large tree, door, sea and fence. Use a localized left-side burgundy/black gradient only behind copy, allowing the background to remain visible on the right. Avoid darkening everything unnecessarily.

**Copy in the screenshot:**

> Little moments.  
> *big memories.*
>
> Your photobooth, made for family, friends, and the ones you love.

Primary CTA: **Start the photobooth**. Secondary: **View the gallery**. Header: small `kike. photobooth` wordmark, Home, How it works. Add a Gallery route if helpful. Use the actual punctuation and capitalization already chosen on the site; heading was also shown with a comma instead of a period in early iterations.

### 7.2 Selfie feature section

**Copy:**

> Strike a pose.  
> *Keep the moment.*
>
> For best friends, dates, and the days you simply want to remember.

Compact feature row: Choose a frame | Take a photo | Save your strip. Primary CTA and How it works secondary link.

**Composition:** image on the left, copy on the right. Two seated Kekis taking a selfie, two ivory photo strips behind them. Cream Sakura backdrop, soft corner flowers, no extra badges or unnecessary text. Where the photo strip is difficult to place independently, bake it into the transparent character composition while keeping the entire composition separate from background and HTML.

Assets: `Keki_Duo_Polaroid_Animated.webp`, lighter `Keki_Duo_Polaroid_Web.webp`, `Keki_Duo_Selfie_Animated.webp`, `keki-sakura-background.webp`.

### 7.3 How it works — The Memory Trail

**Copy:**

> Three little steps.  
> *One unforgettable memory.*

Use a connected Sakura landscape rather than three unrelated generic cards. Three stations placed along a winding trail under Sakura arches.

| Station | Asset / visual | Functional purpose |
|---|---|---|
| Choose your frame | Two Kekis with blank frame samples | Select layout and theme |
| Capture your smiles | Two Kekis and a camera on a tripod | Camera permission, pose, countdown and shots |
| Make it yours | Keki with tablet and stylus | Customize, save, download, share |

Possible detailed interaction: scroll-reveal, highlight each station, mascot's hand points to a frame, camera shutter flashes while poses change, stylus edits a strip. Current screenshot presents all three stations horizontally. On mobile stack the stations vertically with a trail motif and generous text spacing.

Assets: `Memory_Trail_Background.webp`, `Memory_Trail_01_Choose_Frame.webp`, `Memory_Trail_02_Capture.webp`, `Memory_Trail_03_Customize.webp`, `Memory_Trail_Design_Preview.webp`.

### 7.4 Gallery showcase section (homepage preview)

A curated preview of sample photobooth strips on a soft minimal background. Do not confuse this with the private user gallery. Our first draft featured Sakura coast scenery; the user preferred the previous cream/pink minimal background instead. Use that visual direction.

Themes: Classic Cream, Sakura Pink, Matcha Garden, Ocean Breeze. Two mascot variants: standing/hanging photo, and seated/excited. Use those as art accents, not a replacement for the actual photo preview.

Assets: `Gallery_Strip_*.webp`, `Gallery_Sakura_Background.webp`, `Gallery_Keki_Hanging_Animated.webp`, `Gallery_Keki_Seated_Animated.webp`.

### 7.5 Final CTA

Visual concept: two original Kekis near a little photobooth in a Sakura garden. Use same landscape painting style as Memory Trail, but ensure the text remains readable. Invite the user to start the experience once they understand the flow. Hero or final CTA should have one clear dominant action. Example headline (suggested): **Ready to make a memory?** CTA: **Start the photobooth**.

Assets: `Final_CTA_Sakura_Background.webp`, `Final_CTA_Keki_Photobooth_Animated.webp`, static poster.

### 7.6 Footer — Keki family

User requirement: a family of Kekis at the bottom, all with different appearances/expressions, each doing something different. User explicitly rejected animations where only the whole family image moves.

Recommended individual action plan: parent waves; another hugs child; little Keki giggles/claps; one sleeps; one holds a photo or plays. Let characters move independently if possible, with non-identical timing. Footer links: Home, How it works, Gallery, Support, Privacy, Contact. Have links go to actual destinations. Avoid cluttering the artwork with long generated text.

Versions: `Footer_Keki_Family.webp`, `Footer_Keki_Family_Animated.webp`, `Footer_Keki_Family_Character_Animation.webp`, `Footer_Keki_Family_Real_Gestures.webp`. Prefer the gesture-oriented revision. Verify visual continuity and actual actions before using; filename alone is not proof of smooth articulated motion.

### 7.7 Destination Gallery page

Layout seen in the latest screenshot:
- Header brand and navigation with active Gallery highlight.
- Heading left: **Little moments.** / *Made to keep.*
- Supporting text: Find a frame for your next favorite memory.
- Hero right: Keki holding a bowed photostrip, waves, points, winks and laughs.
- Tabs: Frame showcase / Your memories.
- Category filters: All frames, Classic, Sakura, Nature. Consider adding Ocean or grouping Ocean Breeze under Nature explicitly.
- Four frame charms below, consistent height and spacing. Frame names as HTML text beneath.
- Footer with brand and links.
- Cream Sakura background with subtle corners.
- Private Your memories tab should show empty/login state as appropriate, not fake sample user photos.

Latest asset pack detailed in section 8.

### 7.8 Privacy page

**Reference copy:** Your moments. / *Your privacy.*  
Supporting text: Understand your camera, photos and sharing choices.

Visual: Keki hugging a rosy shield with a heart, eyes and arms changing pose. Cream pastel backdrop and restrained blossoms. Side table of contents: camera access, photo storage, sharing and visibility, user choices, contact. Main content separated by light dividers.

**Important:** Policy copy must match the real data architecture. A local-only sample cannot promise no server uploads if the production app later enables account storage or public share links. Verify actual behavior before publishing. This guide documents a design, not approved legal policy.

Assets: `Privacy_Keki_Shield_Animated.webp`, `Privacy_Keki_Shield_Poster.webp`, `Privacy_Sakura_Background.webp`.

### 7.9 Contact page

**Reference copy:** Let's talk. / *We're here to help.*  
Have a question or a little suggestion?

Visual: two Kekis, one holds a sealed Sakura envelope, second waves or reacts. Underneath: Get in touch form with name, email, topic and message. Supporting card: small vintage pink photobooth with Keki near it, link to Support.

The standalone frontend validates a message draft and supports copying/downloading and optionally opening a mailto draft after configuring a real email. It is not a backend send service. Production must add real message submission and status/error handling if needed.

Assets: `Contact_Keki_Duo_Animated.webp`, `Contact_Keki_Duo_Poster.webp`, `Contact_Support_Booth_Animated.webp`, `Contact_Support_Booth_Poster.webp`, `Contact_Sakura_Background.webp`.

### 7.10 Support page

A searchable FAQ with accessible expandable answers, a small cheerful mascot illustration and clear link to Contact. Example groups: Getting started, Camera & permissions, Frames & editing, Saving & sharing, Account access. Do not imply a support channel exists unless configured.

---

## 8. Latest Gallery showcase asset pack

Created pack: `Kike_Gallery_Showcase_Assets.zip` (11 WebP files, about 1.09 MB total compressed at delivery).

| Asset | Size | Motion |
|---|---|---|
| Gallery_Hero_Keki_Animated.webp | 680×580 | 7 displayed frames, 4.75 s, infinite loop |
| Gallery_Hero_Keki_Poster.webp | 680×580 | Static |
| Gallery_Frame_Classic_Cream.webp | 420×760 | Static |
| Gallery_Frame_Classic_Cream_Animated.webp | 420×760 | 6 displayed frames, 4.25 s |
| Gallery_Frame_Sakura_Pink.webp | 420×760 | Static |
| Gallery_Frame_Sakura_Pink_Animated.webp | 420×760 | 6 displayed frames, 4.25 s |
| Gallery_Frame_Matcha_Garden.webp | 420×760 | Static |
| Gallery_Frame_Matcha_Garden_Animated.webp | 420×760 | 6 displayed frames, 4.25 s |
| Gallery_Frame_Ocean_Breeze.webp | 420×760 | Static |
| Gallery_Frame_Ocean_Breeze_Animated.webp | 420×760 | 6 displayed frames, 4.25 s |
| Gallery_Showcase_Sakura_Background.webp | 1920×1080 | Static opaque background |

### Hero animation procedure

1. Generate a 2×2 transparent pose sheet of standing Keki holding the same four-photo souvenir strip with rose satin bow.
2. Pose A = smile and hug strip; B = open eyes and wave; C = wink and point; D = laugh and hug.
3. Separate cells and align to common transparent canvas.
4. Play order `[A, B, C, B, C, D, A]` with durations `[900,650,750,500,650,850,450]` milliseconds.
5. Export WebP at quality 87, loop 0, using Pillow. Static poster uses best initial pose.

### Animated photo-strip procedure (not continuous footage)

1. Generate four complete strips in one atlas; each strip has 4 distinct duo portrait poses.
2. Crop and export each charm separately, keeping the bow/frame fixed.
3. Extract the first three interior photo rectangles; preserve an inset around the rounded border.
4. Replace the photo area with other genuine pose cels from the same strip, resizing to its rectangle and feathering the patch edge lightly.
5. The fourth photo stays static to preserve heart and decorative border elements.
6. Export six-frame sequences with durations `[1000,550,700,800,700,500]` ms.
7. Keep separate static versions for gallery cards/downloads. Use animated ones as optional previews.

This animation changes poses inside the first three photo slots; it is not a recorded live video of the pair or a full 3D animation. A small stop-motion effect is expected. To make smoother individual hand/eye motion within one panel, generate additional consistent intermediate cels of that particular portrait rather than cycling existing still photos.

### Standing and sitting Keki previous revisions

- `Gallery_Keki_Hanging_Animated.webp`: verified 560×740, 11 displayed frames, 5.44 s, about 500 KB. Waves and poses.
- `Gallery_Keki_Seated_Animated.webp`: verified 560×740, 13 displayed frames, 5.40 s, about 605 KB. Laughs, hand movements, winks/cheek gestures.

Both were generated from an 8-pose sheet (4 standing poses, 4 seated poses), cropped, registered on uniform transparent canvases and exported to looping WebP.

---

## 9. Gesture recipes for future assets

Specific actions are easier for image models and animators to reproduce than vague instructions to make Keki move. Use these as storyboards. They are reusable proposed sequences, not claims that every delivered WebP contains every listed frame.

| Gesture | Recommended cel sequence | Additional effect |
|---|---|---|
| Wave | arm down → raised near cheek → raised outward → near cheek → down | optional tiny sparkle |
| Selfie | look at phone → lift phone/pose → wink → flash → look at screen | one short shutter pulse |
| Laugh | smile → open happy mouth/curved eyes → hands move near cheeks → relax | gentle secondary squash |
| Sleeping | eyes closed, slight inhale → exhale → tiny ear-less head capsule settle | small Z accents optional |
| Pointing at sea | turn toward sea → raise pointing arm → partner turns head → smile | static scenery, falling petals |
| Clap | hands apart → closer → touch → apart | tiny emphasis lines |
| Holding envelope | hold near belly → lift toward viewer → tilt head → smile | Sakura seal glint |
| Shield / privacy | hold shield → lift it slightly → wink → cuddle shield | heart shine |
| Choosing frame | look at samples → point/touch one frame → exchange smile | selection highlight |
| Camera/group photo | settle → countdown poses → shutter → smile | camera flash independent |
| Editor | lift stylus → touch tablet → new sticker appears → smile | sticker pop |
| Gallery hero | hold strip → wave → point → wink → hug strip | optional subtle petals |
| Footer family | separate wave, sleep, hug, clap, show strip | offset phases, avoid synchronized slide |

Animation should be purposeful. If both Kekis perform separate activities, generate their sprites separately with identical viewpoint/lighting, then composite into a shared canvas. If they hold hands or share the same prop, paired pose images may be safer to maintain contact.

---

## 10. Reusable technical recipes

### 10.1 Environment

A practical local asset-production setup: Python + Pillow + NumPy + SciPy (optional component masks), FFmpeg for video/GIF encoding, VS Code, Vite for frontend. These are the tools / classes used in verified local scripts. The examples below are reusable simplified recipes; adapt to actual image size and sheet grid. Validate new outputs.

```bash
python -m pip install Pillow numpy scipy
ffmpeg -version
```

Install FFmpeg separately if missing; use a trusted installer appropriate to your OS. On Windows you can also use `py -m pip` if `python` is not on PATH.

### 10.2 Transparent sprite sheet → Animated WebP

Save example as `make_sprite_animation.py`. This uses an existing generated PNG atlas, not image generation itself. It preserves alpha and performs no facial synthesis.

```python
from pathlib import Path
from PIL import Image

ATLAS = Path("keki_pose_atlas.png")
OUT = Path("keki_animated.webp")
POSTER = Path("keki_poster.webp")
COLS, ROWS = 2, 2
CANVAS = (680, 580)
MARGIN = 24
POSE_ORDER = [0, 1, 2, 1, 2, 3, 0]
DURATIONS = [900, 650, 750, 500, 650, 850, 450]

sheet = Image.open(ATLAS).convert("RGBA")
w, h = sheet.size
cells = []
for i in range(COLS * ROWS):
    col, row = i % COLS, i // COLS
    box = (col*w//COLS, row*h//ROWS,
           (col+1)*w//COLS, (row+1)*h//ROWS)
    cell = sheet.crop(box)
    alpha = cell.getchannel("A")
    bbox = alpha.point(lambda a: 255 if a > 24 else 0).getbbox()
    if not bbox:
        raise ValueError(f"Empty pose {i}")
    # Expand a little for low-alpha antialiasing.
    x0, y0, x1, y1 = bbox
    bbox = (max(0,x0-4), max(0,y0-4),
            min(cell.width,x1+4), min(cell.height,y1+4))
    cells.append(cell.crop(bbox))

# Common scale protects relative sprite proportions, assuming comparable
# source sizes. For a more precise animation, annotate a body/feet anchor
# per pose and align those instead of auto-centered silhouette bounds.
scale = min((CANVAS[0]-2*MARGIN)/max(c.width for c in cells),
            (CANVAS[1]-2*MARGIN)/max(c.height for c in cells))
scale = min(1.0, scale)
poses = []
for cell in cells:
    new_size = (max(1,round(cell.width*scale)),
                max(1,round(cell.height*scale)))
    cell = cell.resize(new_size, Image.Resampling.LANCZOS)
    canvas = Image.new("RGBA", CANVAS, (0,0,0,0))
    x = (CANVAS[0]-cell.width)//2
    y = CANVAS[1]-MARGIN-cell.height
    canvas.alpha_composite(cell, (x,y))
    poses.append(canvas)

frames = [poses[i] for i in POSE_ORDER]
assert len(frames) == len(DURATIONS)
frames[0].save(POSTER, "WEBP", quality=92, method=6)
frames[0].save(OUT, "WEBP", save_all=True,
               append_images=frames[1:],
               duration=DURATIONS, loop=0,
               quality=87, method=5)

# Validate decoded result; identical adjacent frames may be coalesced.
with Image.open(OUT) as exported:
    print("Size:", exported.size, "Frames:", exported.n_frames)
    print("Loop:", exported.info.get("loop"))
    total_ms = 0
    for i in range(exported.n_frames):
        exported.seek(i)
        exported.load()
        total_ms += exported.info.get("duration", 0)
        assert exported.convert("RGBA").getpixel((0,0))[3] == 0
    print("Duration:", total_ms, "ms")
```

Actual atlas cleanup may use `scipy.ndimage.label`, `binary_dilation`, and an alpha threshold. Never delete a separate valid antenna/prop simply because it's disconnected. Compare to the original artwork first. If the source is RGB with a black background, converting to RGBA alone does not remove the background; request true alpha during image generation.

### 10.3 Timeline interpolation for a 2.5D scene

```python
def smoothstep(t):
    t = max(0, min(1, t))
    return t * t * (3 - 2 * t)

def lerp(a, b, t):
    return a + (b - a) * t

# t normalized between 0 and 1 for a path segment
u = smoothstep(t)
x = lerp(start_x, end_x, u)
y = lerp(start_y, end_y, u)
height = lerp(start_height, end_height, u)
pose_index = int(elapsed_seconds * 6) % len(walk_poses)
# Render the selected walk pose over the background at (x,y);
# use y as the grounded foot anchor and scale based on height.
```

### 10.4 Export cinematic MP4 from image sequence

```bash
ffmpeg -framerate 30 -i frames/frame_%04d.png -c:v libx264 -preset medium -crf 18 -pix_fmt yuv420p -movflags +faststart -an keki_scene.mp4
```

Actual scripts often piped raw RGB frames directly to FFmpeg, with `-f rawvideo -pix_fmt rgb24 -s 1920x1080 -r 30 -i -`, H.264 encoding and CRF 14 or 19 depending on version. The above example assumes numbered image files. MP4 in common H.264 website format has no alpha; composite onto your background before encoding. Use animated WebP for transparency.

Optional smaller web version:

```bash
ffmpeg -i keki_scene.mp4 -vf "scale=1280:-2" -c:v libx264 -preset medium -crf 24 -pix_fmt yuv420p -movflags +faststart -an keki_scene_web.mp4
```

### 10.5 Convert video to GIF

```bash
ffmpeg -i keki_scene.mp4 -vf "fps=15,scale=960:-1:flags=lanczos,palettegen" palette.png
ffmpeg -i keki_scene.mp4 -i palette.png -lavfi "fps=15,scale=960:-1:flags=lanczos[x];[x][1:v]paletteuse" -loop 0 keki_scene.gif
```

A GIF made from RGB video is opaque. For transparent character animations, prefer the original RGBA pose sheet and animated WebP. GIF allows limited colors and binary transparency.

### 10.6 Export still background

```python
from PIL import Image, ImageOps
im = Image.open("sakura_background.png").convert("RGB")
im = ImageOps.fit(im, (1920,1080), Image.Resampling.LANCZOS)
im.save("sakura_background.webp", quality=88, method=6)
```

The latest generated background was 1672×941 and was upsampled to 1920×1080. A 1920×1080 export does not guarantee native 1080p generated detail. Prefer natively large source artwork when available.

## 11. Frontend integration (Vite / React / HTML)

### Suggested structure

```text
your-vite-project/
  public/
    assets/
      backgrounds/
      characters/
      frames/
      videos/
    keki-pages/                 # optional static destination prototype
  src/
    components/
      Hero.jsx
      SelfieFeature.jsx
      MemoryTrail.jsx
      GalleryShowcase.jsx
      FinalCTA.jsx
      Footer.jsx
      AnimatedMascot.jsx
    pages/
      Gallery.jsx
      Support.jsx
      Privacy.jsx
      Contact.jsx
      Login.jsx
      Booth.jsx
      Editor.jsx
      Share.jsx
    styles/
      tokens.css
      landing.css
  package.json
```

This is a suggested structure, not confirmed existing files in your local app.

### Static <img> auto-animation

```html
<picture>
  <source media="(prefers-reduced-motion: reduce)"
          srcset="/assets/characters/Gallery_Hero_Keki_Poster.webp">
  <img src="/assets/characters/Gallery_Hero_Keki_Animated.webp"
       alt="Keki smiling while holding a photobooth souvenir strip"
       width="680" height="580" decoding="async">
</picture>
```

A valid animated WebP plays inherently as an image. It doesn't need GSAP, JS image rotation, or an embedded video player. The browser may display or play it differently from a chat preview, which can show only its first frame. For explicit pause/play or timeline control, use individually loaded sprites or suitable video/canvas implementation; simply animating CSS will not stop an embedded animated WebP.

### Responsive editorial section layout

```css
:root {
  --cream: #fff5e9;
  --ink: #49172a;
  --rose: #b83857;
  --muted: #76535b;
  --serif: Georgia, "Times New Roman", serif;
  --sans: system-ui, -apple-system, "Segoe UI", sans-serif;
}
.showcase {
  background: var(--cream) url("/assets/backgrounds/Gallery_Showcase_Sakura_Background.webp") center / cover no-repeat;
  color: var(--ink);
  padding: clamp(3rem, 7vw, 7rem) clamp(1.25rem, 6vw, 6rem);
}
.showcase-inner {
  width: min(100%, 1240px);
  margin-inline: auto;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(1.5rem, 5vw, 5rem);
}
.showcase h2 {
  font-family: var(--serif);
  font-size: clamp(2.5rem, 5vw, 5rem);
  line-height: 1.05;
  letter-spacing: -.035em;
  margin: 0;
}
.showcase h2 em { color: var(--rose); }
.showcase p { font-family: var(--sans); color: var(--muted); }
.showcase img { max-width: 100%; height: auto; display: block; }
.frame-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0,1fr));
  gap: clamp(.75rem, 2vw, 2rem);
  max-width: 1100px;
  margin-inline: auto;
}
.frame-grid img {
  width: 100%;
  height: auto;
  aspect-ratio: 420 / 760;
  object-fit: contain;
}
@media (max-width: 850px) {
  .showcase-inner, .frame-grid { grid-template-columns: repeat(2,minmax(0,1fr)); }
}
@media (max-width: 560px) {
  .showcase-inner { grid-template-columns: 1fr; }
  .showcase h2 { font-size: clamp(2rem, 9vw, 3.5rem); }
}
@media (prefers-reduced-motion: reduce) {
  .showcase *, .frame-grid * { animation: none; transition: none; }
}
```

Note: CSS reduced-motion disables CSS animation only; use static image source replacement, as in the picture component, for embedded animated WebP.

### React hover/focus/tap animation example

Keep static photo frame thumbnails by default; allow the preview to animate when activated. This keeps the gallery calmer and lets a mobile user participate without mouse hover.

```jsx
import { useEffect, useState } from "react";

function FramePreview({ name, still, animated }) {
  const [hovering, setHovering] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [reduceMotion, setReduceMotion] = useState(true);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduceMotion(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);

  const showMotion = !reduceMotion && (hovering || playing);

  return (
    <figure>
      <button
        type="button"
        aria-label={`Toggle animation for ${name}`}
        aria-pressed={playing}
        disabled={reduceMotion}
        onPointerEnter={(event) => {
          if (event.pointerType === "mouse") setHovering(true);
        }}
        onPointerLeave={() => setHovering(false)}
        onClick={() => setPlaying(value => !value)}
      >
        <img src={showMotion ? animated : still} alt={`${name} photostrip sample`}
             width="420" height="760" loading="lazy" />
      </button>
      <figcaption>{name}</figcaption>
    </figure>
  );
}
```

Use a separate actual frame-select button or link if clicking a card must choose a booth template. The above button toggles preview animation, not selected theme or camera functionality.

### Suggested GSAP enhancement (optional)

If you choose to use GSAP in the Vite project, install the package in your project as needed. Use it for reveal animations and independent layers rather than trying to fabricate gestures. Example pattern:

```jsx
import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

export function MemoryTrail({ children }) {
  const root = useRef(null);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from(".trail-station", {
        y: 25, opacity: 0, duration: .65, stagger: .15,
        ease: "power2.out",
        scrollTrigger: { trigger: root.current, start: "top 80%", once: true }
      });
    }, root);
    return () => ctx.revert();
  }, []);
  return <section ref={root} id="how">{children}</section>;
}
```

Markup must give each real station the `trail-station` class. The WebP character handles its own gesture animation. This example is optional, not a statement that the original website actually uses GSAP.

### Video hero

```html
<video class="hero-video" autoplay muted loop playsinline
       poster="/assets/backgrounds/sakura_poster.webp"
       aria-hidden="true">
  <source src="/assets/videos/Keki_Static_Coastline_1080p_Loop.mp4"
          type="video/mp4">
</video>
```

Use object-fit: cover; maintain safe crop positions. Autoplay depends on browser policy; muted inline playback is the intended background behavior. Provide a pause control or static alternative for users who prefer reduced motion. For a one-time intro remove loop and ensure the final frame or subsequent section transition matches the intended UI.

### Existing standalone page package (actual delivered prototype)

`Keki_Photobooth_Destination_Pages.zip` includes a `public/keki-pages/` directory with preview.html, gallery.html, support.html, privacy.html, contact.html, styles.css, script.js, config.js, and assets.

To integrate:
1. Copy the entire `public/keki-pages` directory into the existing Vite public directory.
2. Update the four footer anchors to `/keki-pages/gallery.html`, `/keki-pages/support.html`, `/keki-pages/privacy.html`, and `/keki-pages/contact.html`.
3. Run the project normally, e.g. `npm run dev`.
4. Verify navigation, current base path, and return/booth CTA. The prototype points Home to `/` and Start the photobooth to `/#booth`; update if routing changes.
5. Replace old artwork in that prototype with the latest asset pack or port styles/markup to React if desired.

What the prototype had: Gallery sample browsing/filtering, preview/download; Support search and expandable FAQs; Privacy draft with section navigation; Contact validation, draft copy/download and optional mailto; responsive header/footer. It did not include production authentication, cloud gallery, camera or real contact backend. Do not confuse the prototype with the user's actual local site.

---

## 12. Responsive design, accessibility and performance

### Layout and background sizes

| Target | Starting asset design size | Layout recommendation |
|---|---|---|
| Desktop | 1920×1080 or larger | Landscape, left copy / right artwork in hero, 4-column gallery |
| Tablet landscape | 1920×1080 or appropriate 4:3 | Keep Keki and door in safe area, 2–4 columns depending on width |
| Tablet portrait | 1536×2048 suggested | Recompose the scenery, stack copy and illustration if needed |
| Phone portrait | 1080×1920 suggested | Intentional vertical composition, 2-column frame grid or single on narrow screens |

The actual phone/tablet variants are named in the asset inventory and may differ from suggested dimensions. Prefer new compositions over cutting out essential character details. Design for viewport width, not a specific device brand. Test at roughly 360, 390, 768, 1024, 1440 and 1920 px. Font sizes and padding should use sensible clamp/min/max values.

### Check every layout

- Heading, CTA and text contrast are adequate over artwork; apply localized gradient/scrim instead of covering the entire scene.
- Top navigation and footer links work; no fake destinations.
- Long labels, FAQ, errors and translations wrap without clipping.
- Buttons have proper keyboard focus, names, and sufficient target sizes.
- Photos have descriptive alt text where meaningful. Decorative petals/backgrounds can be hidden from screen readers.
- Offer a static poster or pause control for autoplay. No rapid strobing/shutter flashing. Respect reduced motion.
- Empty and error/loading states exist. Your memories should be separate from the sample showcase.
- Form labels remain visible, input fields are keyboard usable, validation feedback is clear.

### Performance targets (recommendations, not hard system limits)

- Typical optimized standalone mascot WebP: around 200–700 KB when visual quality allows.
- Static background: ideally around 60–350 KB for many cream/pastel pages; richer painted scenes may be larger.
- Latest Gallery hero ~290 KB; animated strips roughly 110–125 KB each. Latest desktop background ~63 KB.
- A complex family or cinematic animated WebP can be several MB. Use static posters, responsive alternatives, and load when appropriate.
- Lazy-load below-the-fold static gallery art; don't lazy-load a critical hero if it delays first view.
- Hero video has a poster; optimize full HD videos separately and consider low-bandwidth/mobile variants.
- Provide width/height attributes to reserve space.
- Watch total transfer size, decoded memory, CPU and battery; test actual target mobile device.
- Don't use enormous transparent GIFs or base64 images unnecessarily.
- Avoid many looping mascot animations competing for attention. On cards, use static default and intentional animation preview where appropriate.

### Quality assurance checklist

- [ ] Frame atlas cell boundaries correct.
- [ ] Same character identity across all poses.
- [ ] No broken arms/feet, new faces, or clipped floating capsule.
- [ ] Props retain shape and stay in intended hand.
- [ ] Real hand/eye/mouth changes, not only movement of full image.
- [ ] Stable ground/body anchor, no teleporting between poses.
- [ ] Transparent background: no black/white rectangle or stray alpha fragments.
- [ ] Photos change only within frames; ribbon/border stays still.
- [ ] Continuous scene has valid layer order and door occlusion.
- [ ] Loop transition natural; start and end are compatible.
- [ ] Export opens, has expected dimensions/duration/size and motion.
- [ ] Static poster available and reduced motion works.
- [ ] Responsive UI checked on desktop/tablet/mobile.
- [ ] Real links and actual product workflow verified.

---

## 13. Asset naming and inventory

### Naming convention

Use descriptive, stable filenames: `Page_Subject_Action_Animated.webp`, `Page_Subject_Poster.webp`, `Page_Theme_Background.webp`. Keep the source atlas separate from the final sprite, and store the animation file plus poster. Add version labels rather than overwriting accepted art inadvertently.

### Existing asset groups

- Expression pack: `Kike_Transparent_Assets.zip`.
- Cinematic door/intro clips and GIF variants: `Keki_Through_the_Magical_Door.mp4`, `Keki_Web_Intro.mp4`, `Keki_Pink_Clouds_Full_HD.mp4`, `Keki_Pink_Clouds_Web.mp4`, `Keki_Gentle_Walk.gif`, `Keki_Gentle_Walk_Web.gif`, `Keki_Close_Door_Pink_Clouds.gif`, `Keki_Door_Handle.gif`, `Keki_Full_Screen_Sakura.gif`, `Keki_Wave_Goodbye.gif`, `Keki_Wave_Goodbye_Sakura_Final.gif`.
- Static camera/wind: `Keki_Static_Coastline_1080p_Loop.mp4`, `Keki_Magical_Door_Enter_Exit_Loop.mp4`, `Keki_Front_Facing_Exit_Loop.mp4`, `Keki_Greeting_Windy_Sakura_Loop.mp4`, `Keki_Localized_Gentle_Breeze_Loop.mp4`, `Keki_Strong_Sakura_Wind_Loop.mp4`.
- Sakura inhabited landscape: `Keki_Sakura_Playtime.webp`, `Keki_Sakura_Playtime_1080p.mp4`, `Keki_Sakura_Village.webp`, `Keki_Sakura_Village_1080p.mp4`, `Keki_Sakura_Seaside_1080p.webp`, tablet and phone versions.
- Selfie slide: `keki-selfie-slide.webp`, `keki-selfie-animated.webp`, `keki-selfie-animated.gif`.
- Selfie feature, How it works, gallery, final CTA, footer, Privacy and Contact assets as listed in sections 7 and 8.
- Destination pages prototype: `Keki_Photobooth_Destination_Pages.zip`.
- Latest Gallery production assets: `Kike_Gallery_Showcase_Assets.zip`.

### Original local script names (for audit/reference)

`render_keki.py`, `render_keki_pink.py`, `render_keki_walk.py`, `render_keki_closed.py`, `render_keki_handle.py`, `render_keki_sakura.py`, `render_keki_wave.py`, `render_keki_static_loop.py`, `render_keki_door_loop.py`, `render_keki_front_loop.py`, `render_keki_wind_loop.py`, `render_keki_local_breeze.py`, `render_keki_strong_breeze.py`.

These names are recorded because the scripts existed in the production workspace. The scripts themselves depend on source images and are not bundled in this Markdown. Section 10 provides portable example code.

---

## 14. Development roadmap

Based on the user's prioritized design doc discussion:

### Landing and static destinations
- [x] Hero visual direction and assets
- [x] Selfie/pose feature section visual direction and assets
- [x] How It Works visual direction and asset set
- [x] Gallery showcase assets and revised dedicated gallery art
- [x] Final CTA concept and asset set
- [x] Footer family visual and animation revisions
- [x] Gallery / Support / Privacy / Contact standalone prototype and page art

These checked items mean the **design or asset deliverable** was made or discussed as completed. They do not confirm the user's live site has fully integrated every item.

### Main functional flow (pending verification / implementation)
1. **Login / sign-up:** originally planned for two authorized users, email and password, secure sessions and access control. Clarify registration/invitation permissions.
2. **Booth:** live camera with permission, 1–4 shots, countdown, pose guide, adjustable timer, retry and cancellation.
3. **Editor:** frames, filters, stickers, text/caption, drawing, export; handle missing photo session.
4. **Private Gallery:** authenticated access to saved strips, download / deliberate sharing, deletion if supported, empty/loading/error states.
5. **Public Share View:** only explicitly shared strips, viewable without account through properly governed share links; protect private gallery.
6. **Real Contact integration:** only if desired, configure a verified address or secure backend.
7. **Privacy and help content:** align to actual storage and sharing behavior; don't publish draft promises unverified.

Possible data flow:

```text
Homepage → Start photobooth → Authenticate (when gated)
→ Choose frame → Camera permission → Capture shots
→ Edit strip → Save to private gallery → Download
                                  └→ Explicit share → Public share view
```

Phase 2 concepts: timeline, occasions/themes, family album, birthday mode. Keep the core capture/save flow usable before adding many features.

---

## 15. Copy-paste instruction for future AI conversations

Attach this Markdown and the most accurate original image. Paste this message:

```text
You are helping me continue my original Kike Photobooth web project.
Read my attached KIKE_PHOTOBOOTH_MASTER_DESIGN_AND_ANIMATION_GUIDE.md
and my current screenshot first. Use the established Sakura world,
cream/rose visual theme, elegant editorial serif typography, and
the original glossy pink Keki mascot identity. Do not redesign
the brand or mascot without asking.

Task: [describe the new page, visual asset or functionality].

When I ask for animation, I do NOT want only CSS floating,
bouncing, shaking or rotating the complete image. I want actual
changes to the character's hands, eyes, mouth, poses, and props,
such as waving, clapping, taking selfies, looking at the phone,
laughing, pointing, sleeping, or showing photos.

Generate consistent transparent pose cels using the reference.
Keep camera, color, character identity, lighting, and proportions
stable. Use proper sprite atlas separation, alignment, timing,
alpha compositing, and looping. Animate the relevant character
and prop layers, not the whole background. Include a static
poster and animated WebP, plus separate background-only image
if a new background is needed. For full cinematic scenes, provide
a suitable loopable MP4 and a static poster. Prefer WebP on my
website for lightweight transparent mascot animations.

For a UI page: first show a polished visual composition; keep
text, buttons, tabs, filters and navigation editable in HTML/React.
Use the same brand typography and colors, avoid generic UI and
pointless decorative text, and make the design responsive for
desktop, tablet and phones. If a design uses a new feature, distinguish
mockup, prototype, and actual working functionality.

Before delivery, inspect the assets, check transparency, loop,
gesture changes, boundaries, dimensions, file sizes and filenames.
Give me the actual downloadable asset files individually or as
a ZIP, not just a prompt, if the tools can create them. Be honest
about any stop-motion or approximate effect and unverified functionality.
```

### Final rule to remember

**The result should look 3D, but the 2.5D animation should be built from intentional character poses and independent layers.** Image generation creates the art; sprite sequencing and compositing create the movement; CSS/GSAP optionally control how the assets appear in the website. The three tasks are related, but they are not interchangeable.

---

## Appendix A — Verified workspace asset inventory

The following inventory is generated from the image/video/ZIP files available in the production workspace at the time of drafting. It groups final or named variants and skips temporary renders, intermediate sheets and generated-image UUIDs. Dimensions/durations are decoded metadata, not visual quality assessments. This document does not embed or re-upload all the listed art. The earlier saved assets may be retrieved by their exact filenames.

| File | Dimensions | Frames / duration | KB (decimal) |
|---|---|---|---:|
| `Contact_Keki_Duo_Animated.webp` | 920×520 | 21 frames / 6.00 s | 746 |
| `Contact_Keki_Duo_Poster.webp` | 920×520 | Still | 63 |
| `Contact_Sakura_Background.webp` | 1920×1080 | Still | 30 |
| `Contact_Support_Booth_Animated.webp` | 700×700 | 11 frames / 6.00 s | 267 |
| `Contact_Support_Booth_Poster.webp` | 700×700 | Still | 74 |
| `Final_CTA_Keki_Photobooth_Animated.webp` | 576×624 | 72 frames / 4.80 s | 1854 |
| `Final_CTA_Keki_Photobooth_Poster.webp` | 576×624 | Still | 82 |
| `Final_CTA_Sakura_Background.webp` | 1920×1080 | Still | 269 |
| `Footer_Keki_Family.webp` | 1800×600 | Still | 209 |
| `Footer_Keki_Family_Animated.webp` | 1200×400 | 60 frames / 5.00 s | 5485 |
| `Footer_Keki_Family_Character_Animation.webp` | 1200×400 | 72 frames / 6.00 s | 5399 |
| `Footer_Keki_Family_Real_Gestures.webp` | 1500×400 | 49 frames / 6.00 s | 2760 |
| `Gallery_Frame_Classic_Cream.webp` | 420×760 | Still | 46 |
| `Gallery_Frame_Classic_Cream_Animated.webp` | 420×760 | 6 frames / 4.25 s | 110 |
| `Gallery_Frame_Matcha_Garden.webp` | 420×760 | Still | 53 |
| `Gallery_Frame_Matcha_Garden_Animated.webp` | 420×760 | 6 frames / 4.25 s | 121 |
| `Gallery_Frame_Ocean_Breeze.webp` | 420×760 | Still | 55 |
| `Gallery_Frame_Ocean_Breeze_Animated.webp` | 420×760 | 6 frames / 4.25 s | 125 |
| `Gallery_Frame_Sakura_Pink.webp` | 420×760 | Still | 54 |
| `Gallery_Frame_Sakura_Pink_Animated.webp` | 420×760 | 6 frames / 4.25 s | 124 |
| `Gallery_Hero_Keki_Animated.webp` | 680×580 | 7 frames / 4.75 s | 290 |
| `Gallery_Hero_Keki_Poster.webp` | 680×580 | Still | 45 |
| `Gallery_Keki_Hanging_Animated.webp` | 560×740 | 11 frames / 5.44 s | 500 |
| `Gallery_Keki_Hanging_Photo.webp` | 511×736 | Still | 59 |
| `Gallery_Keki_Seated.webp` | 523×707 | Still | 55 |
| `Gallery_Keki_Seated_Animated.webp` | 560×740 | 13 frames / 5.40 s | 605 |
| `Gallery_Sakura_Background.webp` | 1920×1080 | Still | 461 |
| `Gallery_Showcase_Sakura_Background.webp` | 1920×1080 | Still | 63 |
| `Gallery_Strip_Classic_Cream.webp` | 274×916 | Still | 49 |
| `Gallery_Strip_Matcha_Garden.webp` | 276×916 | Still | 56 |
| `Gallery_Strip_Ocean_Breeze.webp` | 276×916 | Still | 57 |
| `Gallery_Strip_Sakura_Pink.webp` | 273×916 | Still | 58 |
| `keki-sakura-background.webp` | 1672×941 | Still | 92 |
| `keki-selfie-animated.gif` | 840×473 | 100 frames / 5.00 s | 8777 |
| `keki-selfie-animated.webp` | 840×473 | 100 frames / 5.00 s | 2980 |
| `keki-selfie-slide.webp` | 1672×941 | Still | 206 |
| `Keki_Close_Door_Pink_Clouds.gif` | 480×270 | 75 frames / 5.00 s | 5306 |
| `Keki_Door_Handle.gif` | 640×360 | 75 frames / 5.00 s | 8913 |
| `Keki_Duo_Polaroid_Animated.webp` | 1100×760 | 100 frames / 5.00 s | 9045 |
| `Keki_Duo_Polaroid_Web.webp` | 820×566 | 75 frames / 5.00 s | 4878 |
| `Keki_Duo_Selfie_Animated.webp` | 900×650 | 100 frames / 5.00 s | 5198 |
| `Keki_Front_Facing_Exit_Loop.mp4` | 1920×1080 | 10.00 s / 30/1 fps (ratio) | 10702 |
| `Keki_Full_Screen_Sakura.gif` | 640×360 | 75 frames / 5.00 s | 8712 |
| `Keki_Gentle_Walk.gif` | 800×450 | 100 frames / 5.00 s | 22553 |
| `Keki_Gentle_Walk_Web.gif` | 480×270 | 75 frames / 5.00 s | 5356 |
| `Keki_Greeting_Windy_Sakura_Loop.mp4` | 1920×1080 | 12.00 s / 30/1 fps (ratio) | 24512 |
| `Keki_Localized_Gentle_Breeze_Loop.mp4` | 1920×1080 | 12.00 s / 30/1 fps (ratio) | 13531 |
| `Keki_Magical_Door_Enter_Exit_Loop.mp4` | 1920×1080 | 10.00 s / 30/1 fps (ratio) | 10694 |
| `Keki_Phone_Lite.webp` | 720×1280 | 45 frames / 6.00 s | 4136 |
| `Keki_Phone_Portrait.webp` | 1080×1920 | 90 frames / 6.00 s | 10454 |
| `Keki_Photobooth_Destination_Pages.zip` | — | ZIP package | 1370 |
| `Keki_Pink_Clouds_Full_HD.mp4` | 1920×1080 | 5.00 s / 30/1 fps (ratio) | 6867 |
| `Keki_Pink_Clouds_Web.mp4` | 1280×720 | 5.00 s / 30/1 fps (ratio) | 2377 |
| `Keki_Sakura_Playtime.webp` | 960×540 | 90 frames / 6.00 s | 4188 |
| `Keki_Sakura_Playtime_1080p.mp4` | 1920×1080 | 6.03 s / 30/1 fps (ratio) | 6883 |
| `Keki_Sakura_Seaside_1080p.webp` | 1920×1080 | 120 frames / 6.00 s | 11031 |
| `Keki_Sakura_Village.webp` | 960×540 | 90 frames / 6.00 s | 4250 |
| `Keki_Sakura_Village_1080p.mp4` | 1920×1080 | 6.03 s / 30/1 fps (ratio) | 6847 |
| `Keki_Static_Coastline_1080p_Loop.mp4` | 1920×1080 | 8.00 s / 30/1 fps (ratio) | 8459 |
| `Keki_Strong_Sakura_Wind_Loop.mp4` | 1920×1080 | 12.00 s / 30/1 fps (ratio) | 15278 |
| `Keki_Tablet_Landscape.webp` | 1440×1080 | 90 frames / 6.00 s | 7561 |
| `Keki_Tablet_Portrait.webp` | 1080×1440 | 90 frames / 6.00 s | 8347 |
| `Keki_Through_the_Magical_Door.mp4` | 1920×1080 | 5.00 s / 30/1 fps (ratio) | 6914 |
| `Keki_Wave_Goodbye.gif` | 640×360 | 75 frames / 5.00 s | 8798 |
| `Keki_Wave_Goodbye_Sakura_Final.gif` | 640×360 | 75 frames / 5.00 s | 9123 |
| `Keki_Web_Intro.mp4` | 1280×720 | 5.00 s / 30/1 fps (ratio) | 2364 |
| `kike_angry.webp` | 400×400 | Still | 51 |
| `kike_crying.webp` | 400×400 | Still | 61 |
| `kike_excited.webp` | 400×400 | Still | 56 |
| `Kike_Gallery_Showcase_Assets.zip` | — | ZIP package | 1087 |
| `kike_happy.webp` | 400×400 | Still | 55 |
| `kike_laughing.webp` | 400×400 | Still | 57 |
| `kike_love.webp` | 400×400 | Still | 53 |
| `kike_shy.webp` | 400×400 | Still | 44 |
| `kike_sleepy.webp` | 400×400 | Still | 57 |
| `kike_surprised.webp` | 400×400 | Still | 57 |
| `kike_thinking.webp` | 400×400 | Still | 58 |
| `Kike_Transparent_Assets.zip` | — | ZIP package | 549 |
| `Memory_Trail_01_Choose_Frame.webp` | 620×520 | 51 frames / 4.00 s | 1990 |
| `Memory_Trail_02_Capture.webp` | 620×520 | 51 frames / 4.00 s | 2063 |
| `Memory_Trail_03_Customize.webp` | 620×520 | 42 frames / 4.00 s | 1567 |
| `Memory_Trail_Background.webp` | 1920×1080 | Still | 342 |
| `Memory_Trail_Design_Preview.webp` | 1920×1080 | Still | 352 |
| `Privacy_Keki_Shield_Animated.webp` | 640×640 | 11 frames / 5.50 s | 439 |
| `Privacy_Keki_Shield_Poster.webp` | 640×640 | Still | 45 |
| `Privacy_Sakura_Background.webp` | 1920×1080 | Still | 46 |

_End of master guide._
