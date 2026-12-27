// ===== 進捗ゲージ（洗濯機の上に立つ、デジタルな表示板） =====
// 下のまんなかが (0, 0)。洗濯の進み具合を % と棒で出し、鬼に叫ばれると液晶にヒビが入る。ライフがなくなると割れる。

const GAUGE = { w: 196, h: 52, pad: 6, stand: 5 };
const GAUGE_FONT = '"Hiragino Sans", "Yu Gothic", sans-serif';
// 棒の左はしと長さ（パネルのまんなかが 0）
const BAR = { x: -GAUGE.w / 2 + GAUGE.pad + 7, w: GAUGE.w - (GAUGE.pad + 7) * 2, y: -21, h: 11 };

// ヒビを1つ作る。棒の先端あたりに当たって、放射状に割れる。形は作ったときに決めて、ずっと残す
// order は割れ方（0:大きめ、1:小さめ、2:液晶ごと割れる）
function makeCrack(value, order) {
  const size = [1, 0.7, 1.4][order];
  const rnd = (a, b) => a + Math.random() * (b - a);
  const x = BAR.x + BAR.w * Math.max(0.06, Math.min(0.94, value)), y = rnd(-30, -14);
  const count = 9, start = rnd(0, 7), rays = [];
  for (let i = 0; i < count; i++) {
    // 長いヒビと短いヒビをまぜる。1本ずつ、少しずつ向きを変えながら伸びる
    let angle = start + (i + rnd(-0.25, 0.25)) / count * Math.PI * 2, px = x, py = y;
    const step = (i % 3 ? rnd(6, 9) : rnd(13, 19)) * size, ray = [[px, py]];
    for (let k = 0; k < 4; k++) {
      angle += rnd(-0.4, 0.4);
      px += Math.cos(angle) * step; py += Math.sin(angle) * step;
      ray.push([px, py]);
    }
    rays.push(ray);
  }
  return { x, y, rays };
}

function drawCrack(c, { x, y, rays }) {
  const path = new Path2D();
  for (const ray of rays) ray.forEach(([px, py], i) => i ? path.lineTo(px, py) : path.moveTo(px, py));
  // となりのヒビどうしをつないで、クモの巣のように
  rays.forEach((ray, i) => {
    const next = rays[(i + 1) % rays.length];
    if (i % 4 !== 3) { path.moveTo(...ray[1]); path.lineTo(...next[1]); }
  });
  c.lineJoin = c.lineCap = 'round';
  c.save();
  c.translate(0.9, 1.1);
  c.strokeStyle = '#000000a0'; c.lineWidth = 1.6; c.stroke(path); // 割れ目の影
  c.restore();
  c.strokeStyle = '#eefaff'; c.lineWidth = 1.1; c.stroke(path);
  c.fillStyle = '#ffffff';
  c.beginPath(); c.arc(x, y, 2, 0, 7); c.fill();
}

// 残りライフのハート。lost なら割れた形。(x, y) がまんなか、s は大きさ
const HEART = new Path2D('M0 5.5 L-6 -0.5 C-8.5 -4 -4 -8 0 -3.5 C4 -8 8.5 -4 6 -0.5Z');
function drawHeart(c, x, y, s, lost, screen) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.lineJoin = 'round';
  c.strokeStyle = screen; c.lineWidth = 4; c.stroke(HEART);
  c.fillStyle = lost ? '#5b6f7d' : '#ff6b6b';
  c.fill(HEART);
  if (lost) { // まんなかのギザギザの割れ目
    c.lineWidth = 1.8;
    c.beginPath(); c.moveTo(0, -5); c.lineTo(-2, -1.5); c.lineTo(2, 0.5); c.lineTo(0, 6); c.stroke();
  }
  c.restore();
}

// 割れて、もう映らない液晶。色のついた縦線だけが残る
function drawBrokenScreen(c, time) {
  const left = -GAUGE.w / 2, top = -GAUGE.h;
  c.fillStyle = '#0b1014';
  c.fillRect(left, top, GAUGE.w, GAUGE.h);
  [['#ff4fa3', 22, 2], ['#4dffd2', 31, 1.5], ['#ffe14d', 58, 1.5], ['#5a8cff', 118, 3], ['#ff4fa3', 127, 1.5], ['#4dffd2', 163, 2.5]].forEach(([color, x, w], i) => {
    c.globalAlpha = 0.65 + 0.35 * Math.sin(time * (5 + i) + i * 2); // ちらちら
    c.fillStyle = color;
    c.fillRect(left + x, top, w, GAUGE.h);
  });
  c.globalAlpha = 1;
}

// 割れた瞬間に飛び散るガラスのかけら。t は割れてからの秒数。all は液晶ぜんぶが割れたとき
function drawShards(c, crack, t, all) {
  const life = all ? 1.1 : 0.6;
  if (t < 0 || t > life) return;
  c.fillStyle = '#d8f3ff'; c.strokeStyle = '#3d6880'; c.lineWidth = 1;
  c.globalAlpha = Math.min(1, (life - t) * 5);
  const count = all ? 30 : 9;
  for (let i = 0; i < count; i++) {
    const k = i - (count - 1) / 2; // まんなかから左右へ
    const vx = k * (all ? 9 : 32), vy = -70 - (i * 37) % (all ? 130 : 60), r = (all ? 4 : 3) + (i * 5) % (all ? 7 : 4);
    c.save();
    c.translate((all ? k * 5.5 : crack.x) + vx * t, crack.y + vy * t + 420 * t * t);
    c.rotate(i + t * (i % 2 ? 11 : -9));
    c.beginPath(); c.moveTo(0, -r * 1.4); c.lineTo(r, r); c.lineTo(-r * 0.7, r * 0.6); c.closePath();
    c.fill(); c.stroke();
    c.restore();
  }
  c.globalAlpha = 1;
}

