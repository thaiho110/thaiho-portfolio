# Thai Ho's portfolio

One page, laid out as a circuit board you travel along as you scroll. Built with [Astro](https://astro.build) and [Three.js](https://threejs.org).

- **Words and projects:** `src/data.ts`. Each entry picks the `part` that sits on the board.
- **The board, camera and signal:** `src/scene/board.ts`
- **The animated parts:** `src/scene/parts.ts`
- **CV:** edit `scripts/cv.html`, then run `npm run cv`
- **Sharing picture:** `public/share.jpg`

```
npm install
npm run dev
npm run build
```

The page works without 3D, and holds still for people who ask their device for less motion.
