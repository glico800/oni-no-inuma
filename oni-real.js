// ===== リアルな鬼（おに） =====
// ほかの絵はデフォルメなのに、この鬼だけ妙にリアル。3Dで作った鬼を1コマずつ画像に焼いて、
// oni.webp にパラパラ漫画のように並べてある。右向きが基本で、足もとのまんなかが (0, 0)、背の高さは約210。

const ONI = {
  w: 319, h: 445, cols: 6,   // 1コマの大きさと、横に並んだ数
  footX: 138, footY: 431.5, // コマの中での、足もとの位置
  scale: 104 / 174.9,           // 画像の1ピクセルを、いくつの大きさで描くか
  walk: { from: 0, count: 12 }, flee: { from: 12, count: 10 }, scream: { from: 22, count: 1 },
};
const oniImage = new Image();
oniImage.src = 'oni.webp';
// 画像が届くまでは、鬼が見えないまま始まってしまわないよう、洗濯を始めさせない
const oniReady = () => oniImage.complete && oniImage.naturalWidth > 0;

// pose: { phase: 歩きの位相, move: 歩いている度合い(0〜1), face: 向き(1=右, -1=左。途中の値は振り向き中),
//         fear: 怖がっているか（逃げる・叫ぶ）, lean: 前のめり(0〜1), mode: main.js の鬼の状態 }
function drawRealOni(c, x, y, s, pose, time) {
  if (!oniReady()) return;
  const { phase, move, face, fear, lean, mode } = pose;
  const set = mode === 'scream' ? ONI.scream : fear ? ONI.flee : ONI.walk;
  // 位相 2π で1周。止まったときは、だるまさんがころんだのように、そのコマのまま固まる
  const turn = phase / (Math.PI * 2);
  const frame = set.from + Math.floor((turn - Math.floor(turn)) * set.count);

  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.fillStyle = '#3a241455';
  c.beginPath(); c.ellipse(6, 2, 58, 10, 0, 0, 7); c.fill();
  // 紙がくるっと裏返るように振り向く（完全にぺちゃんこにはしない）
  c.scale(Math.abs(face) < 0.15 ? 0.15 : face, 1);
  c.rotate(lean * 0.12); // ダッシュは前のめり
  if (mode === 'scream') c.translate(Math.sin(time * 90) * 2, 0); // 叫びながら、びりびり震える
  // 立ち止まっている間は、肩でゆっくり息をする
  c.scale(ONI.scale, ONI.scale * (1 + (1 - move) * 0.008 * Math.sin(time * 3)));
  c.drawImage(oniImage, frame % ONI.cols * ONI.w, Math.floor(frame / ONI.cols) * ONI.h, ONI.w, ONI.h, -ONI.footX, -ONI.footY, ONI.w, ONI.h);
  c.restore();
}
