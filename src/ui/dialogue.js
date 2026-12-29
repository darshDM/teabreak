// Conversation bubble with colleagues (choices, captions).
import * as THREE from 'three';
import { $ } from '../core/dom.js';
import { cam } from '../core/engine.js';
import { VH, VW } from '../core/view.js';

// ---------- dialogue ----------
let DLG = null;
/** Give the player time to read `text`, then go on. */
const readFor = (text, done) => setTimeout(done, Math.min(4500, 700 + text.length * 55));
const mkb = (t, c, f) => {
  const b = document.createElement('button');
  b.textContent = t;
  if (c) b.className = c;
  b.onclick = f;
  return b;
};
function talk(n) {
  const s2 = n.talk[n.i++ % n.talk.length];
  DLG = {
    n,
    s: s2,
    q: s2.o.slice(),
    chosen: false,
  };
  $('bub').style.display = 'block';
  $('bn').textContent = n.name;
  try {
    if (document.pointerLockElement) document.exitPointerLock();
  } catch (_) {}
  dlgStep();
}
function dlgStep() {
  const d = DLG,
    bc = $('bc');
  if (!d) return;
  bc.innerHTML = '';
  if (d.q.length) {
    const ln = d.q.shift();
    $('bt').textContent = ln;
    bc.appendChild(mkb(d.q.length || !d.chosen ? '▸' : '▸', 'pri', dlgStep));
  } else if (!d.chosen)
    d.s.c.forEach(([lab, rep2]) =>
      bc.appendChild(
        mkb(lab, '', () => {
          d.chosen = true;
          sayMe(lab);
          $('bt').textContent = '…';
          bc.innerHTML = '';
          readFor(lab, () =>
            setTimeout(() => {
              if (DLG === d) {
                d.q = [rep2];
                dlgStep();
              }
            }, 250),
          );
        }),
      ),
    );
  else {
    bc.appendChild(
      mkb('Aur kya chal raha hai?', 'pri', () => {
        const l = 'Aur kya chal raha hai?';
        sayMe(l);
        bc.innerHTML = '';
        readFor(l, () => {
          if (DLG === d) talk(d.n);
        });
      }),
    );
    bc.appendChild(
      mkb('Chal, kaam pe chalte hain', '', () => {
        const l = 'Chal, kaam pe chalte hain';
        closeDlg();
        sayMe(l);
      }),
    );
  }
}
function sayMe(t) {
  const m = $('me');
  m.textContent = t;
  m.style.display = 'block';
  clearTimeout(sayMe.h);
  sayMe.h = setTimeout(() => (m.style.display = 'none'), 3200 + t.length * 60);
}
function closeDlg() {
  DLG = null;
  $('bub').style.display = 'none';
}
const BV = new THREE.Vector3();
function placeBubble() {
  if (!DLG) return;
  const n = DLG.n,
    b2 = $('bub');
  BV.set(n.x, n.b + 2.25, n.z).project(cam);
  if (BV.z > 1) {
    b2.style.visibility = 'hidden';
    return;
  }
  b2.style.visibility = 'visible';
  const w = b2.offsetWidth,
    h = b2.offsetHeight;
  let x = (BV.x * 0.5 + 0.5) * VW,
    y = (-BV.y * 0.5 + 0.5) * VH;
  x = Math.max(w / 2 + 8, Math.min(VW - w / 2 - 8, x));
  y = Math.max(h + 8, Math.min(VH - 150, y));
  b2.style.left = x + 'px';
  b2.style.top = y + 'px';
}

// ---------- input ----------

export { BV, DLG, closeDlg, placeBubble, talk };
