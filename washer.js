// ===== ドラム式洗濯機 =====
// 洗濯機は底のまんなかが (0, 0)。横 176、高さ 196。

const WASHER = { w: 176, h: 196, doorY: -88, doorR: 62 };
const CLOTH_COLORS = ['#e8675a', '#4f86c6', '#f4c14f', '#ffffff', '#63ab84', '#b887c9', '#f29bb0'];

// ドラムの中で回る洗濯物の位置。t は 0〜1 で1周
// 前半は壁にくっついて持ち上がり、後半は上からぱさっと落ちる
function tumble(t) {
  const r = 34;
  if (t < 0.62) {
    const a = Math.PI * 0.42 - (t / 0.62) * Math.PI * 1.02; // 右下 → 右 → 上
    return [Math.cos(a) * r, Math.sin(a) * r];
  }
  const k = (t - 0.62) / 0.38;
  const a0 = Math.PI * -0.6;
  const x0 = Math.cos(a0) * r, y0 = Math.sin(a0) * r;
  const x1 = Math.cos(Math.PI * 0.42) * r, y1 = Math.sin(Math.PI * 0.42) * r;
  return [x0 + (x1 - x0) * k - Math.sin(k * Math.PI) * 17, y0 + (y1 - y0) * k * k];
}

// 慌てたときだけパネルに出る顔。mood は 'panic'（あわあわ）か 'frozen'（目を回した）
// 下の丸いドアが、ちょうど開いた口に見える
function drawWasherFace(c, mood, time) {
  c.fillStyle = '#263340';
  c.beginPath(); c.roundRect(-72, -190, 144, 38, 14); c.fill();
  c.lineCap = c.lineJoin = 'round';
  for (const side of [-1, 1]) {
    const x = side * 30, y = -171;
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(x, y, 17, 15, 0, 0, 7); c.fill();
    c.fillStyle = c.strokeStyle = '#263340';
    if (mood === 'panic') { // 見開いた目と、泳ぐ瞳
      c.beginPath(); c.arc(x + Math.sin(time * 27) * 8, y + Math.cos(time * 19) * 2, 4.5, 0, 7); c.fill();
    } else { // 目を回して、ぐるぐる渦巻き
      c.lineWidth = 2.6;
      c.beginPath();
      for (let i = 0; i <= 44; i++) {
        const a = i / 44 * Math.PI * 5, r = 0.6 + i / 44 * 12;
        c.lineTo(x + Math.cos(a + time * 7) * r, y + Math.sin(a + time * 7) * r);
      }
      c.stroke();
    }
  }
}

// しずく形の汗。(x, y) がまんなか、angle の向きに飛ぶ
function drawDrop(c, x, y, r, angle) {
  c.save();
  c.translate(x, y);
  c.rotate(angle + Math.PI / 2);
  const drop = new Path2D(`M0 ${-r * 1.9} C${r * 0.5} ${-r * 0.8} ${r} ${-r * 0.3} ${r} ${r * 0.25} A${r} ${r} 0 0 1 ${-r} ${r * 0.25} C${-r} ${-r * 0.3} ${-r * 0.5} ${-r * 0.8} 0 ${-r * 1.9}Z`);
  c.lineWidth = 2.5; c.strokeStyle = '#ffffff'; c.stroke(drop);
  c.fillStyle = '#4db4ea'; c.fill(drop);
  c.fillStyle = '#d9f3ff';
  c.beginPath(); c.ellipse(-r * 0.35, r * 0.2, r * 0.22, r * 0.42, 0, 0, 7); c.fill();
  c.restore();
}

