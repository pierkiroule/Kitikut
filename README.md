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

## Kit 01 — Habiter l’incertain

The current UI is a digital-only rendering lab: select up to five of twelve monochrome Kitis, drag and transform the composition, paint directly on each fragment (clipped to the alpha silhouette) or on the background sheet, then switch to an intention-driven animation. The colored texture travels with its actor. Seven intentions vary procedural movement and effects; each actor can be pinned. The original eye uses the existing sprite atlases. Other behaviors are procedural approximations, not AI video. All artwork is bundled and local; there is no camera, scanner, clinical interpretation, or runtime AI.

The new eleven grayscale PNG cutouts are extracted from a single generated photocopy sheet. The original eye is reused. `scripts/extract_kit.py` reproduces the cuts when supplied that original sheet.
