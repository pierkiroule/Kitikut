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
Deploy via GitHub Pages: Settings → Pages → Source: GitHub Actions. Workflow builds on main.

## KitiPack
`public/kiti/eye-001/` contains a transparent print PNG, Blink and Look PNG atlases with PixiJS frame metadata and kiti.json. The original user-provided 9-frame GIF is preserved in source/. To reproduce:
```sh
python -m pip install Pillow
python scripts/prepare_sprites.py source/eye-original.gif
```
Blink and Sleep reuse the original frames aligned by horizontal span and center. Look uses nine local pixel-warp variants of the first frame; Love and Cry use procedural overlays. This preserves the same photographic eye, but gaze deformation and overlay effects are prototype-quality. This lab does not yet include optical recognition, camera acquisition or printing layouts. Test PWA offline after first full load. Use controls or drag the sprite; click/tap the scene to move the Look target.
