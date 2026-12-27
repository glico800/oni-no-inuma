// ===== 犬・猿・雉 =====
// 桃太郎のおとも。どれも右向きで、足もとのまんなかが (0, 0)。
// 左へ走らせるときは main.js で裏返して描く。run は走りの位相。

// 走る足をまとめて描く。legs は [付け根x, 付け根y, 位相のずれ]
function runLegs(c, legs, run, length, width, color) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = c.lineJoin = 'round';
  for (const [x, y, shift] of legs) {
    const a = Math.sin(run + shift) * 0.95;
    const bend = Math.max(0, Math.cos(run + shift)) * 0.7;
    const kx = x + Math.sin(a) * length * 0.5, ky = y + Math.cos(a) * length * 0.5;
    c.beginPath();
    c.moveTo(x, y); c.lineTo(kx, ky);
    c.lineTo(kx + Math.sin(a - bend) * length * 0.55, ky + Math.cos(a - bend) * length * 0.55);
    c.stroke();
  }
}

// つぶらな目。きりっとした眉つき
function heroEye(c, x, y, r) {
  c.fillStyle = '#33231f';
  c.beginPath(); c.ellipse(x, y, r, r * 1.2, 0, 0, 7); c.fill();
  c.fillStyle = '#fff';
  c.beginPath(); c.arc(x + r * 0.35, y - r * 0.4, r * 0.42, 0, 7); c.fill();
}

// 桃のしるしの鉢巻き
function headband(c, x, y, w, tilt, run) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.strokeStyle = '#fff';
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(0, -5, w, 0);
  // 後ろになびく結び目
  c.moveTo(-w, 0); c.quadraticCurveTo(-w - 8, -5 + Math.sin(run) * 3, -w - 15, 1 + Math.sin(run + 1) * 4);
  c.stroke();
  c.fillStyle = '#f58aa0';
  c.beginPath(); c.arc(w * 0.35, -3, 3.4, 0, 7); c.fill();
  c.restore();
}

function drawDog(c, run) {
  const hop = Math.abs(Math.sin(run)) * 6;
  c.save();
  c.translate(0, -hop);
  runLegs(c, [[-17, -22, 0.6], [15, -22, 3.6]], run, 23, 9, '#dcd3c4');
  // くるんと巻いたしっぽ
  c.strokeStyle = '#fffaf0'; c.lineWidth = 11; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-24, -34); c.bezierCurveTo(-42, -40, -38, -60, -25, -54); c.stroke();
  c.fillStyle = vertical(c, -48, -14, '#ffffff', '#efe6d6');
  c.beginPath(); c.ellipse(-2, -31, 28, 16, -0.08, 0, 7); c.fill();
  runLegs(c, [[-19, -22, 0], [17, -22, 3]], run, 23, 10, '#fffaf0');
  // 胸のふさふさの毛
  c.strokeStyle = '#d9cfbd'; c.lineWidth = 2;
  c.beginPath(); for (const [x, y] of [[14, -34], [19, -29], [12, -26], [-12, -38], [-19, -33]]) { c.moveTo(x, y); c.quadraticCurveTo(x + 1, y + 4, x - 3, y + 6); } c.stroke();
  // 頭
  c.translate(25, -52);
  c.rotate(-0.06 + Math.sin(run) * 0.05);
  c.fillStyle = '#e6dccb';
  c.beginPath(); c.moveTo(-17, -9); c.lineTo(-16, -30); c.lineTo(-2, -18); c.fill();
  c.fillStyle = '#fffaf0';
  c.beginPath(); c.moveTo(2, -17); c.lineTo(12, -31); c.lineTo(17, -11); c.fill();
  c.fillStyle = '#f5b9a8';
  c.beginPath(); c.moveTo(6, -17); c.lineTo(11, -26); c.lineTo(14, -14); c.fill();
  c.fillStyle = '#fffaf0';
  c.beginPath(); c.arc(0, 0, 21, 0, 7); c.fill();
  c.beginPath(); c.ellipse(15, 6, 12, 9, 0, 0, 7); c.fill();
  // わんわん吠える口
  c.fillStyle = '#c4483f';
  c.beginPath(); c.ellipse(15, 12, 7, 2.5 + Math.abs(Math.sin(run * 0.5)) * 4, 0.1, 0, 7); c.fill();
  c.fillStyle = '#33231f';
  c.beginPath(); c.ellipse(23, 1, 4.5, 3.4, 0, 0, 7); c.fill();
  heroEye(c, 8, -4, 3.6);
  c.fillStyle = '#ffab9a88';
  c.beginPath(); c.ellipse(-3, 6, 5, 3.4, 0, 0, 7); c.fill();
  headband(c, 0, -14, 17, 0.05, run);
  c.restore();
}

