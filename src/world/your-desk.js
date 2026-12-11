// Your own desk and screen (code, cat videos, memes).
import * as THREE from 'three';
import { scene } from '../core/engine.js';
import { state } from '../core/state.js';
import { place } from '../core/textures.js';
import { MEMES, VIDS, drawMeme, drawVid } from './screens.js';

function buildYourDesk() {
  // ----- your screen + sign -----
  const sc = document.createElement('canvas');
  sc.width = 512;
  sc.height = 288;
  const st = new THREE.CanvasTexture(sc);
  state.myScreen = {
    c: sc,
    g: sc.getContext('2d'),
    t: st,
    typed: 0,
    tab: 0,
    tabT: 0,
  };
  scene.add(
    place(
      new THREE.Mesh(
        new THREE.PlaneGeometry(0.74, 0.42),
        new THREE.MeshBasicMaterial({
          map: st,
        }),
      ),
      state.SEAT.x,
      state.SEAT.b + 1.13,
      state.SEAT.z - 1.15 + 0.2 + 0.022,
    ),
  );
  const yc = document.createElement('canvas');
  yc.width = 256;
  yc.height = 72;
  const yg = yc.getContext('2d');
  yg.fillStyle = '#2fbf63';
  yg.fillRect(4, 4, 248, 64);
  yg.fillStyle = '#fff';
  yg.font = '700 34px system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  yg.textAlign = 'center';
  yg.textBaseline = 'middle';
  yg.fillText('YOUR DESK', 128, 39);
  const sp = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: new THREE.CanvasTexture(yc),
    }),
  );
  sp.scale.set(1.4, 0.4, 1);
  sp.position.set(state.SEAT.x, state.SEAT.b + 2.2, state.SEAT.z - 0.4);
  scene.add(sp);
  state.myScreen.sprite = sp;
}

// ---------- your screen ----------
const CODE = [
  'def reward(trajectory):',
  '    score = 0.0',
  '    for step in trajectory:',
  '        if step.tool_call_ok:',
  '            score += 1.0',
  '        else:',
  '            score -= 0.5',
  '    return score / len(trajectory)',
  '',
  'agent = Agent(model="small-llm")',
  'for episode in range(1000):',
  '    traj = agent.rollout(env)',
  '    agent.update(reward(traj))',
];
const FULL = CODE.join('\n'),
  TABS = ['train.py', 'cat videos', 'memes'];
function drawScreen(t) {
  const { g } = state.myScreen,
    W = 512,
    Hh = 288,
    tab = state.myScreen.tab;
  g.fillStyle = '#1e1f29';
  g.fillRect(0, 0, W, Hh);
  g.fillStyle = '#2b2d3a';
  g.fillRect(0, 0, W, 22);
  [
    ['#ff5f57', 10],
    ['#febc2e', 24],
    ['#28c840', 38],
  ].forEach(([c, x]) => {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, 11, 4.5, 0, 7);
    g.fill();
  });
  g.fillStyle = '#aab';
  g.font = '12px monospace';
  g.fillText('Blockworks · Floor 2 · Cloud & AI ODC', 70, 15);
  g.textAlign = 'right';
  g.fillText(
    new Date().toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
    }) + ' IST',
    W - 8,
    15,
  );
  g.textAlign = 'left';
  TABS.forEach((n, i) => {
    g.fillStyle = i == tab ? '#1e1f29' : '#23242f';
    g.fillRect(i * 130, 22, 128, 20);
    g.fillStyle = i == tab ? '#ffcc33' : '#8a8fa8';
    g.font = '12px monospace';
    g.fillText((i == 1 ? '▶ ' : '') + n, i * 130 + 10, 36);
  });
  const cy = 42,
    ch = Hh - cy - 18;
  if (tab == 0) {
    g.fillStyle = '#252632';
    g.fillRect(0, cy, 96, ch);
    g.font = '11px monospace';
    ['▾ project', '  train.py', '  env.py', '  agent.py', '  evals/', '  cats.gif'].forEach((n, i) => {
      if (i == 1) {
        g.fillStyle = '#3a3d52';
        g.fillRect(0, cy + 18 + i * 16 - 11, 96, 15);
        g.fillStyle = '#fff';
      } else g.fillStyle = '#8a8fa8';
      g.fillText(n, 6, cy + 18 + i * 16);
    });
    const shown = FULL.slice(0, state.myScreen.typed).split('\n');
    g.font = '12px monospace';
    shown.forEach((ln, i) => {
      const y = cy + 18 + i * 15.5;
      g.fillStyle = '#565a70';
      g.fillText(String(i + 1).padStart(2), 102, y);
      let x = 124;
      for (const tok of ln.split(/(\s+|[()=:.,"])/)) {
        if (!tok) continue;
        g.fillStyle = /^(def|for|in|if|else|return)$/.test(tok)
          ? '#c792ea'
          : /^\d/.test(tok)
            ? '#f78c6c'
            : /^(reward|len|range|rollout|update)$/.test(tok)
              ? '#82aaff'
              : /"/.test(tok)
                ? '#c3e88d'
                : '#e4e6f0';
        g.fillText(tok, x, y);
        x += g.measureText(tok).width;
      }
      if (i == shown.length - 1 && ((Date.now() / 450) | 0) % 2) {
        g.fillStyle = '#ffcc33';
        g.fillRect(x + 1, y - 10, 7, 13);
      }
    });
    g.fillStyle = 'rgba(0,0,0,.6)';
    g.fillRect(W - 150, Hh - 80, 140, 52);
    g.fillStyle = '#fff';
    g.font = '11px sans-serif';
    g.fillText('Ananya: chai at 4? ☕', W - 142, Hh - 60);
    g.fillStyle = '#8a8fa8';
    g.fillText('Team chat · now', W - 142, Hh - 42);
  } else if (tab == 1) drawVid(g, 0, cy, W, ch, ((t / 12) | 0) % VIDS.length, t);
  else drawMeme(g, 0, cy, W, ch, MEMES[((t / 3.5) | 0) % MEMES.length], t);
  g.fillStyle = '#2f6fd6';
  g.fillRect(0, Hh - 18, W, 18);
  g.fillStyle = '#fff';
  g.font = '11px monospace';
  g.fillText(
    tab == 0
      ? '● python   UTF-8   main'
      : tab == 1
        ? '● now playing'
        : '● r/catmemes · ' + ((((t / 3.5) | 0) % MEMES.length) + 1) + ' of ' + MEMES.length,
    8,
    Hh - 5,
  );
  state.myScreen.t.needsUpdate = true;
}

// ---------- colleagues' rants ----------

export { FULL, buildYourDesk, drawScreen };