// 洗濯機の肩から左右へ飛び散る汗と、前をつーっと垂れる汗。(x, y) は天板のまんなか
function drawSweat(c, x, y, t, alpha) {
  c.save();
  c.globalAlpha = alpha;
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    const k = (t * 2.3 + i * 0.29) % 1;
    if (t * 2.3 + i * 0.29 < 0.3) continue;
    const vx = 26 + (i * 13) % 30, vy = 46 + (i * 17) % 26;
    const px = x + side * (62 + vx * k), py = y + 4 - vy * k + 52 * k * k;
    c.globalAlpha = alpha * Math.min(1, (1 - k) * 3);
    drawDrop(c, px, py, 5.5 + (i % 3) * 1.3, Math.atan2(vy - 104 * k, -side * vx)); // とがったほうが後ろ
  }
  c.globalAlpha = alpha;
  drawDrop(c, x - 71, y + 48 + (t * 46) % 60, 8, -Math.PI / 2);
  drawDrop(c, x + 72, y + 52 + (t * 38 + 25) % 60, 6.5, -Math.PI / 2);
  c.restore();
}

// spin: 回る勢い(0〜1)、turn: ドラムが回った量（1で1周）、on: 電源、boost: 速さ(1〜4倍)、mood: 慌てているときの表情
function drawWasher(c, spin, turn, on, boost, time, mood) {
  const { w, h, doorY, doorR } = WASHER;
  c.fillStyle = '#27401f55';
  c.beginPath(); c.ellipse(0, 2, w * 0.6, 15, 0, 0, 7); c.fill();

  // 回っている間、がたがた震える
  c.save();
  const shake = spin * (0.4 + boost * 0.6); // 速いほど激しく
  c.translate(Math.sin(time * 47) * 1.3 * shake, Math.sin(time * 61) * 0.8 * shake);

  // 足と本体
  c.fillStyle = '#59626c';
  for (const x of [-66, 48]) c.fillRect(x, -8, 18, 9);
  c.fillStyle = '#b6c3cb';
  c.beginPath(); c.roundRect(-w / 2, -h, w, h - 5, 17); c.fill();
  const g = c.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, '#f1f5f6'); g.addColorStop(0.25, '#ffffff'); g.addColorStop(0.8, '#f3f6f7'); g.addColorStop(1, '#d3dde2');
  c.fillStyle = g;
  c.beginPath(); c.roundRect(-w / 2, -h, w, h - 10, 17); c.fill();
  // 天板の光
  c.strokeStyle = '#ffffff'; c.lineWidth = 3; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-w / 2 + 17, -h + 3); c.lineTo(w / 2 - 17, -h + 3); c.stroke();

  // 操作パネル：洗剤入れ、速さの表示、つまみ
  c.fillStyle = '#e2e9ec';
  c.beginPath(); c.roundRect(-76, -184, 46, 23, 5); c.fill();
  c.fillStyle = '#b9c6cd';
  c.beginPath(); c.roundRect(-63, -168, 20, 3.5, 2); c.fill();
  c.fillStyle = '#263340';
  c.beginPath(); c.roundRect(-22, -184, 58, 23, 6); c.fill();
  // 「×1.8」のような速さ。速くなるにつれて緑 → 黄 → 赤。止めても速さは残るので、光ったまま
  c.fillStyle = !on && boost === 1 ? '#5d6f7d' : boost < 2 ? '#7df0c0' : boost < 3 ? '#ffd84a' : '#ff8a6b';
  c.font = '800 15px "Hiragino Sans", "Yu Gothic", sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('×' + boost.toFixed(1), 7, -172);
  c.save();
  c.translate(59, -172.5);
  c.fillStyle = '#aebbc3'; c.beginPath(); c.arc(0, 1.5, 12, 0, 7); c.fill();
  c.fillStyle = '#f8fafb'; c.beginPath(); c.arc(0, 0, 11, 0, 7); c.fill();
  c.rotate(on ? 0.8 : -0.8);
  c.fillStyle = on ? '#2fb98a' : '#8a98a3';
  c.beginPath(); c.roundRect(-1.7, -9, 3.4, 10, 1.7); c.fill();
  c.restore();

  if (mood) drawWasherFace(c, mood, time);

  // ドア
  c.save();
  c.translate(0, doorY);
  c.fillStyle = '#9babb5'; c.beginPath(); c.arc(0, 2.5, doorR + 5, 0, 7); c.fill();
  const ring = c.createLinearGradient(-50, -60, 50, 60);
  ring.addColorStop(0, '#ffffff'); ring.addColorStop(0.45, '#c3ced5'); ring.addColorStop(0.7, '#eef3f5'); ring.addColorStop(1, '#94a4ae');
  c.fillStyle = ring; c.beginPath(); c.arc(0, 0, doorR + 4, 0, 7); c.fill();
  c.fillStyle = '#33424f'; c.beginPath(); c.arc(0, 0, doorR - 6, 0, 7); c.fill();

  // ドラムの中（ガラスの丸で切り抜く）
  c.save();
  c.beginPath(); c.arc(0, 0, doorR - 9, 0, 7); c.clip();
  const drum = c.createRadialGradient(0, -6, 6, 0, 0, 56);
  drum.addColorStop(0, '#71838f'); drum.addColorStop(1, '#a6b5be');
  c.fillStyle = drum; c.fillRect(-60, -60, 120, 120);
  // 穴と羽根はドラムと一緒に回る
  c.save();
  c.rotate(-turn * Math.PI * 2);
  c.fillStyle = '#53636e';
  for (const [r, n] of [[14, 6], [28, 12], [43, 18]]) {
    for (let i = 0; i < n; i++) {
      const a = i / n * Math.PI * 2;
      c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, 2, 0, 7); c.fill();
    }
  }
  c.fillStyle = '#c5d0d6';
  for (let i = 0; i < 3; i++) { c.rotate(Math.PI * 2 / 3); c.beginPath(); c.roundRect(-6, 38, 12, 18, 5); c.fill(); }
  c.restore();
  // 洗濯物
  CLOTH_COLORS.forEach((color, i) => {
    const [tx, ty] = tumble((turn * 0.8 + i / CLOTH_COLORS.length) % 1);
    // 止まっているときは底にたまる
    const rx = (i - 3) * 11.5, ry = 33 - Math.abs(i - 3) * 3.5 - (i % 2) * 9;
    const k = Math.min(1, spin * 1.6);
    c.save();
    c.translate(rx + (tx - rx) * k, ry + (ty - ry) * k);
    c.rotate(i * 1.7 - turn * 5);
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-17, -3);
    c.bezierCurveTo(-15, -17, -2, -11, 4, -14); c.bezierCurveTo(18, -15, 19, -2, 15, 5);
    c.bezierCurveTo(12, 17, -1, 10, -7, 13); c.bezierCurveTo(-18, 14, -20, 4, -17, -3);
    c.fill();
    c.strokeStyle = '#24344030'; c.lineWidth = 2.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-9, -4); c.quadraticCurveTo(0, 1, 7, -7); c.moveTo(-5, 7); c.quadraticCurveTo(3, 2, 9, 4); c.stroke();
    c.restore();
  });
  // 水と泡。回っている間だけたまる
  c.fillStyle = '#a5e2f277';
  c.beginPath();
  c.moveTo(-60, 60);
  for (let x = -60; x <= 60; x += 6) c.lineTo(x, 58 - spin * 34 + Math.sin(x * 0.09 + time * 9) * 4 * spin);
  c.lineTo(60, 60); c.fill();
  for (let i = 0; i < 11; i++) {
    const x = -50 + i * 10;
    drawBubble(c, x, 60 - spin * 35 + Math.sin(x * 0.09 + time * 9) * 4 * spin, (4 + (i * 7 % 5)) * spin, 0.95, false);
  }
  c.restore();

  // ガラスのつや
  c.strokeStyle = '#ffffffb0'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, 43, Math.PI * 1.08, Math.PI * 1.36); c.stroke();
  c.beginPath(); c.arc(0, 0, 43, Math.PI * 1.43, Math.PI * 1.46); c.stroke();
  // 取っ手
  c.fillStyle = '#8b9ba6'; c.beginPath(); c.roundRect(doorR - 5, -15, 12, 32, 6); c.fill();
  c.fillStyle = '#f7fafb'; c.beginPath(); c.roundRect(doorR - 5, -17, 11, 31, 5.5); c.fill();
  c.restore();
  // 固まると、血の気が引いて青くなる
  if (mood === 'frozen') {
    c.fillStyle = '#4a9be052';
    c.beginPath(); c.roundRect(-w / 2, -h, w, h - 5, 17); c.fill();
  }
  c.restore();
}

