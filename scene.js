// ===== 背景（山・家・道） =====
// 空と太陽は動くので sky.js で毎回描く。ここでは空の部分を透明のまま残す。
// 動かないので、画面サイズが決まったときに1回だけ描いて使い回す。

// 毎回同じ模様になる乱数（リサイズで草の位置が変わらないように）
function makeRandom(seed) {
  return () => {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  };
}

// 上から下へのグラデーションを作る小道具
function vertical(c, y0, y1, ...colors) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}

// 稜線の高さ。sin を重ねて、なだらかな山なみにする
function ridge(x, baseY, height, seed) {
  const t = x / 390 + seed;
  return baseY - height * (0.5 + (Math.sin(t * 3.1) * 0.5 + Math.sin(t * 6.7 + 1) * 0.28 + Math.sin(t * 13 + 2) * 0.08) * 0.55);
}

// 山なみを1枚描く
function drawHills(c, W, baseY, height, color0, color1, seed, bottom) {
  c.fillStyle = vertical(c, baseY - height, bottom, color0, color1);
  c.beginPath();
  c.moveTo(0, bottom);
  for (let x = 0; x <= W + 6; x += 6) c.lineTo(x, ridge(x, baseY, height, seed));
  c.lineTo(W, bottom);
  c.fill();
}

// 松の葉のかたまり1つ。小さな丸をつなげた、横長の雲の形
function pineCloud(px, py, w) {
  const path = new Path2D();
  for (const [k, r] of [[-0.78, 0.2], [-0.42, 0.29], [0, 0.34], [0.42, 0.29], [0.78, 0.2]]) {
    path.moveTo(px + (k + r) * w, py);
    path.arc(px + k * w, py, r * w, 0, Math.PI * 2);
  }
  return path;
}

// 松の木。(x, y) は根元
function drawPine(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  // 幹。根元が広がり、上へいくほど細くなる。枝は葉のかたまりへ伸びる
  c.strokeStyle = c.fillStyle = '#6b4630';
  c.lineCap = 'round';
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(-1, -34); c.quadraticCurveTo(-12, -46, -28, -46);
  c.moveTo(9, -52); c.quadraticCurveTo(20, -62, 36, -62);
  c.moveTo(9, -76); c.quadraticCurveTo(-4, -88, -20, -88);
  c.stroke();
  c.fill(new Path2D('M-15 3 Q-7 -1 -6 -12 C-7 -34 7 -50 4 -74 Q2 -94 6 -114 L12 -114 Q11 -94 14 -74 C18 -50 4 -34 7 -12 Q9 -1 18 3 Q9 1 3 4 Q-5 1 -15 3Z'));
  // 樹皮のうろこ模様
  c.strokeStyle = '#8f6447';
  c.lineWidth = 1.7;
  c.beginPath();
  for (const [bx, by] of [[-1, -8], [3, -17], [-2, -25], [4, -34], [6, -44], [10, -53], [7, -62], [11, -71], [8, -81], [9, -91]]) {
    c.moveTo(bx - 3, by - 3); c.quadraticCurveTo(bx, by + 2, bx + 3, by - 3);
  }
  c.stroke();
  for (const [px, py, w] of [[-30, -50, 32], [38, -66, 32], [-24, -92, 34], [12, -120, 32]]) {
    // 下の暗い葉 → 上の葉
    c.fillStyle = '#345c43'; c.fill(pineCloud(px, py + 4, w));
    c.fillStyle = '#4c7a50'; c.fill(pineCloud(px, py - 1, w * 0.94));
    // 松葉。扇形に開いた短い線 [横の位置, 高さ, 色]
    c.lineWidth = 1.5;
    for (const [k, h, color] of [[-0.68, 1, '#6c9860'], [-0.3, -5, '#7fab6a'], [0.1, -8, '#7fab6a'], [0.5, -4, '#6c9860'], [-0.5, 8, '#345c43'], [-0.08, 6, '#345c43'], [0.3, 7, '#345c43'], [0.76, 5, '#345c43']]) {
      c.strokeStyle = color;
      c.beginPath();
      for (let i = -2; i <= 2; i++) {
        const a = i * 0.42 - Math.PI / 2;
        c.moveTo(px + k * w, py + h);
        c.lineTo(px + k * w + Math.cos(a) * 6.5, py + h + Math.sin(a) * 6.5);
      }
      c.stroke();
    }
  }
  c.restore();
}

