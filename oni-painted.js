// ===== 絵の鬼（やさしい・ふつう・むずかしい） =====
// 昔話に出てくる怖い赤鬼。右向きが基本で、足もとのまんなかが (0, 0)、背の高さは約200。

const ONI_COLOR = { skin: '#d9503c', dark: '#a93329', line: '#6f1f1c', hair: '#2e2530' };

// ふたつの関節をもつ手足。角度は「真下が0、前（右）がプラス」のラジアン。先の位置を返す
// w1 はつけ根、w2 は先の太さ。先へ向かって少しずつ細くなる
function limb(c, x, y, a1, l1, a2, l2, w1, w2, color) {
  const kx = x + Math.sin(a1) * l1, ky = y + Math.cos(a1) * l1;
  const ex = kx + Math.sin(a2) * l2, ey = ky + Math.cos(a2) * l2;
  const mid = (w1 + w2) / 2;
  c.fillStyle = color;
  for (const [px, py, qx, qy, a, p, q] of [[x, y, kx, ky, a1, w1, mid], [kx, ky, ex, ey, a2, mid, w2]]) {
    const dx = Math.cos(a) / 2, dy = -Math.sin(a) / 2; // 手足の向きに直角
    c.beginPath();
    c.moveTo(px + dx * p, py + dy * p); c.lineTo(qx + dx * q, qy + dy * q);
    c.lineTo(qx - dx * q, qy - dy * q); c.lineTo(px - dx * p, py - dy * p);
    c.fill();
    c.beginPath(); c.arc(px, py, p / 2, 0, 7); c.fill();
    c.beginPath(); c.arc(qx, qy, q / 2, 0, 7); c.fill();
  }
  return [ex, ey, kx, ky];
}

const FOOT = new Path2D('M-13 -9 Q-17 6 -9 11 L25 11 Q32 9 29 1 Q24 -7 9 -9Z');
function drawOniLeg(c, swing, lift, color, line, slide = 0) {
  // swing: 前後の振り(-1〜1)、lift: 足を上げる量(0〜1)、slide: ムーンウォーク中か(0〜1)。上げる足は、つま先を地面につけたまま、かかとだけ浮かせる
  const thigh = swing * 0.42 + lift * 0.4;
  const shin = swing * 0.42 - lift * 0.75;
  const [x, y, kx, ky] = limb(c, swing * 5, -62, thigh, 28, shin, 25, 35, 22, color);
  // ひざのしわ
  c.strokeStyle = line; c.lineWidth = 2.4; c.lineCap = 'round';
  c.beginPath(); c.arc(kx + 3, ky - 1, 6, 0.4, 2.2); c.stroke();
  // 足の甲と、とがった爪
  c.save();
  c.translate(x + 1, y + 2);
  c.rotate(lift * (slide * 1.15 - 0.25));
  c.fillStyle = color; c.fill(FOOT);
  c.beginPath(); c.moveTo(12, 0); c.lineTo(14, 4); c.moveTo(20, 0); c.lineTo(21.5, 4); c.stroke();
  c.fillStyle = '#fff0cf';
  for (const i of [0, 1, 2]) {
    const left = 9 + i * 7.5;
    c.beginPath(); c.moveTo(left - 3, 11); c.quadraticCurveTo(left - 2, 3, left + 1.5, 4); c.quadraticCurveTo(left + 6, 5, left + 6, 11); c.fill();
  }
  // 足首の輪
  c.fillStyle = '#e0b45c'; c.beginPath(); c.roundRect(-14, -16, 25, 6.5, 3); c.fill();
  c.restore();
}

// にぎり拳。指の線と、手首の輪つき。angle は腕の向き
function drawFist(c, x, y, r, angle, color, line) {
  c.save();
  c.translate(x, y);
  c.rotate(angle);
  c.fillStyle = '#e0b45c'; c.beginPath(); c.roundRect(-r * 0.86, -r * 1.35, r * 1.72, 6.5, 3); c.fill();
  c.fillStyle = color; c.beginPath(); c.roundRect(-r, -r * 0.85, r * 2, r * 1.8, r * 0.72); c.fill();
  c.strokeStyle = line; c.lineWidth = 2.2; c.lineCap = 'round';
  c.beginPath();
  for (const k of [-0.45, 0, 0.45]) { c.moveTo(r * k, r * 0.88); c.lineTo(r * k, r * 0.32); }
  c.stroke();
  c.restore();
}

