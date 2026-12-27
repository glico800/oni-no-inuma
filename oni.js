// ===== 鬼（描き分けと、叫びの演出） =====
// 難易度によって、絵の鬼（oni-painted.js）とリアルな鬼（oni-real.js）を使い分ける

// half は体の前のはしまで、margin は画面の外に完全に隠れるまでの距離。stride は1歩の長さ、
// moonwalk は後ずさりをムーンウォークにするか（リアルな鬼は怖さを優先して、ふつうに後ずさる）、
// scream は叫びの演出、screamTime はその長さ（秒）
const SCREAM_TIME = 0.62; // 叫びで画面が揺れる長さ（秒）

const ONI_LOOKS = {
  painted: { draw: drawPaintedOni, half: 70, margin: 92, stride: 66, moonwalk: true, ready: () => true,
    scream: (c, m) => drawScream(c, m.x, m.y, m.t, m.W, m.H, m.u, m.calm), screamTime: SCREAM_TIME },
  real: { draw: drawRealOni, half: 98, margin: 112, stride: 58, ready: oniReady,
    scream: (c, m) => drawBlast(c, m.x, m.y, m.ground, m.t, m.W, m.H, m.u, m.calm), screamTime: BLAST_TIME },
};

// 鬼の叫び（セリフなし）。閃光 → 衝撃波 → 集中線を、SCREAM_TIME 秒で一気に見せる
// (x, y) は鬼の口、t は叫び始めてからの秒数、W と H は画面の大きさ、u は大きさの基準

function drawScream(c, x, y, t, W, H, u, calm) {
  const k = t / SCREAM_TIME;       // 進み具合 0〜1
  const fade = Math.min(1, (1 - k) * 2.5);
  const far = Math.hypot(W, H);    // 画面のどこからでも外まで届く長さ
  c.save();

  // 集中線：画面の外から鬼へ向かう、とがった線。ときどき描き直して、びりびりさせる
  const random = makeRandom(11 + (calm ? 0 : Math.floor(t * 22)) * 97);
  const count = 76;
  for (const [color, wide] of [['#ffffff', 1.9], ['#3a1414', 1]]) {
    c.fillStyle = color;
    c.globalAlpha = fade * (color === '#ffffff' ? 0.75 : 0.88);
    const line = makeRandom(Math.floor(random() * 1e6) + 1);
    c.beginPath();
    for (let i = 0; i < count; i++) {
      const a = (i + line() * 0.8) / count * Math.PI * 2;
      const inner = (112 + line() * 75 + k * 40) * u; // 鬼のまわりは空けておく
      const half = (0.004 + line() * 0.017) * wide;
      c.moveTo(x + Math.cos(a) * inner, y + Math.sin(a) * inner);
      c.lineTo(x + Math.cos(a - half) * far, y + Math.sin(a - half) * far);
      c.lineTo(x + Math.cos(a + half) * far, y + Math.sin(a + half) * far);
      c.closePath();
    }
    c.fill();
  }

  // 衝撃波：太い輪が、口から次々に広がる。最初が速く、だんだんゆるむ
  for (let i = 0; i < 4; i++) {
    const p = (t - i * 0.075) / 0.42;
    if (p <= 0 || p >= 1) continue;
    const r = (1 - (1 - p) ** 2) * 430 * u + 20 * u;
    for (const [color, w] of [['#ffffff', 30], ['#ff5a36', 17], ['#ffe07a', 6]]) {
      c.globalAlpha = (1 - p) * 0.95;
      c.strokeStyle = color;
      c.lineWidth = w * u * (1 - p * 0.55);
      c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke();
    }
  }

  // 最初の一瞬だけ、口もとを中心に白く光る
  if (t < 0.1 && !calm) {
    const flash = c.createRadialGradient(x, y, 0, x, y, 330 * u);
    flash.addColorStop(0, '#fffbe0'); flash.addColorStop(1, '#fffbe000');
    c.globalAlpha = 1 - t / 0.1;
    c.fillStyle = flash;
    c.fillRect(0, 0, W, H);
  }
  c.restore();
}

// 犬・猿・雉に追われながら洗濯機を見たときの悲鳴。こちらは「ギャーッ！」のふきだしつき
// (x, y) は鬼の口、(tx, ty) は声が飛んでいく先（洗濯機）、t は叫び始めてからの秒数
// half は画面の半分の幅。ふきだしが画面のはしや左の題名と重ならないように使う
const YELP_TIME = 0.95;

function drawYelp(c, x, y, tx, ty, t, half) {
  const alpha = Math.min(1, (YELP_TIME - t) * 4);
  // 声の輪。口から洗濯機へ、広がりながら次々に飛ぶ
  const angle = Math.atan2(ty - y, tx - x), dist = Math.hypot(tx - x, ty - y);
  c.save();
  c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const k = (t - i * 0.085) / 0.32;
    if (k < 0.4 || k >= 1) continue; // 鬼の体に重なると笑った口に見えるので、足もとから先だけ描く
    const px = x + Math.cos(angle) * dist * k, py = y + Math.sin(angle) * dist * k;
    const r = 34 + k * 50;
    c.globalAlpha = alpha;
    for (const [color, w] of [['#ffffff', 8], ['#e8392e', 4]]) {
      c.strokeStyle = color;
      c.lineWidth = w;
      c.beginPath(); c.arc(px - Math.cos(angle) * r, py - Math.sin(angle) * r, r, angle - 0.6, angle + 0.6); c.stroke();
    }
  }
  c.restore();
  // ギザギザのふきだし
  const pop = Math.min(1, t * 8) * (1 + Math.sin(t * 60) * 0.025);
  const bx = Math.max(-half + 128, Math.min(half - 88, x + 10)), by = y - 104;
  c.save();
  c.globalAlpha = alpha;
  c.translate(bx, by);
  c.scale(pop, pop);
  c.rotate(-0.05);
  c.beginPath();
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * Math.PI * 2, r = i % 2 ? 1 : 1.24 + (i * 7 % 5) * 0.035;
    c.lineTo(Math.cos(a) * 66 * r, Math.sin(a) * 26 * r);
  }
  c.closePath();
  c.lineJoin = 'round';
  c.fillStyle = '#ffffff'; c.strokeStyle = '#3a1a1a'; c.lineWidth = 3;
  c.fill(); c.stroke();
  drawMark(c, 'ギャーッ！', 3, 1, 1, '#e8392e', 24);
  c.restore();
}

// 「！」や操作ヒントなど、白いふちどりの文字
function drawMark(c, text, x, y, s, color, size = 46) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.font = `900 ${size}px "Hiragino Maru Gothic ProN", "Hiragino Sans", "Yu Gothic", sans-serif`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.lineJoin = 'round';
  c.lineWidth = size * 0.2;
  c.strokeStyle = '#fff';
  c.fillStyle = color;
  c.strokeText(text, 0, 0);
  c.fillText(text, 0, 0);
  c.restore();
}