// かやぶき屋根の家。(x, y) は土台のまんなか
function drawHouse(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const lines = (color, width, draw) => { c.strokeStyle = color; c.lineWidth = width; c.beginPath(); draw(); c.stroke(); };
  c.lineCap = 'round';

  // 土台の石
  c.fillStyle = '#8d8b7d';
  for (const px of [-55, -30, -6, 20, 46]) { c.beginPath(); c.ellipse(px + 4, 1, 9, 4.5, 0, 0, 7); c.fill(); }
  // 土壁と、下のほうの板張り
  c.fillStyle = '#e8d3ac'; c.fillRect(-56, -54, 112, 52);
  c.fillStyle = '#b08a5e'; c.fillRect(-56, -17, 112, 14);
  lines('#8a6244', 1.2, () => { for (let i = -52; i < 56; i += 7) { c.moveTo(i, -16); c.lineTo(i, -4); } });
  // 開いた戸口。奥に、囲炉裏の火となべが見える
  c.fillStyle = '#4b3022'; c.fillRect(-14, -46, 32, 44);
  c.fillStyle = '#6b4530'; c.fillRect(-14, -11, 32, 9);
  lines('#2f1d15', 1.6, () => { c.moveTo(3, -46); c.lineTo(3, -24); });
  c.fillStyle = '#2f1d15'; c.beginPath(); c.arc(3, -22, 5.5, 0, Math.PI); c.fill();
  c.fillStyle = '#e8853c'; c.fill(new Path2D('M-3 -9 Q-4 -13 1 -15 Q2 -12 4 -14 Q9 -12 8 -9Z'));
  // のれん
  c.fillStyle = '#5b6f8f';
  for (const px of [-14, -3, 8]) { c.beginPath(); c.roundRect(px, -47, 10, 13, [0, 0, 2, 2]); c.fill(); }
  c.fillStyle = '#e9e2cf'; c.beginPath(); c.arc(2, -41, 3, 0, 7); c.fill();
  // 障子。桟を細かく、下は板
  c.fillStyle = '#6d4a33'; c.fillRect(-51, -43, 32, 27);
  for (const left of [-49, -34]) {
    c.fillStyle = '#fff3d6'; c.fillRect(left, -41, 13, 19);
    c.fillStyle = '#c19a6b'; c.fillRect(left, -21, 13, 4);
    lines('#8a6244', 1, () => {
      for (const i of [1, 2]) { c.moveTo(left + i * 4.3, -41); c.lineTo(left + i * 4.3, -22); }
      for (const i of [1, 2, 3]) { c.moveTo(left, -41 + i * 4.8); c.lineTo(left + 13, -41 + i * 4.8); }
    });
  }
  // 積んだ薪
  for (const [row, n] of [[0, 4], [1, 3], [2, 2]]) {
    for (let i = 0; i < n; i++) {
      const lx = 28 + i * 7 + row * 3.5, ly = -4 - row * 6;
      for (const [r, color] of [[3.7, '#8a6244'], [2.5, '#d9b98a'], [0.9, '#a87c52']]) { c.fillStyle = color; c.beginPath(); c.arc(lx, ly, r, 0, 7); c.fill(); }
    }
  }
  // 柱と梁
  c.fillStyle = '#6d4a33';
  for (const px of [-59, -18, 18, 54]) c.fillRect(px, -54, 5, 54);
  c.fillRect(-59, -5, 41, 4); c.fillRect(18, -50, 41, 3.5); c.fillRect(-59, -50, 41, 3.5);
  // 戸口の前の、くつぬぎ石
  c.fillStyle = '#9b9a8c'; c.beginPath(); c.roundRect(-12, -2, 28, 6, 3); c.fill();

  // 屋根。3段にふいたわらを、下の段から重ねる
  const roof = new Path2D('M-86 -46 Q-55 -75 -35 -113 Q0 -119 35 -113 Q55 -75 86 -46 Q84 -41 80 -41 Q0 -54 -80 -41 Q-84 -41 -86 -46Z');
  c.save();
  c.clip(roof);
  c.fillStyle = '#8f6c3d'; c.fillRect(-90, -125, 180, 90);
  for (const [ry, sag, color] of [[-66, 22, '#9c7846'], [-90, 14, '#a98450']]) { // 段の境目は、わらの先がぎざぎざにそろう
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(-90, -130); c.lineTo(90, -130);
    for (let i = 30; i >= -30; i--) c.lineTo(i * 3, ry + sag * (i / 30) ** 2 + (i % 2 ? 2.8 : 0));
    c.fill();
  }
  // わらのすじ。長さをばらばらに
  const straw = makeRandom(19);
  lines('#836238', 1.1, () => {
    for (let i = -24; i <= 24; i++) {
      for (let k = 0; k < 2; k++) {
        const t = straw() * 0.85, end = t + 0.08 + straw() * 0.13;
        for (const v of [t, end]) c[v === t ? 'moveTo' : 'lineTo'](i * (1.45 + 2.15 * v ** 1.35), -114 + (70 + Math.abs(i) * 0.12) * v);
      }
    }
  });
  // 軒先の、切りそろえたわらの断面
  lines('#6b4b2b', 9, () => { c.moveTo(-88, -42); c.quadraticCurveTo(0, -56, 88, -42); });
  lines('#a98450', 1.2, () => { for (let i = -26; i <= 26; i++) { const ey = -42 - 7 * (1 - (i / 27) ** 2); c.moveTo(i * 3.2, ey - 2.5); c.lineTo(i * 3.2, ey + 2.5); } });
  c.restore();
  // 煙出しの小窓
  c.fillStyle = '#5f4329'; c.fill(new Path2D('M-12 -88 Q0 -103 12 -88Z'));
  lines('#c9a56c', 1.4, () => { for (const i of [-6, 0, 6]) { c.moveTo(i, -89); c.lineTo(i, i ? -92 : -94); } });
  // 棟（てっぺん）。竹をのせて、×に組んだ丸太で押さえる
  c.fillStyle = '#5f4329'; c.beginPath(); c.roundRect(-42, -119, 84, 10, 5); c.fill();
  lines('#8a6a45', 1.3, () => { for (const ry of [-116, -112.5]) { c.moveTo(-38, ry); c.lineTo(38, ry); } });
  lines('#4b3322', 3.6, () => { for (let i = -2; i <= 2; i++) for (const k of [-4, 4]) { c.moveTo(i * 16 + k, -124); c.lineTo(i * 16 - k, -107); } });
  // 軒下の干し柿
  for (const px of [27, 35, 43, 51]) {
    lines('#6d4a33', 1, () => { c.moveTo(px, -47); c.lineTo(px, -27); });
    c.fillStyle = '#dd7a3a';
    for (const py of [-41, -34.5, -28]) { c.beginPath(); c.ellipse(px, py, 2.6, 3, 0, 0, 7); c.fill(); }
  }
  c.restore();
}