// 金棒。にぎっている手が (0, 0)
function drawClub(c) {
  c.fillStyle = '#4b4650';
  c.fill(new Path2D('M-5.5 15 L5.5 15 L16 -90 Q14 -103 0 -103 Q-14 -103 -16 -90Z'));
  // 面の境目と、巻いた鉄の帯
  c.fillStyle = '#625c6a';
  c.fill(new Path2D('M-1.5 -22 L2.5 -22 L6 -96 L-5 -96Z'));
  c.fillStyle = '#2f2b33';
  for (const [cy, w] of [[-98, 13], [-24, 9.5]]) { c.beginPath(); c.roundRect(-w, cy, w * 2, 5, 2); c.fill(); }
  // とがったトゲ。両はしは輪郭から飛び出す
  c.fillStyle = '#c9c3cc';
  for (let i = 0; i < 5; i++) {
    const cy = -34 - i * 13, w = 7 - cy * 0.09;
    c.beginPath();
    c.moveTo(-w + 1, cy - 4); c.lineTo(-w - 6, cy); c.lineTo(-w + 1, cy + 4);
    c.moveTo(w - 1, cy - 4); c.lineTo(w + 6, cy); c.lineTo(w - 1, cy + 4);
    c.moveTo(-4, cy - 6.5); c.lineTo(0, cy - 11); c.lineTo(4, cy - 6.5); c.lineTo(0, cy - 2);
    c.fill();
  }
  // 持ち手に巻いた布と、柄の先
  c.fillStyle = '#8a5a3c'; c.fillRect(-6, -10, 12, 22);
  c.strokeStyle = '#6b4630'; c.lineWidth = 1.8;
  c.beginPath(); for (const cy of [-7, -1, 5]) { c.moveTo(-6, cy + 4); c.lineTo(6, cy); } c.stroke();
  c.fillStyle = '#2f2b33'; c.beginPath(); c.arc(0, 16, 7.5, 0, 7); c.fill();
}

// 虎柄の腰巻き
function drawTigerPants(c, sway) {
  const cloth = new Path2D('M-45 -88 Q0 -74 45 -88 L50 -50 L43 -55 L38 -48 L32 -55 L26 -42 L19 -51 L13 -46 L8 -52 L1 -38 L-6 -50 L-12 -46 L-18 -53 L-25 -41 L-32 -54 L-39 -47 L-43 -54 L-51 -47Z');
  c.save();
  c.translate(sway, 0);
  c.fillStyle = '#f0b93a';
  c.fill(cloth);
  c.clip(cloth);
  c.fillStyle = c.strokeStyle = '#3b2a22';
  c.lineWidth = 3;
  for (const [x, y, r] of [[-38, -72, .3], [-22, -60, -.2], [-8, -72, .2], [7, -58, -.3], [20, -72, .2], [36, -64, -.2], [-40, -54, .1]]) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.beginPath();
    c.moveTo(-3, -11); c.quadraticCurveTo(7, 0, -2, 12); c.quadraticCurveTo(1, 0, -3, -11);
    c.stroke(); c.fill();
    c.restore();
  }
  c.restore();
  // しばった縄の帯
  c.save();
  c.translate(sway, 0);
  c.lineCap = 'round';
  c.strokeStyle = '#d9b98a'; c.lineWidth = 7;
  c.beginPath(); c.moveTo(-43, -87); c.quadraticCurveTo(0, -73, 43, -87); c.stroke();
  c.strokeStyle = '#a87c52'; c.lineWidth = 1.8;
  c.beginPath();
  for (let i = -5; i <= 5; i++) { const cy = -80 - (i / 5) ** 2 * 6.5; c.moveTo(i * 8 - 2, cy + 3); c.lineTo(i * 8 + 2, cy - 3); }
  c.stroke();
  c.restore();
}