// 進み具合の棒
function drawBar(c, { value, mode, time, color, wobble }) {
  c.translate(-wobble * 0.6, 0);
  c.fillStyle = '#ffffff24';
  c.beginPath(); c.roundRect(BAR.x, BAR.y, BAR.w, BAR.h, 3); c.fill();
  c.save();
  c.beginPath(); c.roundRect(BAR.x, BAR.y, BAR.w * value, BAR.h, 3); c.clip();
  c.fillStyle = color;
  c.fillRect(BAR.x, BAR.y, BAR.w, BAR.h);
  // 洗っている間だけ流れる、ななめのしま
  c.fillStyle = '#ffffff55';
  const slide = mode === 'run' ? time * 34 % 16 : 0;
  for (let x = BAR.x - 16 + slide; x < BAR.x + BAR.w; x += 16) {
    c.beginPath(); c.moveTo(x, BAR.y + BAR.h); c.lineTo(x + 8, BAR.y); c.lineTo(x + 15, BAR.y); c.lineTo(x + 7, BAR.y + BAR.h); c.fill();
  }
  c.restore();
  c.translate(wobble * 0.6, 0);
}

// ことば・ハート・%
function drawWords(c, { value, mode, text, cracks, lives, sinceHit, time, color, screen, wobble }) {
  // 左にことば、右に %。ヒビだらけでも読めるよう、暗いふちをつけて上に重ねる
  const write = (word, x) => { c.strokeText(word, x, -34); c.fillText(word, x, -34); };
  c.lineJoin = 'round';
  c.lineWidth = 5;
  c.strokeStyle = screen;
  c.fillStyle = color;
  c.textBaseline = 'middle';
  c.textAlign = 'right';
  c.font = '800 19px ' + GAUGE_FONT;
  const percent = Math.floor(value * 100) + '%';
  write(percent, BAR.x + BAR.w + wobble);
  const percentLeft = BAR.x + BAR.w - c.measureText(percent).width;
  c.textAlign = 'left';
  c.font = '700 12.5px ' + GAUGE_FONT;
  let left = BAR.x - wobble;
  if (mode === 'hint') { // 「ここを押す」の▼。ふわふわ上下する
    const y = -38 + Math.abs(Math.sin(time * 4)) * 3;
    c.fillStyle = '#ff7a5c';
    c.beginPath(); c.moveTo(left, y); c.lineTo(left + 12, y); c.lineTo(left + 6, y + 8); c.fill();
    left += 16;
    c.fillStyle = '#ffffff';
  }
  write(text, left);
  // ハート。最初の案内は字が長いので、出さない
  if (left + c.measureText(text).width < -18) {
    // ふだんはまんなか。「100%」のように右の字が長いときは、重ならないところまで左へ寄せる
    const middle = Math.min(2.5, percentLeft - 11 - (lives - 1) / 2 * 13.5);
    for (let i = 0; i < lives; i++) {
      const lost = i >= lives - cracks.length;
      // いま失った1つは、大きくなってから割れる
      const pop = lost && sinceHit >= 0 && i === lives - cracks.length ? Math.max(0, 1 - sinceHit / 0.9) : 0;
      drawHeart(c, middle + (i - (lives - 1) / 2) * 13.5 + wobble, -34, 1 + pop * 0.8, lost && pop < 0.45, screen);
    }
  }
}

// value: 0〜1 の進み具合、mode: 'hint'（押し方の案内） / 'run' / 'stop' / 'frozen' / 'done' / 'broken'、text: 左に出すことば
// lives: ライフの数（cracks の数だけ割れたハートになる）、sinceHit: 叫び声が届いてからの秒数
// glitch: 叫ばれた直後の画面の乱れ（1 → 0）
function drawGauge(c, { value, mode, text, cracks, lives, sinceHit, glitch, time }) {
  const { w, h, pad, stand } = GAUGE;
  // 洗濯機とつなぐ脚
  c.fillStyle = '#59626c';
  for (const x of [-46, 36]) c.fillRect(x, -stand - 2, 10, stand + 4);
  c.save();
  c.translate(0, -stand);
  // 枠
  c.fillStyle = '#a9b7c0';
  c.beginPath(); c.roundRect(-w / 2, -h, w, h, 13); c.fill();
  c.fillStyle = '#f5f8f9';
  c.beginPath(); c.roundRect(-w / 2, -h, w, h - 3, 12); c.fill();
  // 画面。ここから先は画面の形に切り抜く
  c.save();
  c.beginPath(); c.roundRect(-w / 2 + pad, -h + pad - 1, w - pad * 2, h - pad * 2 - 1, 7); c.clip();
  const screen = mode === 'frozen' ? '#1c2b45' : '#13262e';
  c.fillStyle = screen;
  c.fillRect(-w / 2, -h, w, h);

  const color = { run: '#5df2c0', done: '#ffe066', frozen: '#8fb4d9' }[mode] || '#b9d3da';
  const wobble = glitch * Math.sin(time * 90) * 5; // 乱れている間、字と棒が別々に横へずれる
  const parts = { value, mode, text, cracks, lives, sinceHit, time, color, screen, wobble };
  if (mode === 'broken') drawBrokenScreen(c, time);
  else drawBar(c, parts);

  // 叫ばれた回数だけ、ヒビが増えていく
  for (const crack of cracks) drawCrack(c, crack);

  if (mode !== 'broken') drawWords(c, parts);

  if (glitch > 0) { c.fillStyle = `rgba(255,255,255,${glitch * 0.5})`; c.fillRect(-w / 2, -h, w, h); }
  c.restore();
  c.restore();
}