// ひよこ1羽。face は 1 で右向き、-1 で左向き
function drawChick(c, x, y, s, face, flap) {
  c.save();
  c.translate(x, y);
  c.scale(s * face, s);
  c.lineCap = c.lineJoin = 'round';
  const body = new Path2D('M-10 -1 C-15 -4 -14 -8 -13 -9 C-9 -6 -7 -7 -5 -9 C-3 -17 10 -17 11 -8 C12 -4 10 -2 9 0 C9 8 -7 9 -10 -1Z');
  c.strokeStyle = '#a8690f'; c.lineWidth = 2.6; c.stroke(body);
  c.fillStyle = '#ffd94a'; c.fill(body);
  // くちばし・目・ほっぺ・羽
  c.fillStyle = '#f0852a';
  c.beginPath(); c.moveTo(10, -10); c.lineTo(16, -7.5); c.lineTo(10, -5.5); c.fill();
  c.fillStyle = '#33231f';
  c.beginPath(); c.arc(6, -9.5, 1.7, 0, 7); c.fill();
  c.fillStyle = '#ff9d7a';
  c.beginPath(); c.ellipse(3.5, -5.6, 2, 1.3, 0, 0, 7); c.fill();
  c.fillStyle = '#f2b526';
  c.save();
  c.translate(-1, -2); c.rotate(-0.2 + flap * 0.6);
  c.beginPath(); c.ellipse(-4, 0, 5.5, 3.2, 0, 0, 7); c.fill();
  c.restore();
  c.restore();
}

