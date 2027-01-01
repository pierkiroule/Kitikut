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

## KitiScope — répertoire adaptatif

Chaque Kiti dispose de trois comportements locaux (cinq pour l'œil). Les sept intentions définissent un enchaînement, et les associations spatiales peuvent déclencher une réponse (nuage → pousse, boussole → bateau, etc.). KitiScope permet aussi de vérifier chaque comportement indépendamment.

La pousse utilise les 16 images transparentes de l'atlas WebP (4 × 4, cellules 362 × 281), importé avec son GIF de prévisualisation. La position et la taille de référence restent celles du fragment imprimable ; un fondu relie sa photographie à l'atlas animé. L'œil utilise ses deux atlas existants. Les dix autres fragments disposent d'un GIF photographique dédié, empaqueté en atlas WebP avec une grille 3 × 3, transparence et ancrage communs. Chaque fragment conserve ses modes sémantiques : la vitesse et les effets associés varient, à partir de la même séquence de référence, sans modifier la composition. Le GIF autonome est disponible à côté de l'atlas (non précaché car non utilisé pendant la lecture). Le manifeste et les atlas sont précachés pour le hors connexion. Aucun modèle génératif n'est nécessaire au fonctionnement. Les transformations originales constituent un secours si un atlas ne peut pas être chargé.

Recréer un atlas à partir de son GIF de référence (ImageMagick 7) : `node scripts/pack-photo-atlas.mjs compass chemin/vers/compass.gif`.

## KitiDream — moteur de particules
Le champ de particules optiques utilise quatre empreintes procédurales de texture (pigment, halo, filament, scintillement) dans un seul atlas de 256 × 64 px. Deux couches de profondeur entourent les collages ; les fragments émettent des particules selon leur action et leurs relations spatiales. La vitesse, les courants et la dispersion dépendent de l'intention, les accents et le souffle suivent la palette et le signal sonore. Le temps du clip pilote la simulation sans état accumulé, donc le scrubbing et l'export restent cohérents. Le budget maximal varie de 72 à 144 particules selon la taille du rendu et le renderer ; les sprites sont réutilisés, sans bibliothèque ni média supplémentaire. La densité, la taille et l'opacité restent volontairement faibles, même à intensité maximale. L'intensité à zéro désactive le champ.

## KitiDream — émulsion vivante
Les halos de chaque fragment sont calculés à partir de la transparence de la photographie et de chaque image active de son atlas. Un petit champ de distance mis en cache produit un voile de pigment diffus, un liseré irrégulier couleur papier et des grains qui quittent le contour selon ses normales. Les fragments restent reconnaissables : leur cœur ne se dissout pas et leur position sur le collage est préservée. La densité et le souffle dépendent de l'intention et du climax, avec un plafond commun de 24 à 36 grains de contour, répartis entre les fragments. Les halos très peu saturés privilégient le sujet focal. La patine cinéma ajoute un vignettage progressif, un voile d'émulsion chaud, un grain à modulation lente et des rayures fines intermittentes, sans flash ni déplacement de la caméra ajoutés. Ces effets sont procéduraux, intégrés au même temps de film et ne nécessitent aucun téléchargement.

## Émergences surréalistes — dessin au trait

Les dessins sont sélectionnés dans la bibliothèque [Oreo Doodle Icons](https://github.com/oreo-design/doodle-icons), MIT, Nicole Tang, commit deb03773adde7207c17f4dc58c901e230dd98018. Les SVG source et leur licence sont conservés dans `src/vendor/oreo` et leurs chemins sont repris sans modification ; les associations éventuelles sont de simples transformations de placement. L'encre est noire, opaque, sans remplissage ni aquarelle. Le tracé se révèle progressivement sur la majeure partie de la séquence, puis disparaît. Les trois émergences sont choisies par fragment, proximité et intention ; une seule est visible à la fois. Une texture Canvas réutilisée rend le dessin dans le même film PixiJS, y compris à l'export, sans chargement réseau. Licence également disponible à `licenses/oreo-doodle-icons.txt`.
