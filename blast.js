// ===== リアルな叫びの衝撃波（おに） =====
// 線や輪は描かず、空気そのものを見せる。
//  1. 声の圧力で、景色がレンズ越しのようにゆがんで広がる（いま描いた画面を写し取り、輪の形に少しずらして貼りなおす）
//  2. 波の先頭に、うっすら白いもや。画面全体が口から外へブレる
//  3. 道の土ぼこりが吹き上がり、草や小石がこちらへ飛んでくる
// (x, y) は鬼の口、ground は足もとの高さ、t は叫び始めてからの秒数、W と H は画面の大きさ、u は大きさの基準
const BLAST_TIME = 1.4;

// 広がる波。at は出る時刻、life は画面を通りすぎるまでの秒数、power はゆがみの強さ
const WAVES = [{ at: 0, life: 0.5, power: 1 }, { at: 0.13, life: 0.5, power: 0.75 }, { at: 0.27, life: 0.5, power: 0.5 }];

const blastCopy = document.createElement('canvas'); // 画面の写し

// 土けむりのかたまり。やわらかい丸をたくさん重ねて、3種類だけ先に作っておく
const PUFFS = [3, 8, 21].map(seed => {
  const size = 160, cv = document.createElement('canvas'), random = makeRandom(seed);
  cv.width = cv.height = size;
  const c = cv.getContext('2d');
  for (let i = 0; i < 70; i++) {
    const a = random() * Math.PI * 2, d = Math.sqrt(random()) * size * 0.3;
    const px = size / 2 + Math.cos(a) * d, py = size / 2 + Math.sin(a) * d * 0.85, r = size * (0.05 + random() * 0.13);
    const light = (size - py) / size * 0.75 + random() * 0.35; // 上は日が当たって明るく、下は影
    const color = [112 + light * 126, 88 + light * 120, 58 + light * 106].map(Math.round).join(',');
    const g = c.createRadialGradient(px, py, 0, px, py, r);
    g.addColorStop(0, `rgba(${color},0.34)`); g.addColorStop(1, `rgba(${color},0)`);
    c.fillStyle = g;
    c.fillRect(0, 0, size, size);
  }
  return cv;
});

// 空気のゆがみは、ほかの描写より重い。コマ落ちが続く端末では、自動でやめて土ぼこりともやだけにする
const bending = { last: 0, slow: 0 };

function drawBlast(c, x, y, ground, t, W, H, u, calm) {
  const far = Math.hypot(Math.max(x, W - x), Math.max(y, H - y));
  if (t > bending.last && t - bending.last > 0.04) bending.slow++;
  if (t < bending.last && bending.slow < 5) bending.slow = 0; // 次の叫びでは数えなおす
  bending.last = t;
  if (!calm && bending.slow < 5 && t < WAVES.at(-1).at + 0.5) bendAir(c, x, y, t, W, H, u, far);
  c.save();

  // 波の先頭の、うっすら白いもや。すぐ内側は、圧力で少し暗い
  for (const { at, life, power } of WAVES) {
    const p = (t - at) / life;
    if (p <= 0 || p >= 1) continue;
    const r = waveRadius(p, far, u), w = 70 * u, inner = Math.max(0, r - w);
    const g = c.createRadialGradient(x, y, inner, x, y, r + 8 * u);
    const a = (1 - p) * power;
    g.addColorStop(0, 'rgba(40,24,14,0)');
    g.addColorStop(0.55, `rgba(40,24,14,${0.2 * a})`);
    g.addColorStop(0.84, `rgba(255,250,240,${0.12 * a})`);
    g.addColorStop(0.93, `rgba(255,250,240,${0.5 * a})`);
    g.addColorStop(1, 'rgba(255,250,240,0)');
    c.fillStyle = g;
    c.beginPath(); c.arc(x, y, r + 8 * u, 0, 7); c.arc(x, y, inner, 0, 7, true); c.fill();
  }

  // 画面のふちが、すっと暗くなる
  const dark = Math.min(1, t * 14) * Math.max(0, 1 - t / 0.9) * 0.55;
  if (dark > 0) {
    const g = c.createRadialGradient(x, y, 130 * u, x, y, far);
    g.addColorStop(0, 'rgba(24,10,6,0)'); g.addColorStop(1, `rgba(24,10,6,${dark})`);
    c.fillStyle = g;
    c.fillRect(-40, -40, W + 80, H + 80);
  }

  drawBlastDust(c, x, ground, t, u);
  if (!calm) drawDebris(c, x, ground, t, u);
  c.restore();
}

// 波の半径。最初が速く、だんだんゆるむ
const waveRadius = (p, far, u) => 26 * u + (1 - (1 - p) ** 1.8) * far;