// 目を回した印：頭の上を、ひよこ3羽と星3つが輪になって回る。(x, y) は輪のまんなか
function drawChicks(c, x, y, time, size) {
  const ring = Array.from({ length: 6 }, (_, i) => {
    const a = time * 3.4 + i / 6 * Math.PI * 2;
    return { i, a, depth: Math.sin(a) }; // depth は -1 が奥、1 が手前
  }).sort((p, q) => p.depth - q.depth); // 奥から順に描く
  for (const { i, a, depth } of ring) {
    const px = x + Math.cos(a) * 64 * size, py = y + depth * 8 * size;
    const s = size * (0.88 + depth * 0.14);
    if (i % 2) drawStar(c, px, py - 4, 5.5 * s, time * 3 + i);
    else drawChick(c, px, py - Math.abs(Math.sin(time * 9 + i)) * 3, s, depth > 0 ? -1 : 1, Math.sin(time * 24 + i));
  }
}

function drawStar(c, x, y, r, angle) {
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = angle + i / 10 * Math.PI * 2, k = i % 2 ? r * 0.48 : r;
    c.lineTo(x + Math.cos(a) * k, y + Math.sin(a) * k);
  }
  c.closePath();
  c.lineJoin = 'round';
  c.strokeStyle = '#c0701a'; c.lineWidth = 2.4; c.stroke();
  c.fillStyle = '#fff2a0'; c.fill();
}

// 泡1つ。clear はシャボン玉
function drawBubble(c, x, y, r, alpha, clear) {
  if (r < 0.4) return;
  c.globalAlpha = alpha;
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r);
  if (clear) { // まんなかは透けて、ふちが虹色
    g.addColorStop(0, '#ffffff30'); g.addColorStop(0.62, '#dff6ff30');
    g.addColorStop(0.82, '#ffc9ea90'); g.addColorStop(0.93, '#b5e9ffd0'); g.addColorStop(1, '#ffffffd8');
  } else {
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.7, '#f6fcff'); g.addColorStop(1, '#bfdfe8');
  }
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  c.fillStyle = '#fff';
  c.beginPath(); c.ellipse(x - r * 0.36, y - r * 0.42, r * 0.2, r * 0.12, -0.7, 0, 7); c.fill();
  c.globalAlpha = 1;
}