// 遠くの山に生える、小さな木。(x, y) は根元
function drawFarTree(c, x, y, s, color) {
  c.fillStyle = color;
  c.beginPath();
  for (const [px, py] of [[0, -13], [4.5, -6], [2.5, -6], [6, 0], [-6, 0], [-2.5, -6], [-4.5, -6]]) c.lineTo(x + px * s, y + py * s);
  c.fill();
}

// 低い木の柵。(x, y) はまんなかの地面
function drawFence(c, x, y, s) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = '#7d5b3f';
  for (const dy of [-19, -10]) { c.beginPath(); c.roundRect(-46, dy, 118, 4, 2); c.fill(); }
  c.fillStyle = '#6b4a33';
  c.strokeStyle = '#c9a56c'; c.lineWidth = 1.5;
  for (let i = -2; i <= 3; i++) {
    const top = i % 2 ? -24 : -27;
    c.beginPath(); c.roundRect(i * 22 - 1, top, 6, 1 - top, [3, 3, 0, 0]); c.fill();
    c.beginPath(); // しばった縄
    for (const dy of [-19, -10]) { c.moveTo(i * 22 - 2, dy); c.lineTo(i * 22 + 6, dy + 4); c.moveTo(i * 22 + 6, dy); c.lineTo(i * 22 - 2, dy + 4); }
    c.stroke();
  }
  c.restore();
}