function drawMonkey(c, run) {
  const hop = Math.abs(Math.sin(run)) * 7;
  c.save();
  c.translate(0, -hop);
  // しっぽ
  c.strokeStyle = '#9a6844'; c.lineWidth = 6; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-12, -24); c.bezierCurveTo(-34, -20, -40, -44, -28, -50 + Math.sin(run) * 4); c.stroke();
  runLegs(c, [[-3, -20, 3.1]], run, 21, 10, '#875836');
  // 奥の腕を前に突き出す「まてー」
  c.strokeStyle = '#875836'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(8, -40); c.lineTo(31, -45 + Math.sin(run) * 5); c.stroke();
  // 体
  c.fillStyle = vertical(c, -52, -12, '#b17c53', '#96633f');
  c.beginPath(); c.ellipse(0, -31, 16, 21, 0.2, 0, 7); c.fill();
  runLegs(c, [[-4, -19, 0]], run, 21, 11, '#a87249');
  c.strokeStyle = '#a87249'; c.lineWidth = 9;
  c.beginPath(); c.moveTo(1, -41); c.lineTo(26, -36 - Math.sin(run) * 6); c.stroke();
  c.fillStyle = '#f7c9a4';
  c.beginPath(); c.arc(28, -36 - Math.sin(run) * 6, 5.5, 0, 7); c.fill();
  // おなかと、背中の毛なみ
  c.fillStyle = '#d9a878'; c.beginPath(); c.ellipse(6, -29, 8, 13, 0.2, 0, 7); c.fill();
  c.strokeStyle = '#7a4d2f'; c.lineWidth = 1.8; c.lineCap = 'round';
  c.beginPath(); for (const [x, y] of [[-9, -42], [-12, -35], [-12, -28]]) { c.moveTo(x, y); c.lineTo(x - 2, y + 5); } c.stroke();
  // 頭
  c.translate(9, -66);
  c.rotate(Math.sin(run) * 0.06);
  c.fillStyle = '#a87249';
  c.beginPath(); c.arc(0, 0, 22, 0, 7); c.fill();
  c.fillStyle = '#f7c9a4';
  c.beginPath(); c.arc(-20, 3, 7.5, 0, 7); c.fill();
  c.fillStyle = '#e79a83';
  c.beginPath(); c.arc(-20, 3, 4, 0, 7); c.fill();
  // ハート形のおさるの顔
  c.fillStyle = '#f9b89a';
  c.beginPath(); c.arc(0, -3, 9.5, 0, 7); c.arc(14, -3, 8, 0, 7); c.fill();
  c.beginPath(); c.ellipse(8, 7, 14, 10, 0, 0, 7); c.fill();
  heroEye(c, 1, -2, 3.3);
  heroEye(c, 14, -2, 3.1);
  c.fillStyle = '#b5423a';
  c.beginPath(); c.ellipse(9, 10, 6, 2 + Math.abs(Math.cos(run * 0.5)) * 3.5, 0, 0, 7); c.fill();
  headband(c, 1, -14, 18, 0.05, run);
  c.restore();
}

