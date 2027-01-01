# KitiKut Lab •°
Proof of concept for a tangible animated collage fragment. One photographic grayscale eye, five behaviors, independent instances. React, TypeScript, Vite, PixiJS 8. No runtime AI/API.

## Development
Node 22+.
```sh
npm ci
npm test
npm run dev
npm run build
npm run preview
```
Deploy the checked-in production build via Settings → Pages → Deploy from a branch → main → /docs. The optional GitHub Actions workflow can instead be run manually after switching the Pages source to GitHub Actions. To refresh the branch build, run npm run build and copy dist/ into docs/ (retain .nojekyll).

## KitiPack
`public/kiti/eye-001/` contains a transparent print PNG, Blink and Look PNG atlases with PixiJS frame metadata and kiti.json. The original user-provided 9-frame GIF is preserved in source/. To reproduce:
```sh
python -m pip install Pillow
python scripts/prepare_sprites.py source/eye-original.gif
```
Blink and Sleep reuse the original frames aligned by horizontal span and center. Look uses nine local pixel-warp variants of the first frame; Love and Cry use procedural overlays. This preserves the same photographic eye, but gaze deformation and overlay effects are prototype-quality. This lab does not yet include optical recognition, camera acquisition or printing layouts. Test PWA offline after first full load. Use controls or drag the sprite; click/tap the scene to move the Look target.

## Kit 01 — Habiter l’incertain / KitiDream

Compose up to five of twelve monochrome photographic fragments. The film preserves the original A4 geometry, exact relative positions, angles, scale and layering; it places the sheet within a vertical 9:16 frame. A common cinematic camera visits different details and returns to the intact composition. The original eye blinks within its fixed frame. Color is localized to manually curated masks for each fragment and propagates through Pigment Dust, mist, soft-focus, radial zoom textures, subtle light, film grain and prominent animated typography. Five selectable palettes (or automatic by intention), seven intentions and adjustable intensity. Includes local audio and audio reactivity; export uses MediaRecorder where supported. No runtime AI/API or additional image generation, no automatic clinical interpretation. Optical effects are procedural simulations; not physically accurate depth of field or generative video.

Eleven grayscale PNGs were extracted from one generated photocopy sheet; the original eye and atlas are reused. `scripts/extract_kit.py` reproduces the cuts when supplied the original sheet.
