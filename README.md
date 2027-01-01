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

## Kit 01 — Habiter l’incertain / KitiFilm

Compose up to five of twelve monochrome fragments, then select an intention and reveal a 30-second cinematic film. The choreography uses a deterministic five-act timeline, camera framing, procedurally deformed textured sprites, procedural motion, nearest-fragment relationships, organic bridges and echoes, screen/multiply compositing, selective color, animated typography and particles. Three optional editable phrases accompany seven intentions. Intensity and audio reactivity are adjustable. Local audio imports are analyzed with Web Audio; video recording uses browser MediaRecorder where supported. No audio or composition is sent to a server. No runtime AI/API, image generation, clinical interpretation, camera or physical recognition. Morphing is a procedural visual approximation, not AI video. The professional and participant choose how to interpret the film, if at all.

Eleven grayscale PNGs were extracted from one generated photocopy sheet; the original eye and atlas are reused. `scripts/extract_kit.py` reproduces the cuts when supplied the original sheet.