// 空気のゆがみ
function bendAir(c, x, y, t, W, H, u, far) {
  const cv = c.canvas;
  if (blastCopy.width !== cv.width || blastCopy.height !== cv.height) { blastCopy.width = cv.width; blastCopy.height = cv.height; }
  const copy = blastCopy.getContext('2d');
  // 画面の写しを、口を中心に s 倍して貼る
  const paste = s => c.drawImage(blastCopy, x - x * s, y - y * s, W * s, H * s);
  const snap = () => { copy.globalCompositeOperation = 'copy'; copy.drawImage(cv, 0, 0); };

  // 口から外へのブレ。口のまわりは動かないので、鬼の顔ははっきり見えたまま
  const blur = Math.max(0, 1 - t / 0.34);
  if (blur > 0) {
    snap();
    c.save();
    for (let i = 1; i <= 5; i++) { c.globalAlpha = 0.42 * blur / Math.sqrt(i); paste(1 + i * 0.02 * blur); }
    c.restore();
  }

  // 写しを「模様」にして、輪の形に塗る。細い輪ごとに倍率を少しずつ変えると、レンズのように曲がって見える
  snap();
  const pattern = c.createPattern(blastCopy, 'repeat');
  c.save();
  c.strokeStyle = pattern;
  for (const { at, life, power } of WAVES) {
    const p = (t - at) / life;
    if (p <= 0 || p >= 1) continue;
    const r = waveRadius(p, far, u), width = (50 + p * 60) * u, slices = 18, thin = width / slices;
    c.lineWidth = thin * 1.3;
    for (let i = 0; i < slices; i++) {
      const at = r - width + (i + 0.5) * thin;
      if (at <= thin || at > far) continue;
      // 輪のまんなかほど強く、外へふくらんで見える
      const bend = Math.sin((i + 0.5) / slices * Math.PI) ** 2 * 30 * u * power * (1 - p * 0.7);
      const s = 1 + bend / Math.max(r, 60 * u), k = W / cv.width * s;
      pattern.setTransform(new DOMMatrix([k, 0, 0, k, x - x * s, y - y * s]));
      c.beginPath(); c.arc(x, y, at, 0, 7); c.stroke();
    }
  }
  c.restore();
}

// 土けむり。鬼の足もとから道にそって左右へ走り、ふくらみながら消える
function drawBlastDust(c, x, ground, t, u) {
  const random = makeRandom(77);
  for (let i = 0; i < 64; i++) {
    const side = i % 2 ? 1 : -1, reach = random(), start = reach * 0.16, life = 0.8 + random() * 0.4;
    const rise = random(), size = 44 + random() * 62, spin = random() * 6;
    const p = (t - start) / life;
    if (p <= 0 || p >= 1) continue;
    const go = 1 - (1 - p) ** 3; // 吹き飛んで、空気に止められる
    const px = x + side * (16 + go * (50 + reach * 330)) * u;
    const py = ground - (4 + go * rise * 78 * (1.15 - reach * 0.6)) * u;
    const s = size * (0.35 + go * 1.25) * u;
    c.save();
    c.globalAlpha = Math.min(1, p * 9) * (1 - p) ** 1.1;
    c.translate(px, py);
    c.rotate(spin + side * go * 0.8);
    c.drawImage(PUFFS[i % 3], -s / 2, -s / 2, s, s);
    c.restore();
  }
}

// 草と小石。こちらへ飛んでくるほど大きくなり、進む向きにブレる
function drawDebris(c, x, ground, t, u) {
  const random = makeRandom(140);
  c.lineCap = 'round';
  for (let i = 0; i < 90; i++) {
    const from = (random() - 0.5) * 150, a = Math.PI * (0.5 - from / 190 + (random() - 0.5) * 0.7);
    const speed = 200 + random() * 700, start = random() * 0.16, life = 0.35 + random() * 0.55;
    const size = 0.6 + random() ** 2 * 2.6, stone = random() < 0.45, bend = random() * 2 - 1, spin = random() * 6;
    const s = t - start;
    if (s <= 0 || s >= life) continue;
    // 前半は舞い上がり、そのあと重さで落ちてくる
    const at = s => [x + (from + Math.cos(a) * speed * s) * u, ground + (Math.sin(a) * speed * s * 0.8 - 150 * s + 480 * s * s) * u];
    const [px, py] = at(s), near = 1 + s * 2.4;
    c.globalAlpha = Math.min(1, s * 25, (life - s) * 7) * 0.95;
    if (stone) {
      const [qx, qy] = at(Math.max(0, s - 0.012)), r = size * near * 0.9 * u, color = ['#6b5641', '#8a755d', '#4a3b2e'][i % 3];
      // 通ってきた跡のブレと、でこぼこの石
      c.save();
      c.globalAlpha *= 0.4;
      c.strokeStyle = color; c.lineWidth = r * 1.6;
      c.beginPath(); c.moveTo(qx, qy); c.lineTo(px, py); c.stroke();
      c.restore();
      c.fillStyle = color;
      c.beginPath();
      for (let n = 0; n < 6; n++) {
        const b = spin + s * 14 + n / 6 * Math.PI * 2, d = r * (0.8 + (n * 7 + i) % 5 * 0.12);
        c.lineTo(px + Math.cos(b) * d, py + Math.sin(b) * d);
      }
      c.fill();
    } else {
      // 草の葉。くるくる回りながら、しなる
      const b = spin + s * 11 * Math.sign(bend), l = size * near * 3.2 * u, dx = Math.cos(b) * l, dy = Math.sin(b) * l;
      c.strokeStyle = ['#49632c', '#6d8540', '#9a9650'][i % 3];
      c.lineWidth = Math.max(0.8, size * 0.5) * near * u;
      c.beginPath(); c.moveTo(px - dx, py - dy);
      c.quadraticCurveTo(px + dy * bend * 0.6, py - dx * bend * 0.6, px + dx, py + dy);
      c.stroke();
    }
  }
}