// いつもの怖い顔。目は進む方向を見ている
function drawScaryFace(c, blink) {
  for (const [x, w] of [[-3, 11], [26, 9.5]]) {
    c.save();
    c.translate(x, -7);
    c.scale(1, blink ? 0.1 : 1);
    c.fillStyle = '#fffbe9';
    c.beginPath(); c.ellipse(0, 0, w, 10.5, 0, 0, 7); c.fill();
    c.fillStyle = '#241a1c';
    c.beginPath(); c.arc(4, 1, 4.4, 0, 7); c.fill();
    c.restore();
  }
  // 上まぶた。まっすぐ切って、にらみをきかせる
  c.fillStyle = ONI_COLOR.skin;
  c.fill(new Path2D('M-17 -21 L10 -21 L9 -11 L-16 -17Z M14 -21 L40 -21 L38 -17 L16 -11Z'));
  // 毛先がぎざぎざの太い眉と、眉間のしわ
  c.fillStyle = ONI_COLOR.hair;
  c.fill(new Path2D('M-19 -24 L-22 -30 L-14 -28 L-13 -33 L-6 -27 L-3 -30 L8 -18 L7 -11 Q-6 -18 -19 -24Z M39 -24 L43 -29 L35 -28 L33 -32 L28 -26 L25 -29 L17 -18 L18 -11 Q28 -18 39 -24Z'));
  c.strokeStyle = ONI_COLOR.dark; c.lineWidth = 2.2; c.lineCap = 'round';
  c.beginPath(); c.moveTo(10, -28); c.lineTo(11, -20); c.moveTo(16, -28); c.lineTo(15, -20); c.stroke();
  drawNose(c);
  // 食いしばった口と、下から突き出た牙
  c.fillStyle = '#5b1518';
  const mouth = new Path2D('M-10 21 Q12 15 34 20 Q37 30 30 31 Q12 34 -6 31 Q-13 29 -10 21Z');
  c.fill(mouth);
  c.save();
  c.clip(mouth);
  c.fillStyle = '#f3e3bd'; c.fillRect(-14, 14, 52, 9.5); c.fillRect(-14, 26.5, 52, 8);
  c.strokeStyle = '#5b1518'; c.lineWidth = 1.6;
  c.beginPath();
  for (let x = -6; x < 36; x += 7) { c.moveTo(x, 14); c.lineTo(x, 24); c.moveTo(x + 3, 26); c.lineTo(x + 3, 35); }
  c.stroke();
  c.restore();
  c.fillStyle = '#fffbe9';
  c.fill(new Path2D('M-9 31 Q-10 19 -5 9 Q1 19 1 31Z M22 31 Q22 19 28 9 Q33 19 32 31Z'));
  // ほうれい線
  c.strokeStyle = ONI_COLOR.dark; c.lineWidth = 2.2;
  c.beginPath(); c.moveTo(1, 11); c.quadraticCurveTo(-11, 13, -15, 23); c.stroke();
}

function drawNose(c) {
  c.fillStyle = ONI_COLOR.dark;
  c.fill(new Path2D('M3 10 Q2 3 9 2 Q15 -6 22 2 Q29 3 27 10 Q22 15 15 13 Q8 15 3 10Z')); // 小鼻のふくらんだ鼻
  c.fillStyle = ONI_COLOR.line;
  c.beginPath(); c.ellipse(9.5, 10, 2.4, 1.6, 0.3, 0, 7); c.ellipse(21, 10, 2.2, 1.6, -0.3, 0, 7); c.fill();
}

// 犬・猿・雉に追われたり、動く洗濯機を見たりして、怖がる顔
function drawScaredFace(c, time) {
  // まんまるに見開いた目と、点になった瞳
  for (const x of [-4, 27]) {
    c.fillStyle = '#fffbe9';
    c.beginPath(); c.arc(x, -8, 12.5, 0, 7); c.fill();
    c.fillStyle = '#241a1c';
    c.beginPath(); c.arc(x + Math.sin(time * 40) * 0.8, -8, 2.6, 0, 7); c.fill();
  }
  // 困った「ハ」の字まゆ
  c.fillStyle = ONI_COLOR.hair;
  c.fill(new Path2D('M-22 -18 L-20 -25 L-14 -25 L-12 -31 L-6 -29 L1 -34 L2 -27 Q-9 -26 -22 -18Z M43 -17 L41 -24 L36 -24 L34 -30 L28 -29 L22 -33 L21 -26 Q32 -26 43 -17Z'));
  drawNose(c);
  // 大きく開いた口
  const open = 9 + Math.sin(time * 22) * 2;
  c.fillStyle = '#5b1518';
  c.beginPath(); c.ellipse(12, 26, 17, open, 0, 0, 7); c.fill();
  c.fillStyle = '#e8737a';
  c.beginPath(); c.ellipse(12, 26 + open * 0.5, 10, open * 0.42, 0, 0, 7); c.fill();
  c.fillStyle = '#fffbe9';
  for (const x of [1, 23]) {
    c.beginPath(); c.moveTo(x - 4, 27 + open * 0.7); c.lineTo(x + 4, 27 + open * 0.7); c.lineTo(x, 22); c.fill();
  }
  // 涙は後ろへ流れて消える
  c.fillStyle = '#8fdcf7';
  for (let i = 0; i < 6; i++) {
    const t = (time * 2.1 + i / 6) % 1;
    c.globalAlpha = 1 - t;
    c.beginPath(); c.ellipse(-16 - t * 62, -2 - Math.sin(t * 3) * 18 + (i % 2) * 9, 7 - t * 2, 4.5 - t, 0.3, 0, 7); c.fill();
  }
  c.globalAlpha = 1;
}

