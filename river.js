// ===== 川と、水を汲むホース =====

// 川岸の線。まっすぐだと人工的なので、少しうねらせる
const bankWave = x => Math.sin(x / 61) * 3.5 + Math.sin(x / 23 + 1) * 1.5;

// 動かない部分（土手・水の色・石）。背景と一緒に1回だけ描く。riverY は川岸の高さ
function drawRiverBase(c, W, H, u, riverY) {
  const random = makeRandom(31);
  const edge = dy => {
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x <= W + 8; x += 8) c.lineTo(x, riverY + (dy + bankWave(x / u)) * u);
    c.lineTo(W, H);
    c.closePath();
  };
  c.fillStyle = '#8a6b41'; edge(-5); c.fill(); // 土手の土
  c.fillStyle = '#5f4a2f'; edge(3); c.fill();
  c.fillStyle = '#6db4c5';
  edge(8); c.fill();
  // 岸の石
  for (let i = 0; i < W / u / 17; i++) {
    const x = random() * W, r = (5 + random() * 8) * u;
    const y = riverY + (5 + bankWave(x / u)) * u;
    c.fillStyle = i % 3 ? '#8f978f' : '#a3aaa1';
    c.beginPath(); c.ellipse(x, y, r, r * 0.62, 0, 0, 7); c.fill();
  }
  // 岸の草
  for (let i = 0; i < W / u / 11; i++) {
    const x = random() * W;
    drawGrass(c, x, riverY + (bankWave(x / u) - 3) * u, (0.7 + random() * 0.5) * u, random() < 0.5 ? '#4f7a3c' : '#86ab56');
  }
}

// 右へ流れていく光のすじ
function drawRiverFlow(c, W, H, u, riverY, time) {
  c.lineCap = 'round';
  const rows = Math.ceil((H - riverY) / (15 * u));
  for (let r = 1; r <= rows; r++) {
    const y = riverY + (r * 15 + 6) * u;
    const speed = (26 + r * 7) * u; // 手前ほど速く流れて見える
    const gap = 118 * u;
    c.strokeStyle = r % 2 ? '#ffffff66' : '#c9f0f277';
    c.lineWidth = (1.4 + r * 0.25) * u;
    c.beginPath();
    for (let x = (time * speed + r * 71 * u) % gap - gap; x < W + gap; x += gap) {
      const len = (22 + (r * 13) % 26) * u;
      c.moveTo(x, y);
      c.quadraticCurveTo(x + len / 2, y - 4 * u * Math.sin(time * 1.6 + r), x + len, y);
    }
    c.stroke();
  }
}

// 洗濯機の左から川へのびる、透明なホース。
// (sx, sy) は洗濯機側のつけ根、(ex, ey) は川に沈んだ先。flow は水の勢い(0〜1)、turn は流れた量
function drawHose(c, sx, sy, ex, ey, flow, turn, time) {
  // 吸い込み口のまわりの波紋
  c.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const t = (time * 0.8 + i / 3) % 1;
    c.strokeStyle = `rgba(255,255,255,${(1 - t) * (0.25 + flow * 0.6)})`;
    // 汲んでいるときは内側へ吸い込まれ、止まっているときは静かに広がる
    const r = flow > 0.3 ? 30 * (1 - t) + 6 : 8 + t * 16;
    c.beginPath(); c.ellipse(ex, ey, r, r * 0.33, 0, 0, 7); c.stroke();
  }

  const sway = Math.sin(time * 23) * 1.4 * flow; // 水が通るとホースがふるえる
  const p = [[sx, sy], [sx - 46, sy - 26 + sway], [ex - 6 + sway, ey - 96], [ex, ey]];
  const trace = () => { c.beginPath(); c.moveTo(...p[0]); c.bezierCurveTo(...p[1], ...p[2], ...p[3]); };
  c.lineCap = 'butt';
  for (const [color, w] of [['#4c7f93', 17], ['#d8eef2', 13]]) {
    c.strokeStyle = color; c.lineWidth = w; trace(); c.stroke();
  }
  // 中を通る水。ホースいっぱいの水色に、細い流れの筋だけをすべらせる（太い点線にすると、固形物が流れて見える）
  if (flow > 0.02) {
    c.save();
    c.globalAlpha = Math.min(1, flow * 1.5);
    c.strokeStyle = '#7cc8e2'; c.lineWidth = 13; trace(); c.stroke();
    c.lineCap = 'round';
    c.strokeStyle = '#b4e3f1'; c.lineWidth = 1.5;
    // [横のずれ, 筋の長さ, すき間, 出だしのずれ]
    for (const [side, long, gap, shift] of [[0.5, 58, 34, 0], [4, 40, 52, 47]]) {
      c.setLineDash([long, gap]);
      c.lineDashOffset = turn * 150 + shift; // 線は洗濯機側から引くので、プラスで川→洗濯機の向き
      c.save(); c.translate(side, side * 0.6); trace(); c.stroke(); c.restore();
    }
    c.restore();
  }
  c.strokeStyle = '#ffffffb0'; c.lineWidth = 2.4;
  c.save(); c.translate(-3, -1); trace(); c.stroke(); c.restore();

  // 洗濯機側の金具
  c.fillStyle = '#8b9ba6';
  c.beginPath(); c.roundRect(sx - 9, sy - 11, 17, 22, 4); c.fill();
  // 沈んだ先に水をかぶせる
  c.fillStyle = '#74bccad0';
  c.beginPath(); c.ellipse(ex, ey + 3, 13, 5, 0, 0, 7); c.fill();
}