function drawPheasant(c, run) {
  const flap = Math.sin(run * 1.1);
  c.save();
  c.translate(0, flap * -4);
  // 長い尾羽
  for (const [dy, color] of [[7, '#8a5a35'], [0, '#c98f4f'], [-6, '#e2b56d']]) {
    c.fillStyle = color;
    c.beginPath(); c.moveTo(-14, 0); c.quadraticCurveTo(-42, dy - 7, -76, dy + flap * 4); c.quadraticCurveTo(-42, dy + 6, -14, 7); c.fill();
  }
  c.strokeStyle = '#6b4226'; c.lineWidth = 1.8; // 尾羽のしま
  c.beginPath(); for (const x of [-30, -40, -50, -60]) { c.moveTo(x, -4); c.lineTo(x - 2, 5); } c.stroke();
  // 奥の羽
  c.fillStyle = '#2e6152';
  c.beginPath(); c.moveTo(-6, -6); c.quadraticCurveTo(-14, -30 * flap - 8, -2, -44 * flap - 6); c.quadraticCurveTo(12, -24 * flap, 12, -4); c.fill();
  // 体と首
  c.fillStyle = vertical(c, -14, 16, '#3f9474', '#23594f');
  c.beginPath(); c.ellipse(-1, 2, 23, 13, -0.1, 0, 7); c.fill();
  c.strokeStyle = '#7cc0a0'; c.lineWidth = 1.6; // うろこ模様の羽毛
  c.beginPath(); for (const [x, y] of [[-14, 8], [-6, 9], [2, 9], [10, 7], [-10, 12], [-2, 13], [6, 12]]) { c.moveTo(x - 3.5, y - 2); c.quadraticCurveTo(x, y + 3, x + 3.5, y - 2); } c.stroke();
  c.strokeStyle = '#2f6f9e'; c.lineWidth = 13; c.lineCap = 'round';
  c.beginPath(); c.moveTo(14, -3); c.lineTo(23, -13); c.stroke();
  c.strokeStyle = '#f5efe0'; c.lineWidth = 3.5;
  c.beginPath(); c.moveTo(12, -11); c.lineTo(22, -2); c.stroke();
  // 頭：赤い顔ときいろいくちばし
  c.fillStyle = '#2b8068';
  c.beginPath(); c.arc(26, -18, 13, 0, 7); c.fill();
  c.fillStyle = '#e4483c';
  c.beginPath(); c.ellipse(30, -17, 8.5, 8, 0, 0, 7); c.fill();
  c.fillStyle = '#f6c445';
  c.beginPath(); c.moveTo(36, -22); c.lineTo(51, -17); c.lineTo(37, -15); c.fill();
  c.fillStyle = '#d99a28';
  c.beginPath(); c.moveTo(37, -15); c.lineTo(48, -12 + flap * 2); c.lineTo(35, -11); c.fill();
  heroEye(c, 30, -19, 3.1);
  headband(c, 25, -27, 11, 0.12, run);
  // 手前の羽
  c.fillStyle = '#58ab84';
  c.beginPath(); c.moveTo(-15, -3); c.quadraticCurveTo(-28, -36 * flap, -14, -54 * flap); c.quadraticCurveTo(8, -30 * flap, 9, 2); c.fill();
  c.strokeStyle = '#d5edcf99'; c.lineWidth = 2;
  c.beginPath();
  for (let i = 0; i < 3; i++) { c.moveTo(-9 + i * 5, -2); c.quadraticCurveTo(-18 + i * 6, -22 * flap, -13 + i * 6, -(42 - i * 8) * flap); }
  c.stroke();
  c.restore();
}

// 1匹を (x, y) に描く。face は 1 で右向き、-1 で左向き
function drawAnimal(c, draw, x, y, s, face, run, height) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = '#5a3b1f33';
  c.beginPath(); c.ellipse(0, 1, 30 - height * 0.1, 6, 0, 0, 7); c.fill();
  c.translate(0, -height);
  c.scale(face, 1);
  draw(c, run);
  c.restore();
}