// 草むら
function drawGrass(c, x, y, s, color) {
  c.strokeStyle = color;
  c.lineWidth = 2 * s;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = -2; i <= 2; i++) {
    c.moveTo(x + i * 2 * s, y);
    c.quadraticCurveTo(x + i * 3 * s, y - 7 * s, x + i * 6 * s, y - (13 - Math.abs(i) * 2.5) * s);
  }
  c.stroke();
}

// 野原の始まる高さ（空との境目あたり）
const fieldTop = (pathY, u) => pathY - 62 * u;

// 背景をまるごと描く。pathY は鬼の足もと、u は大きさの基準
function drawScene(c, W, H, u, pathY) {
  const random = makeRandom(77);
  const field = fieldTop(pathY, u);

  // 山は遠いほど薄く
  drawHills(c, W, field - 38 * u, 120 * u, '#c9b7ae', '#f3e0c2', 0.4, field + 20);
  drawHills(c, W, field - 14 * u, 78 * u, '#93a595', '#d9d8af', 2.1, field + 20);
  const trees = makeRandom(23);
  for (let x = 10 * u; x < W; x += (14 + trees() * 34) * u) drawFarTree(c, x, ridge(x, field - 14 * u, 78 * u, 2.1) + 3 * u, (0.6 + trees() * 0.3) * u, '#93a595');
  drawHills(c, W, field + 6 * u, 40 * u, '#6e9170', '#9db577', 4.4, field + 30);
  for (let x = 4 * u; x < W; x += (9 + trees() * 30) * u) drawFarTree(c, x, ridge(x, field + 6 * u, 40 * u, 4.4) + 4 * u, (0.8 + trees() * 0.5) * u, trees() < 0.5 ? '#648868' : '#6e9170');

  // 野原
  c.fillStyle = vertical(c, field, H, '#b3c479', '#8fae62', '#64894a');
  c.fillRect(0, field, W, H);

  drawPine(c, W / 2 - 150 * u, field + 20 * u, 0.9 * u);
  drawFence(c, W / 2 - 42 * u, field + 23 * u, 0.8 * u);
  drawHouse(c, W / 2 + 112 * u, field + 22 * u, 0.86 * u);

  // 鬼が歩く道
  c.fillStyle = vertical(c, pathY - 24 * u, pathY + 20 * u, '#d9b981', '#e9cf9b', '#c9a56c');
  c.beginPath();
  c.moveTo(0, pathY - 20 * u);
  for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, pathY - (20 + Math.sin(x / 47) * 2.5) * u);
  for (let x = W + 8; x >= -8; x -= 8) c.lineTo(x, pathY + (17 + Math.sin(x / 38 + 2) * 3) * u);
  c.fill();
  c.fillStyle = '#a8824f66';
  for (let i = 0; i < W / 9; i++) {
    c.beginPath();
    c.ellipse(random() * W, pathY + (random() * 30 - 16) * u, (1 + random() * 3) * u, (0.6 + random() * 1.2) * u, 0, 0, 7);
    c.fill();
  }

  // 手前の草。下ほど大きく
  for (let i = 0; i < W / 5; i++) {
    const t = random();
    const y = pathY + 22 * u + t * (H - pathY);
    drawGrass(c, random() * W, y, (0.55 + t * 0.7) * u, random() < 0.5 ? '#557a3e88' : '#a8c26f88');
  }
  for (let i = 0; i < W / 14; i++) drawGrass(c, random() * W, pathY - (20 - random() * 3) * u, 0.5 * u, '#6f924f');
}
