// ===== 空と太陽 =====
// 時間制限があるときは、太陽が東（左）から昇って西（右）の山に沈む。

// 2つの色を t（0〜1）で混ぜる
function mixColor(a, b, t) {
  const n = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
  const p = n(a), q = n(b);
  return `rgb(${p.map((v, i) => Math.round(v + (q[i] - v) * t)).join(',')})`;
}

// 時刻（0=朝, 1=日没）ごとの空の色 [上, まんなか, 下] と太陽の色
const SKY = [
  { at: 0,    sky: ['#f7c58a', '#fbe0b4', '#fff0d2'], sun: '#ff9d5c' },
  { at: 0.25, sky: ['#93cde6', '#c8e6ea', '#fdf3d8'], sun: '#ffdf7a' },
  { at: 0.6,  sky: ['#9bcbe0', '#d8e7dc', '#fdeec8'], sun: '#ffd566' },
  { at: 0.82, sky: ['#f0955a', '#f8bd7c', '#fde0a8'], sun: '#f4763f' },
  { at: 0.95, sky: ['#a9505f', '#e57e55', '#f7b56b'], sun: '#e4472f' },
  { at: 1,    sky: ['#3a3462', '#8a4c6f', '#d06f5c'], sun: '#c93a2c' },
];
const NIGHT = ['#12173a', '#262c5c', '#4a4a7c'];

// day … 時刻(0〜1)。null なら、いつもの夕焼け空で太陽は動かない
// night … 日没後の夜の深さ(0〜1)、field … 野原の始まる高さ
function drawSky(c, W, H, u, field, day, night, time) {
  let colors = ['#f3c98d', '#f9e0b5', '#fdf1d6'], sun = '#e9785a';
  let x = W * 0.27, y = field - 178 * u;
  if (day !== null) {
    const i = Math.max(1, SKY.findIndex(s => s.at >= day));
    const a = SKY[i - 1], b = SKY[i], t = (day - a.at) / (b.at - a.at);
    colors = a.sky.map((color, k) => mixColor(color, b.sky[k], t));
    sun = mixColor(a.sun, b.sun, t);
    // 左の山ぎわから昇って、右の山のかげへ。最後は完全に隠れる
    const angle = Math.PI * (0.13 + 0.87 * day);
    x = W * (0.5 - Math.cos(angle) * 0.4);
    y = field - 12 * u - Math.sin(angle) * Math.min(field - 66 * u, 250 * u);
  }
  c.fillStyle = vertical(c, 0, field, ...colors);
  c.fillRect(0, 0, W, H);
  if (night > 0) {
    c.globalAlpha = night;
    c.fillStyle = vertical(c, 0, field, ...NIGHT);
    c.fillRect(0, 0, W, H);
    // 星
    const random = makeRandom(9);
    c.fillStyle = '#fff8dc';
    for (let i = 0; i < 45; i++) {
      c.globalAlpha = night * (0.55 + Math.sin(time * 2 + i) * 0.35);
      c.beginPath(); c.arc(random() * W, random() * field * 0.75, (0.7 + random() * 1.1) * u, 0, 7); c.fill();
    }
    c.globalAlpha = 1;
  }
  const glow = c.createRadialGradient(x, y, 20 * u, x, y, 90 * u);
  glow.addColorStop(0, '#fff3c866'); glow.addColorStop(1, '#fff3c800');
  c.fillStyle = glow;
  c.beginPath(); c.arc(x, y, 90 * u, 0, 7); c.fill();
  c.fillStyle = sun;
  c.beginPath(); c.arc(x, y, 33 * u, 0, 7); c.fill();
}
