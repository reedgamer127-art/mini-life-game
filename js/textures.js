import * as THREE from 'three';

/**
 * Procedural PBR Texture Generator
 * Creates tiled albedo & bump textures for grass, dirt, stone, wood, and water ripples
 * so the 3D world has rich Unreal-style surface detail with zero external asset lag.
 */
function makeCanvasTex(size, drawFn, repeat = 12) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export const Textures = {
  grass() {
    return makeCanvasTex(256, (ctx, s) => {
      ctx.fillStyle = '#294d23';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 3500; i++) {
        const x = Math.random() * s;
        const y = Math.random() * s;
        const shade = Math.random();
        ctx.fillStyle = shade > 0.6 ? '#3a6b31' : shade > 0.3 ? '#1f3d1b' : '#4d7c3f';
        ctx.fillRect(x, y, 2, 5);
      }
    }, 28);
  },

  road() {
    return makeCanvasTex(256, (ctx, s) => {
      ctx.fillStyle = '#334155';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 2000; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#3f4e63' : '#273242';
        ctx.fillRect(Math.random() * s, Math.random() * s, 2, 2);
      }
      ctx.fillStyle = '#facc15';
      ctx.fillRect(s / 2 - 4, 0, 8, s * 0.55);
    }, 10);
  },

  wood() {
    return makeCanvasTex(256, (ctx, s) => {
      ctx.fillStyle = '#78350f';
      ctx.fillRect(0, 0, s, s);
      for (let y = 0; y < s; y += 32) {
        ctx.fillStyle = '#451a03';
        ctx.fillRect(0, y, s, 3);
        for (let i = 0; i < 120; i++) {
          ctx.fillStyle = 'rgba(255,200,150,0.08)';
          ctx.fillRect(Math.random() * s, y + Math.random() * 28, 28, 1);
        }
      }
    }, 4);
  },

  stone() {
    return makeCanvasTex(256, (ctx, s) => {
      ctx.fillStyle = '#475569';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 1800; i++) {
        ctx.fillStyle = Math.random() > 0.5 ? '#64748b' : '#334155';
        ctx.fillRect(Math.random() * s, Math.random() * s, 4, 3);
      }
    }, 6);
  },

  waterBump() {
    return makeCanvasTex(256, (ctx, s) => {
      ctx.fillStyle = '#808080';
      ctx.fillRect(0, 0, s, s);
      for (let i = 0; i < 240; i++) {
        ctx.strokeStyle = i % 2 === 0 ? '#a8a8a8' : '#585858';
        ctx.lineWidth = 2;
        ctx.beginPath();
        const y = Math.random() * s;
        ctx.moveTo(0, y);
        ctx.bezierCurveTo(s * 0.3, y + 6, s * 0.7, y - 6, s, y);
        ctx.stroke();
      }
    }, 8);
  }
};
