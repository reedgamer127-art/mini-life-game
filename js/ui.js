/**
 * Shared UI helpers for HUD, dialogue toasts, meters, viewfinder, action bar, and modals.
 */
export const UI = {
  setChapter(chapter, title) {
    document.getElementById('hud-chapter').textContent = chapter;
    document.getElementById('hud-title').textContent = title;
  },

  setObjective(text, sub = '') {
    document.getElementById('obj-text').textContent = text;
    document.getElementById('obj-sub').textContent = sub;
  },

  showMeter(label, percent) {
    const c = document.getElementById('meter-container');
    c.classList.remove('hidden');
    document.getElementById('meter-label').textContent = label;
    document.getElementById('meter-fill').style.width = `${Math.max(0, Math.min(100, percent))}%`;
  },

  hideMeter() {
    document.getElementById('meter-container').classList.add('hidden');
  },

  showActionBar(title, sub, percent = 0) {
    const bar = document.getElementById('action-bar');
    bar.classList.remove('hidden');
    document.getElementById('action-bar-title').textContent = title;
    document.getElementById('action-bar-sub').textContent = sub;
    document.getElementById('action-progress-fill').style.width = `${Math.max(0, Math.min(100, percent))}%`;
  },

  hideActionBar() {
    document.getElementById('action-bar').classList.add('hidden');
  },

  showViewfinder(text) {
    document.getElementById('viewfinder-overlay').classList.remove('hidden');
    document.getElementById('vf-info').textContent = text;
  },

  hideViewfinder() {
    document.getElementById('viewfinder-overlay').classList.add('hidden');
  },

  setHandHold(active) {
    document.getElementById('hud-handhold').classList.toggle('hidden', !active);
  },

  setBudget(amount) {
    const el = document.getElementById('hud-budget');
    if (amount === null) {
      el.classList.add('hidden');
    } else {
      el.classList.remove('hidden');
      el.textContent = `₹${amount}`;
    }
  },

  say(speaker, text, duration = 4500) {
    const box = document.getElementById('dialogue-box');
    document.getElementById('dialogue-speaker').textContent = speaker;
    document.getElementById('dialogue-text').textContent = text;
    box.classList.remove('hidden');
    window.__gameSound?.speak(text, speaker);
    clearTimeout(this._sayTimer);
    if (duration > 0) {
      this._sayTimer = setTimeout(() => box.classList.add('hidden'), duration);
    }
  },

  /**
   * Classic Grid Maze Puzzle:
   * - Box filled with maze lines where ONLY ONE route leads to the exit
   * - Start at Bottom-Left corner (0, size - 1)
   * - Exit at Top-Right corner (size - 1, 0)
   * - Playable with Arrow Keys / WASD or clicking adjacent open cells
   */
  showMazePuzzle({ title, subtitle, size = 9, onSolve }) {
    const cols = size;
    const rows = size;
    // Each cell: { top, right, bottom, left, visited }
    const grid = Array.from({ length: rows }, () =>
      Array.from({ length: cols }, () => ({ top: true, right: true, bottom: true, left: true, visited: false }))
    );

    // Recursive backtracker from bottom-left (0, rows - 1) -> guarantees 1 unique path to top-right
    const stack = [[0, rows - 1]];
    grid[rows - 1][0].visited = true;
    const dirs = [
      { dx: 0, dy: -1, w: 'top', opp: 'bottom' },
      { dx: 1, dy: 0, w: 'right', opp: 'left' },
      { dx: 0, dy: 1, w: 'bottom', opp: 'top' },
      { dx: -1, dy: 0, w: 'left', opp: 'right' }
    ];

    while (stack.length > 0) {
      const [cx, cy] = stack[stack.length - 1];
      const neighbors = dirs
        .map((d) => ({ ...d, nx: cx + d.dx, ny: cy + d.dy }))
        .filter((n) => n.nx >= 0 && n.nx < cols && n.ny >= 0 && n.ny < rows && !grid[n.ny][n.nx].visited);

      if (neighbors.length === 0) {
        stack.pop();
      } else {
        const chosen = neighbors[Math.floor(Math.random() * neighbors.length)];
        grid[cy][cx][chosen.w] = false;
        grid[chosen.ny][chosen.nx][chosen.opp] = false;
        grid[chosen.ny][chosen.nx].visited = true;
        stack.push([chosen.nx, chosen.ny]);
      }
    }

    let px = 0;
    let py = rows - 1;
    const exitX = cols - 1;
    const exitY = 0;
    const trail = new Set([`${px},${py}`]);

    const card = this.openModal(`
      <div class="mg-title">${title}</div>
      <div class="mg-desc">${subtitle}<br>Use <b>Arrow Keys / WASD</b> or <b>Click</b> open cells from <b>START (Bottom-Left)</b> to <b>EXIT (Top-Right)</b>!</div>
      <canvas id="maze-canvas" class="mg-canvas" width="380" height="380"></canvas>
    `);

    const canvas = card.querySelector('#maze-canvas');
    const ctx = canvas.getContext('2d');
    const cellSize = 380 / cols;

    const draw = () => {
      ctx.clearRect(0, 0, 380, 380);
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 380, 380);

      // Trail highlight
      trail.forEach((key) => {
        const [tx, ty] = key.split(',').map(Number);
        ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
        ctx.fillRect(tx * cellSize + 3, ty * cellSize + 3, cellSize - 6, cellSize - 6);
      });

      // Start & Exit markers
      ctx.fillStyle = 'rgba(16, 185, 129, 0.35)';
      ctx.fillRect(2, (rows - 1) * cellSize + 2, cellSize - 4, cellSize - 4);
      ctx.fillStyle = 'rgba(251, 113, 133, 0.45)';
      ctx.fillRect(exitX * cellSize + 2, 2, cellSize - 4, cellSize - 4);

      ctx.fillStyle = '#fff';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('START', cellSize / 2, (rows - 1) * cellSize + cellSize / 2 + 4);
      ctx.fillText('EXIT', exitX * cellSize + cellSize / 2, cellSize / 2 + 4);

      // Maze lines
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      for (let y = 0; y < rows; y++) {
        for (let x = 0; x < cols; x++) {
          const c = grid[y][x];
          const x0 = x * cellSize;
          const y0 = y * cellSize;
          ctx.beginPath();
          if (c.top) { ctx.moveTo(x0, y0); ctx.lineTo(x0 + cellSize, y0); }
          if (c.right) { ctx.moveTo(x0 + cellSize, y0); ctx.lineTo(x0 + cellSize, y0 + cellSize); }
          if (c.bottom) { ctx.moveTo(x0, y0 + cellSize); ctx.lineTo(x0 + cellSize, y0 + cellSize); }
          if (c.left) { ctx.moveTo(x0, y0); ctx.lineTo(x0, y0 + cellSize); }
          ctx.stroke();
        }
      }

      // Player dot
      ctx.fillStyle = '#fbbf24';
      ctx.beginPath();
      ctx.arc(px * cellSize + cellSize / 2, py * cellSize + cellSize / 2, cellSize * 0.28, 0, Math.PI * 2);
      ctx.fill();
    };
    draw();

    const tryMove = (dx, dy) => {
      const c = grid[py][px];
      if (dx === 0 && dy === -1 && c.top) return;
      if (dx === 1 && dy === 0 && c.right) return;
      if (dx === 0 && dy === 1 && c.bottom) return;
      if (dx === -1 && dy === 0 && c.left) return;

      px += dx;
      py += dy;
      trail.add(`${px},${py}`);
      window.__gameSound?.playFootstep('wood');
      draw();

      if (px === exitX && py === exitY) {
        window.removeEventListener('keydown', keyH);
        window.__gameSound?.playChime(784);
        setTimeout(() => {
          this.closeModal();
          onSolve();
        }, 350);
      }
    };

    const keyH = (e) => {
      if (e.code === 'ArrowUp' || e.code === 'KeyW') { e.preventDefault(); tryMove(0, -1); }
      if (e.code === 'ArrowRight' || e.code === 'KeyD') { e.preventDefault(); tryMove(1, 0); }
      if (e.code === 'ArrowDown' || e.code === 'KeyS') { e.preventDefault(); tryMove(0, 1); }
      if (e.code === 'ArrowLeft' || e.code === 'KeyA') { e.preventDefault(); tryMove(-1, 0); }
    };
    window.addEventListener('keydown', keyH);

    canvas.addEventListener('click', (e) => {
      const r = canvas.getBoundingClientRect();
      const cx = Math.floor(((e.clientX - r.left) * (380 / r.width)) / cellSize);
      const cy = Math.floor(((e.clientY - r.top) * (380 / r.height)) / cellSize);
      const dx = cx - px;
      const dy = cy - py;
      if (Math.abs(dx) + Math.abs(dy) === 1) tryMove(dx, dy);
    });
  },

  openModal(html) {
    const overlay = document.getElementById('minigame-overlay');
    const content = document.getElementById('minigame-content');
    content.innerHTML = html;
    overlay.classList.remove('hidden');
    return content;
  },

  closeModal() {
    document.getElementById('minigame-overlay').classList.add('hidden');
  },

  showTransition(badge, title, desc, btnText = 'Continue') {
    return new Promise((resolve) => {
      const overlay = document.getElementById('transition-overlay');
      document.getElementById('trans-badge').textContent = badge;
      document.getElementById('trans-title').textContent = title;
      document.getElementById('trans-desc').textContent = desc;
      const btn = document.getElementById('trans-btn');
      btn.textContent = btnText;
      overlay.classList.remove('hidden');
      btn.onclick = () => {
        overlay.classList.add('hidden');
        resolve();
      };
    });
  }
};