function drawOniHead(c, blink, fear, time) {
  // もじゃもじゃ髪（後ろ）
  c.fillStyle = ONI_COLOR.hair;
  for (const [x, y, r] of [[-36, -8, 17], [-35, 14, 14], [-30, -30, 18], [-11, -41, 18], [12, -42, 17], [31, -31, 14]]) {
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  // 髪のうねり
  const curls = (color, list) => {
    c.strokeStyle = color; c.lineWidth = 2; c.lineCap = 'round';
    c.beginPath();
    for (const [x, y, r] of list) { c.moveTo(x + r, y); c.arc(x, y, r, 0, Math.PI * 1.45, true); }
    c.stroke();
  };
  curls('#584a5e', [[-41, -10, 6], [-39, 13, 5], [-35, -33, 6.5], [-14, -48, 6], [13, -49, 6], [34, -34, 5]]);
  // 角
  for (const [x, tilt] of [[-14, -0.22], [22, 0.2]]) {
    c.save();
    c.translate(x, -44);
    c.rotate(tilt);
    c.fillStyle = '#f0d592';
    c.beginPath();
    c.moveTo(-10, 6); c.quadraticCurveTo(-7, -20, 2, -36); c.quadraticCurveTo(9, -18, 10, 6);
    c.fill();
    c.strokeStyle = '#b98a3f'; c.lineWidth = 1.6;
    c.beginPath(); c.moveTo(-8, -4); c.quadraticCurveTo(1, 0, 9, -4); c.moveTo(-6, -14); c.quadraticCurveTo(1, -11, 7, -14); c.moveTo(-3, -23); c.quadraticCurveTo(1, -21, 5, -23); c.stroke();
    c.restore();
  }
  // 顔
  c.fillStyle = ONI_COLOR.skin;
  c.beginPath();
  c.moveTo(-36, -8); // えらの張った顔
  c.bezierCurveTo(-36, -46, 42, -48, 43, -8);
  c.bezierCurveTo(44, 8, 46, 20, 40, 30);
  c.quadraticCurveTo(32, 41, 12, 41);
  c.quadraticCurveTo(-18, 41, -26, 30);
  c.bezierCurveTo(-34, 20, -36, 8, -36, -8);
  c.strokeStyle = ONI_COLOR.dark; c.lineWidth = 5; c.stroke(); // 胴と同じ色なので、あごの線で分ける
  c.fill();
  // 前髪
  c.fillStyle = ONI_COLOR.hair;
  for (const [x, y, r] of [[-24, -31, 12], [-7, -37, 11], [10, -37, 11], [26, -29, 9]]) {
    c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
  }
  curls('#584a5e', [[-25, -32, 4.5], [-8, -38, 4], [9, -38, 4]]);
  // とがった耳と、金の輪
  c.fillStyle = ONI_COLOR.skin;
  c.fill(new Path2D('M-31 -7 Q-46 -18 -52 -14 Q-52 4 -34 15 Q-28 12 -29 4Z'));
  c.fillStyle = ONI_COLOR.dark;
  c.fill(new Path2D('M-34 -2 Q-43 -9 -46 -8 Q-45 2 -35 9 Q-37 4 -34 -2Z'));
  c.strokeStyle = '#e0b45c'; c.lineWidth = 2.6;
  c.beginPath(); c.arc(-36, 18, 4.5, 0, 7); c.stroke();

  if (fear) drawScaredFace(c, time);
  else drawScaryFace(c, blink);
}

// 鬼の全身
// pose: { phase: 歩きの位相, move: 歩いている度合い(0〜1), face: 向き(1=右, -1=左。途中の値は振り向き中),
//         fear: 怖がっているか（逃げる・叫ぶ）, lean: 前のめり(0〜1) }
function drawPaintedOni(c, x, y, s, pose, time) {
  const { phase, move, face, fear, lean, slide } = pose;
  const swing = Math.sin(phase) * move;
  const step = Math.cos(phase) * move;
  const lift = v => Math.max(0, v);
  // 足がそろうとき体が高くなる。止まっているときは静かに息をする
  // ムーンウォークでは、頭の高さを変えずにすーっとすべる
  const bob = Math.abs(step) * 5 * (1 - slide) + (1 - move) * (1 + Math.sin(time * 2.4));

  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = '#5a3b1f44';
  c.beginPath(); c.ellipse(4, 3, 62, 11, 0, 0, 7); c.fill();
  // 紙がくるっと裏返るように振り向く（完全にぺちゃんこにはしない）
  c.scale(Math.abs(face) < 0.15 ? 0.15 : face, 1);

  c.rotate(lean * 0.16 - slide * 0.07); // ダッシュは前のめり。ムーンウォークは少しのけぞる

  // 奥の足 → 奥の腕 → 胴 → 手前の足 → 腰巻き → 頭 → 手前の腕、の順に重ねる
  c.save();
  c.translate(12, -bob * 0.4);
  drawOniLeg(c, -swing, lift(-step) * (1 - slide * 0.25), ONI_COLOR.dark, ONI_COLOR.line, slide);
  c.restore();

  c.translate(0, -bob);
  // 奥の腕と、かついだ金棒
  c.save();
  c.translate(56, -104);
  c.rotate(0.3 + swing * (fear ? 0.2 : 0.04));
  drawClub(c);
  c.restore();
  limb(c, 33, -123, 0.75, 26, 1.0, 13, 30, 20, ONI_COLOR.dark);
  drawFist(c, 60, -99, 13, -0.95, ONI_COLOR.dark, ONI_COLOR.line);

  // 胴。肩が張って、腰で締まった形
  c.fillStyle = ONI_COLOR.skin;
  c.fill(new Path2D('M-38 -136 C-58 -126 -54 -96 -43 -78 L-42 -58 Q0 -46 42 -58 L43 -78 C56 -98 58 -128 40 -137 Q0 -150 -38 -136Z'));
  // 胸・腹筋・わき腹の線と、へそ
  c.strokeStyle = ONI_COLOR.dark;
  c.lineWidth = 3;
  c.lineCap = 'round';
  c.stroke(new Path2D('M-22 -113 Q-16 -101 0 -102 Q10 -102 14 -108 Q18 -102 27 -102 Q40 -102 43 -113 M14 -108 L14 -118'));
  c.lineWidth = 2.4;
  c.stroke(new Path2D('M14 -97 L14 -92 M2 -91 Q8 -88 13 -90 M27 -91 Q21 -88 15 -90 M-38 -94 L-31 -91 M-37 -88 L-31 -86'));
  // 胸毛
  c.strokeStyle = ONI_COLOR.hair; c.lineWidth = 1.8;
  c.stroke(new Path2D('M9 -120 L11 -115 M14 -123 L14 -117 M19 -120 L17 -115'));

  c.save();
  c.translate(-13, bob * 0.6);
  drawOniLeg(c, swing, lift(step) * (1 - slide * 0.25), ONI_COLOR.skin, ONI_COLOR.dark, slide);
  c.restore();
  drawTigerPants(c, swing * 1.5);

  c.save();
  c.translate(6, -158 + Math.sin(phase * 2) * 1.5 * move);
  c.rotate(swing * 0.025);
  drawOniHead(c, time % 3.4 < 0.12, fear, time);
  c.restore();

  // 手前の腕は足と逆に振る。怖いときは振り上げてばたばた
  const wave = Math.sin(time * 24) * 0.25;
  const { skin, dark } = ONI_COLOR;
  const angles = fear ? [-2.0 + wave, 31, -2.9 + wave, 25] : [-swing * 0.5 - 0.15, 32, -swing * 0.5 + 0.3, 24];
  limb(c, -39, -121, ...angles, 38, 28, dark); // ひとまわり大きく敷いて、胴との境目の線にする
  const [hx, hy, ex, ey] = limb(c, -39, -121, ...angles, 33, 23, skin);
  // 力こぶと、ひじの線
  c.strokeStyle = dark; c.lineWidth = 2.4;
  c.beginPath();
  c.arc((ex - 39) / 2 + 2, (ey - 121) / 2, 9, fear ? 2.4 : -0.7, fear ? 4 : 0.9);
  c.stroke();
  if (fear) drawFist(c, hx, hy - 4, 15, Math.PI + 0.24 - wave, skin, dark);
  else drawFist(c, hx, hy + 5, 15, swing * 0.5 - 0.3, skin, dark);
  c.restore();
}
