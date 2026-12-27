// ===== 本体 =====
// 鬼がいない間だけ洗濯機を回して、ゲージが100%になったらクリア。タイムを競う。
// 難しさの数字は levels.js、それ以外の数字はこの下の CONFIG にある。鬼がいるのに回っていたら、
// 鬼が叫び、その声で洗濯機が一瞬フリーズし、ゲージの液晶にヒビが入る。
// 3回（「おに」は1回）見つかると液晶が割れて、ゲームオーバー。

// 調整用の数字はここに集める
const CONFIG = {
  oniSize: 0.84,      // 鬼の大きさ（犬・猿・雉もこれに合わせる）
  oniSpeed: 230,      // 鬼の歩く速さ（1秒あたり）
  oniMaxCross: 2.4,   // 画面が広くても、まっすぐ歩けばこの秒数以内に通りすぎる速さにする
  chaseRate: 0.6,     // そのうち、犬・猿・雉に追われて戻ってくる割合（残りは前向きのままバック）
  dashSpeed: 520,     // ダッシュの速さ
  treatEvery: 3,      // 挑戦回数がこの数の倍数のとき、新しいフェイントを必ず出す
  newFeintWeight: 4,  // その難易度で新しく入るフェイントが、ほかの何倍出やすいか
  joltSize: 5,        // 難易度おにの足音で画面が揺れる大きさ
  dashSlowPace: 0.2,  // ダッシュの途中でゆっくりになったときの速さ（ふだんのダッシュの何倍か）
  peekX: -34,         // 覗くとき、足もとを画面のはしからどれだけ外に置くか
  peekLean: 2.6,      // 覗くときの、かがみ具合（ダッシュの前のめりが 1）
  runSpeed: 320,      // 追われて逃げる速さ
  boostPerSec: 0.4,   // 押し続けると、1秒ごとにこれだけ速くなる。離してもそのまま残り、見つかったときだけ1倍に戻る
  boostMax: 4,        // 速さの上限（倍）
  edgeFeintRate: 0.7, // 立ち止まる・後ずさりを、右端で消える直前にする割合（「もう行った」と思わせる）
  freezeTime: 0.95,   // 見つかったときのフリーズの最短（秒）。ヒビと残りライフを見てもらうための間で、鬼がいなくなるまでは解けない
};

const canvas = document.getElementById('stage');
const ctx = canvas.getContext('2d');
const button = document.getElementById('wash');
let level = LEVELS[0]; // いま選んでいる難易度（levels.js）
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const between = (a, b) => a + Math.random() * (b - a);

// ---- ものの位置（画面のまんなか・地面の高さが基準） ----
const WASHER_X = 0;
const GAUGE_TOP = -WASHER.h - GAUGE.stand - GAUGE.h; // 進捗ゲージの上のはし

// ---- 画面サイズ ----
let W, H, u, dpr, pathY, floorY, riverY;
const background = document.createElement('canvas');

function resize() {
  W = innerWidth;
  H = innerHeight;
  dpr = Math.min(devicePixelRatio || 1, 2); // 3倍の画面でも2倍までにして軽くする
  u = Math.min(W / 390, H / 640, 1.5);
  // 下から順に、川 → 洗濯機 → 鬼の道、と積み上げる
  floorY = H - 88 * u;
  riverY = floorY + 17 * u;
  pathY = floorY - 288 * u; // 間に、進捗ゲージとひよこが入るだけの隙間をあける
  for (const cv of [canvas, background]) {
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
  }
  const b = background.getContext('2d');
  b.setTransform(dpr, 0, 0, dpr, 0, 0);
  drawScene(b, W, H, u, pathY);
  drawRiverBase(b, W, H, u, riverY);

  // 透明なボタンを洗濯機にぴったり重ねる。押しそこねないよう、ひとまわり大きく
  Object.assign(button.style, {
    left: W / 2 + (WASHER_X - WASHER.w / 2 - 14) * u + 'px',
    top: floorY + (GAUGE_TOP - 6) * u + 'px',
    width: (WASHER.w + 22) * u + 'px',
    height: (24 - GAUGE_TOP) * u + 'px',
  });
}
addEventListener('resize', resize);
resize();

// ---- 鬼 ----
// mode … walk:進む / reverse:右から左へ走り抜ける / peek:端から覗く / hide:覗いたあと引っこむ / stop:立ち止まる / moon:前を向いたまま下がる / chased:追われて左へ逃げる / dash:走り抜ける / scream:洗濯機を見て叫ぶ / away:いない
const oni = {
  mode: 'walk', x: -90 * u, timer: 0, phase: 0, move: 1, flee: false, face: 1, lean: 0, v: 0, seen: 0, fear: false,
  feints: 0,       // この通行で残っているフェイントの数（0か1）
  kind: '',        // そのフェイントの種類（levels.js の feints）
  passes: 0,       // このゲームで鬼が来た回数
  slide: 0,        // ムーンウォークの度合い（0〜1）
  jolt: 9,         // 重い足が地面についてからの秒数（画面を小さく揺らす。難易度おにだけ）
  slow: 0,         // ダッシュの途中で、ゆっくりになっている残り秒数
  slowAt: 0,       // ゆっくりになり始める場所（画面の幅に対する割合。0 ならならない）
  changes: 0,      // 緩急が画面の中で切りかわった回数
  tempo: 0,        // 緩急の最中の速さの倍率（0 なら緩急なし）
  nextFeint: 1.2,  // 次のフェイントまでの秒数
  feintAt: 0,      // フェイントを始める場所が決まっているときの、横の位置（0 なら時間で決める）
  noticed: false,  // 画面に入る前から足音で予告しているダッシュか
  returned: false, // 出ていったあと戻ってくるのは1回だけ
};
const look = () => ONI_LOOKS[level.look];
const oniMargin = () => look().margin * CONFIG.oniSize * u; // 画面の外に完全に隠れる距離

// 鬼が見えているか。体の前のはしが画面に入ったら「見えている」。
// 出ていくときは、体の半分が画面の外に出たらもう「いない」ことにする
function oniVisible() {
  if (oni.mode === 'away') return false;
  const half = look().half * CONFIG.oniSize * u, edge = 18 * u;
  if (oni.v > 0 && oni.x > W - edge) return eyesInside();
  if (oni.v < 0 && oni.x < edge) return eyesInside();
  return oni.x > -half && oni.x < W + half;
}

// 出ていく途中の鬼の目が、まだ画面の中にあるか（levels.js の eyesOut が true の難易度だけ）。
// 顔が見えているのに洗ってもセーフだと「今のは絶対見られた」とモヤモヤするので、目が消えるまで待たせる。
// 目の位置は、体の中心から顔の向きへ [奥の目, 手前の目]。前のめりになるほど前へ出る
function eyesInside() {
  if (!level.eyesOut) return false;
  const k = CONFIG.oniSize * u, size = 12 * k;
  return [2, 32].some((eye) => {
    const x = oni.x + oni.face * (eye + Math.min(1, oni.lean / CONFIG.peekLean * 1.4) * 54) * k;
    return x > -size && x < W + size;
  });
}

function setMode(mode, seconds = 0) {
  oni.mode = mode;
  oni.timer = seconds;
}

// 歩いている途中のフェイント
function startFeint() {
  oni.feints--;
  // 追いかけっこは、画面の右寄りにいるときだけ（追っ手が右から見えてくるので）
  if (oni.kind === 'chased' && oni.x > W * 0.45) startChase();
  else if (oni.kind === 'back') setMode('moon', look().moonwalk ? between(0.6, 1) : between(0.35, 0.8)); // ムーンウォークは、それと分かるように少し長め
  else setMode('stop', between(0.3, 0.8));
}

// 緩急。のろのろ → 急に早足 → のろのろ… を、通りすぎるまで不規則にくり返す
function changeTempo() {
  // 画面の中で3回切りかわれば、気づいたとみなす
  if (oniVisible() && ++oni.changes >= 3 && level.newFeint === 'tempo') markMet(level);
  const slow = oni.tempo > 1 || (!oni.tempo && Math.random() < 0.5);
  oni.tempo = slow ? 0.3 : 1.8;
  oni.timer = slow ? between(0.25, 0.55) : between(0.2, 0.4);
}

// フェイントを1つ選ぶ。その難易度で新しく入るものは、くじの本数を増やして出やすくする
function pickFeint() {
  const lots = level.feints.flatMap((f) => Array(f === level.newFeint ? CONFIG.newFeintWeight : 1).fill(f));
  return lots[Math.floor(Math.random() * lots.length)];
}

// ダッシュの速さ。左右どちら向きでも使う。levels.js の dashSlowChance があれば、途中で急にゆっくりになり、また走り出す
function dashPace(dt) {
  const full = Math.max(CONFIG.dashSpeed * u, W / 0.9);
  if (oni.slowAt && (oni.x - oni.slowAt * W) * oni.face > 0) { // 決めておいた場所まで来た
    oni.slowAt = 0;
    oni.slow = between(0.45, 0.9);
  }
  oni.slow -= dt;
  return oni.slow > 0 ? full * CONFIG.dashSlowPace : full;
}

// 新しい通行を始める。登場のしかたごと変わるフェイントは、ここで決める
function enter() {
  let kind = Math.random() < level.feintChance ? pickFeint() : '';
  // その難易度の新しいフェイントをまだ見たことがなければ、必ず出す。
  // 2回目以降にすると、その前にクリアや失敗で終わることがあるので、最初の鬼から
  if (level.newFeint && !hasMet(level)) kind = level.newFeint;
  // 挑戦回数が3の倍数のゲームでは、最初か2回目の鬼が必ず使う（確率でずっと出ないのを防ぐ）
  oni.passes++;
  if (treat.id === level.id && oni.passes >= treat.at) kind = level.newFeint;
  if (kind && kind === level.newFeint) treat.id = ''; // 出たので、約束は果たした
  Object.assign(oni, { returned: false, flee: false, kind, feints: 0, tempo: 0, changes: 0, slow: 0, slowAt: 0, noticed: false, face: 1, x: -oniMargin() });
  if (kind === 'reverse') { // 右の外から、左へ走り抜ける
    Object.assign(oni, { x: W + oniMargin(), face: -1, returned: true });
    setMode('reverse');
  } else if (kind === 'peek') { // 左右どちらかの端から
    if (Math.random() < 0.5) Object.assign(oni, { x: W + oniMargin(), face: -1 });
    oni.returned = true;
    setMode('peek', between(0.55, 0.95));
  } else if (kind === 'tempo') {
    setMode('walk');
    changeTempo();
  } else {
    oni.feints = kind ? 1 : 0;
    oni.nextFeint = between(0.3, 1.2);
    // 立ち止まる・後ずさりは、消える直前の右端でやることが多い。体が半分見えているあたりで止まる
    oni.feintAt = ['stop', 'back'].includes(kind) && Math.random() < CONFIG.edgeFeintRate ? W - between(34, 60) * u : 0;
    setMode(Math.random() < level.dashChance ? 'dash' : 'walk');
    if (oni.mode === 'dash' && level.dashNotice && soundPlaying()) noticeDash();
  }
  if ((oni.mode === 'dash' || oni.mode === 'reverse') && Math.random() < (level.dashSlowChance || 0)) oni.slowAt = between(0.25, 0.75);
}

// ダッシュの予告。ちょうど dashNotice 秒後に画面へ入る遠さから走り出し、すぐに最初の足音を鳴らす
function noticeDash() {
  const v = dashPace(0);
  Object.assign(oni, { noticed: true, v, x: -look().half * CONFIG.oniSize * u - v * level.dashNotice, phase: 0 });
  stepSound(true, true);
}

// ---- 犬・猿・雉（桃太郎のおとも） ----
// gap は鬼からの距離、height は飛ぶ高さ、beat は足の速さ
const dust = []; // ダッシュの土ぼこり

const TEAM = [
  { draw: drawDog, gap: 92, height: 0, beat: 17 },
  { draw: drawPheasant, gap: 128, height: 100, beat: 15 },
  { draw: drawMonkey, gap: 172, height: 0, beat: 16 },
];
const chase = { active: false, x: 0, run: 0 }; // x は「追っ手から見た鬼の位置」

function startChase() {
  setMode('chased');
  oni.feints = 0;
  oni.returned = true;
  chase.active = true;
  // 犬の鼻先がちょうど画面の右に見え始めるところから
  chase.x = Math.max(oni.x, W - 60 * u);
}

function updateChase(dt) {
  if (!chase.active) return;
  chase.run += dt;
  const speed = runSpeed();
  // 離れているうちは全力で追いつき、あとは同じ距離を保つ
  if (oni.mode === 'chased') chase.x = Math.max(oni.x, chase.x - speed * 1.5 * dt);
  else chase.x -= speed * dt; // 鬼が画面の外へ消えたあとも、走り抜けるまで動かす
  if (chase.x + 260 * u < 0) chase.active = false;
}

const runSpeed = () => Math.max(CONFIG.runSpeed * u, W / 1.4);

function updateOni(dt) {
  oni.timer -= dt;
  const speed = Math.max(CONFIG.oniSpeed * u, (W + oniMargin() * 2) / CONFIG.oniMaxCross) * level.walk;
  let v = 0;        // いまの速さ（右がプラス）
  let faceGoal = 1; // 向きたい方向

  switch (oni.mode) {
    case 'away':
      if (oni.timer > 0) return;
      if (oni.x > W) { // 行ったと見せかけて、右から戻ってくる
        oni.returned = true;
        oni.feints = 0;
        // 画面の途中まで入ってきたら、また右へ帰っていく
        if (level.feints.includes('chased') && Math.random() < (level.chaseRate ?? CONFIG.chaseRate)) {
          oni.face = -1;
          startChase();
        } else {
          oni.backTo = W * between(0.45, 0.85);
          setMode('moon', 99);
        }
      } else {
        enter();
      }
      break;

    case 'dash':
      // 逃げるときは少し遅め。わざと見つかって鬼を追い払うほうが得、とならないように
      v = oni.flee ? runSpeed() : dashPace(dt);
      // 足もとの土ぼこり
      if (oni.slow <= 0 && Math.random() < dt * 28) {
        dust.push({ x: oni.x - 20 * u, y: pathY + between(-2, 6) * u, r: between(6, 13) * u, age: 0 });
      }
      if (oni.x > W + oniMargin()) leave();
      break;

    case 'walk':
      v = speed;
      if (oni.tempo) {
        if (oni.timer <= 0) changeTempo();
        v *= oni.tempo;
      }
      // フェイントは画面の中にいるときだけ
      if (oni.feintAt) {
        // 止まりきるまでに少し進む分（v / 14）だけ、手前で始める
        if (oni.feints > 0 && oni.x + oni.v / 14 >= oni.feintAt) startFeint();
      } else if (oni.x > W * 0.12 && oni.x < W * 0.92) {
        oni.nextFeint -= dt;
        if (oni.feints > 0 && oni.nextFeint <= 0) startFeint();
      }
      if (oni.x > W + oniMargin()) leave();
      break;

    case 'reverse':
      v = -dashPace(dt);
      faceGoal = -1;
      if (oni.slow <= 0 && Math.random() < dt * 28) {
        dust.push({ x: oni.x + 20 * u, y: pathY + between(-2, 6) * u, r: between(6, 13) * u, age: 0 });
      }
      if (oni.x < -oniMargin()) leave();
      break;

    case 'peek': case 'hide': {
      // 体は画面の外に残し、かがんで顔だけ出す。しばらく見回したら、後ろ向きのまま引っこむ
      const side = oni.x < W / 2 ? 1 : -1; // 1 なら左の端、-1 なら右の端
      const stopAt = side > 0 ? CONFIG.peekX * u : W - CONFIG.peekX * u;
      faceGoal = side;
      if (oni.mode === 'peek') {
        v = side * Math.max(0, Math.min(330 * u, (stopAt - oni.x) * side * 14)); // すっと出て、ぴたっと止まる
        if (oni.timer <= 0) setMode('hide');
      } else {
        v = -side * 420 * u;
        if (oni.x < -oniMargin() || oni.x > W + oniMargin()) leave();
      }
      break;
    }

    case 'scream':
      // 覗いていたときは、画面の中へ飛び出してきて叫ぶ
      if (oni.x < 70 * u) v = 600 * u;
      if (oni.x > W - 70 * u) v = -600 * u;
      faceGoal = oni.face < 0 ? -1 : 1;
      // 叫んだあとは、怖くて走って逃げていく
      if (oni.timer <= 0) { oni.flee = oni.returned = true; setMode('dash'); }
      break;

    case 'stop':
      if (oni.timer <= 0) setMode('walk');
      break;

    case 'chased':
      v = -runSpeed();
      faceGoal = -1;
      if (oni.x < -oniMargin()) leave();
      break;

    case 'moon': {
      v = -speed * 0.8;
      const reached = oni.backTo ? oni.x <= oni.backTo : oni.x < W * 0.08;
      if (oni.timer <= 0 || reached) {
        oni.backTo = 0;
        setMode('stop', between(0.15, 0.4)); // ひと呼吸おいてから、また前へ
      }
      break;
    }

  }

  // 急に止まったり動いたりせず、少しだけなめらかに
  const ease = k => 1 - Math.exp(-dt * k);
  oni.v = (oni.v || 0) + (v - (oni.v || 0)) * ease(14);
  oni.x += oni.v * dt;
  oni.face += (faceGoal - oni.face) * ease(16);
  oni.move += ((v ? 1 : 0) - oni.move) * ease(10);
  const run = oni.slow > 0 ? 0.1 : 1; // ダッシュ中にゆっくりになると、体が起きる
  const leanGoal = { dash: run, reverse: run, peek: CONFIG.peekLean, hide: CONFIG.peekLean / 2 }[oni.mode] || 0;
  oni.lean += (leanGoal - oni.lean) * ease(12); // 前のめり
  oni.fear = oni.mode === 'chased' || oni.mode === 'scream' || oni.flee;
  // 足の動き。前を向いたまま下がるときは逆再生になる。
  // ただしムーンウォークでは、足は前へ歩いているのに体だけ後ろへすべる
  const moonwalk = oni.mode === 'moon' && look().moonwalk;
  oni.slide += ((moonwalk ? 1 : 0) - oni.slide) * ease(14);
  // 足音は、ふつうの鬼なら1歩に「ダダッ」と2回、難易度おにの重い鬼なら「ドスッ」と1回
  const heavy = level.look === 'real', beats = heavy ? 1 : 2;
  const beat = Math.floor(oni.phase / Math.PI * beats);
  oni.phase += (moonwalk ? Math.abs(oni.v) : oni.v * Math.sign(oni.face)) * dt / (look().stride * (oni.fear ? 1.15 : 1 + Math.min(1, oni.lean) * 0.7) * u) * Math.PI;
  // 走っている間は足音。足の動きに合わせて鳴る（途中でゆっくりになると、音もゆっくりになる）。
  // 画面の外では鳴らさない（音ありの人だけ、先に気づけてしまうから）。予告のあるダッシュだけは、入ってくる前から鳴らす
  const coming = oni.noticed && oni.mode === 'dash' && oni.x < 0 && !oniVisible();
  const running = oni.mode === 'dash' || oni.mode === 'reverse' || oni.mode === 'chased';
  const nextBeat = Math.floor(oni.phase / Math.PI * beats);
  oni.jolt += dt;
  if (running && nextBeat !== beat && (oniVisible() || coming)) {
    if (heavy) { heavyStepSound(nextBeat % 2 === 0); oni.jolt = 0; } // 重い鬼は、地面も揺らす
    else stepSound(nextBeat % 2 === 0, coming);
  }
}

function leave() {
  if (oni.kind && oni.kind === level.newFeint) markMet(level); // 最後まで見た
  oni.kind = '';
  oni.tempo = 0;
  if (!oni.returned && Math.random() < level.returnChance) {
    setMode('away', between(0.4, 1.1)); // x は右の外のまま → 戻ってくる
  } else {
    oni.x = -oniMargin();
    setMode('away', between(...level.away));
  }
  oni.v = 0;
}

// ---- 洗濯機 ----
let on = false;     // 電源
let spin = 0;       // 回る勢い（0〜1）
let turn = 0;       // ドラムが回った量
let done = 0;       // 洗濯の進み具合（0〜1）。止めても、叫ばれても減らない
let nope = 0;       // フリーズ中に押されたときの、いやいや
let boost = 1;      // いまの洗濯の速さ（1〜4倍）
let misses = 0;     // 見つかった回数
let held = false;   // 洗濯機を押しているか
let tapped = 0;     // 押されたへこみ
let idle = 0;       // 洗えるのに止まっている秒数
let learned = false; // 一度でも自分で止めたら true（止め方のヒントを消す）
let bubbleTimer = 0;
const cracks = [];  // ゲージの画面に入ったヒビ。叫ばれるたびに1つ増える
const bubbles = [];

function addBubble() {
  bubbles.push({
    x: WASHER_X + between(-90, 90), y: GAUGE_TOP + between(-8, 4), r: 3 + Math.random() ** 2 * 14,
    vx: between(-16, 16), vy: -between(28, 66), age: 0, life: between(2, 4.4), sway: between(0, 7),
  });
}

// ミス：洗濯機が動くところを鬼に見られた。
// 昔話の鬼にとって、ひとりでにうなって回る箱は未知の化け物。怖くて叫んでしまい、
// その大声で洗濯機がフリーズする。
// t は叫び始めてからの秒数（-1 は何も起きていない）
// yelp は、犬・猿・雉に追われながらの悲鳴（ふきだしつき）かどうか。
// hit は声が洗濯機に届くまで、show は叫びの演出の長さ（秒）
const freeze = { t: -1, left: 0, yelp: false, hit: 0, show: 0, x: 0 };

function miss() {
  on = false;
  freeze.t = 0;
  freeze.left = 0.15;
  boost = 1;
  if (++misses >= level.lives) breakGauge();
  // 見つかって叫ばれたとき。緩急は途中で終わると気づけないので、見たことにしない（次の鬼でもう一度出す）
  if (oni.kind === 'tempo') oni.kind = '';
  else if (oni.kind && oni.kind === level.newFeint) markMet(level);
  freeze.yelp = oni.mode === 'chased';
  screamSound(freeze.yelp, level.look === 'real');
  if (freeze.yelp) {
    // 追われているときは、逃げながら「ギャーッ！」
    Object.assign(freeze, { hit: 0.32, show: YELP_TIME });
  } else {
    // ふつうは立ち止まって絶叫。集中線と衝撃波が出て、画面が揺れる
    Object.assign(freeze, { hit: 0.14, show: look().screamTime, x: Math.max(70 * u, Math.min(W - 70 * u, oni.x)) + 20 * u * Math.sign(oni.face) });
    oni.backTo = 0;
    oni.slow = oni.slowAt = 0; // 叫んだあとは、まっすぐ逃げる
    setMode('scream', 0.55);
  }
  showButton();
}

function updateFreeze(dt) {
  if (freeze.t < 0) return;
  const before = freeze.t;
  freeze.t += dt;
  // 声が届いた瞬間、ゲージの画面にヒビが入る
  if (before < freeze.hit && freeze.t >= freeze.hit) {
    cracks.push(makeCrack(done, game.state === 'broken' ? 2 : cracks.length));
    crackSound(game.state === 'broken');
  }
  // 液晶が割れたら、もう動かない。鬼が見えている間も解けない（連打しても、1回の通行で減るライフは1つだけ）
  if (game.state === 'broken' || freeze.t < CONFIG.freezeTime || oniVisible()) return;
  freeze.left -= dt; // 目が覚めるまでの、ひと呼吸
  if (freeze.left > 0) return;
  freeze.t = -1;
  if (held) startWash(); // 押したまま待っていたら、そのまま洗い始める
}

// 洗濯機のずれ。x は横、y は上へ跳んだ距離
function washerJump() {
  const t = freeze.t;
  if (t < 0) return { x: nope * Math.sin(nope * 25) * 5, y: 0 };
  if (t < freeze.hit) return { x: 0, y: 0 };
  if (t < freeze.hit + 0.2) return { x: 0, y: Math.sin((t - freeze.hit) / 0.2 * Math.PI) * 18 }; // 声が届いてビクッ
  return { x: Math.sin(t * 60) * (0.8 + nope * 4), y: 0 }; // あとは固まったまま、小さくぷるぷる
}

function updateWash(dt) {
  // 鬼が見えている時間を計り、猶予を過ぎても回っていたらミス
  oni.seen = oniVisible() ? oni.seen + dt : 0;
  const grace = { dash: oni.noticed ? level.graceNoticed : level.graceDash, peek: level.gracePeek, hide: level.gracePeek }[oni.mode] || level.grace;
  if (on && oni.seen > grace) miss();
  updateFreeze(dt);

  spin += ((on ? 1 : 0) - spin) * (1 - Math.exp(-dt * (on ? 5 : 10))); // 離したらすぐ止まる。回って見えるのにセーフ、とならないように
  if (spin < 0.002) spin = 0;
  if (on) boost = Math.min(CONFIG.boostMax, boost + CONFIG.boostPerSec * dt);
  turn += spin * dt * 0.95 * (0.6 + boost * 0.4); // 見た目の回転も速くなる
  nope *= Math.exp(-dt * 5);
  // 押した瞬間に大きくへこみ、押している間は少しへこんだまま
  tapped += ((held ? 0.35 : 0) - tapped) * (1 - Math.exp(-dt * 11));
  // 洗えるのに止まっている時間（しばらく続いたらヒントを出す）
  idle = !on && oni.mode === 'away' ? idle + dt : 0;

  if (on) {
    const step = Math.floor(done * 20);
    done = Math.min(1, done + dt * boost / level.wash);
    // 5%進むごとに、シャボン玉がぽわっと出る
    if (Math.floor(done * 20) > step) for (let i = 0; i < 4; i++) addBubble();
    if (done >= 1) clearGame();
    bubbleTimer -= dt;
    if (bubbleTimer <= 0) { addBubble(); bubbleTimer = Math.max(0.12, 0.28 / boost); }
  }

  for (const b of bubbles) {
    b.age += dt;
    b.x += (b.vx + Math.sin(b.age * 2.4 + b.sway) * 16) * dt;
    b.y += b.vy * dt;
  }
  removeIf(bubbles, b => b.age >= b.life);
}

function removeIf(list, test) {
  for (let i = list.length - 1; i >= 0; i--) if (test(list[i])) list.splice(i, 1);
}

// ---- 描く ----
function draw(time) {
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // 時間制限があるときの時刻（0=朝, 1=日没）。ないときは null で、太陽は動かない
  const day = level.limit && game.state !== 'select' ? Math.min(1, game.time / level.limit) : null;
  drawSky(ctx, W, H, u, fieldTop(pathY, u), day, game.night, time);
  ctx.drawImage(background, 0, 0, W, H);
  // 日が傾くと、景色もだんだん暗くなる
  const dusk = Math.max(0, ((day || 0) - 0.8) / 0.2) * 0.26 + game.night * 0.26;
  if (dusk > 0) {
    // 空は sky.js が塗っているので、山のあたりから下だけを、境目が出ないように
    const top = fieldTop(pathY, u);
    ctx.fillStyle = vertical(ctx, top - 170 * u, top - 40 * u, 'rgba(30,24,72,0)', `rgba(30,24,72,${dusk})`);
    ctx.fillRect(0, top - 170 * u, W, H);
  }

  if (chase.active) {
    for (const a of TEAM) {
      drawAnimal(ctx, a.draw, chase.x + a.gap * CONFIG.oniSize * u, pathY + (a.height ? 0 : 5) * u, CONFIG.oniSize * u, -1, chase.run * a.beat, a.height);
    }
  }
  for (const d of dust) {
    ctx.fillStyle = `rgba(233,212,170,${0.85 * (1 - d.age)})`;
    ctx.beginPath(); ctx.arc(d.x, d.y - d.age * 16 * u, d.r * (0.6 + d.age), 0, 7); ctx.fill();
  }
  // 叫んだ瞬間、鬼がぐわっと大きくなってすぐ戻る
  const punch = screaming() ? 0.2 * (1 - freeze.t / SCREAM_TIME) ** 2 : 0;
  if (oni.mode !== 'away') look().draw(ctx, oni.x, pathY + 4 * u, CONFIG.oniSize * u * (1 + punch), oni, time);

  const flowTime = calm.matches ? 0 : time;
  drawRiverFlow(ctx, W, H, u, riverY, flowTime);

  ctx.save();
  ctx.translate(W / 2, floorY);
  ctx.scale(u, u);
  const still = calm.matches ? 0 : 1;

  ctx.save();
  const jump = washerJump();
  // ホース。洗濯機が跳ねると、つけ根も一緒に動く
  drawHose(ctx, WASHER_X - 88 + jump.x, -52 - jump.y, -161, 38, spin, turn, flowTime);
  ctx.translate(WASHER_X + jump.x, -jump.y);
  ctx.scale(1 + tapped * 0.05, 1 - tapped * 0.06); // 押すと、ぷにっとへこむ
  drawWasher(ctx, spin, turn, on, boost, time * still, freeze.t < 0 || freeze.t < freeze.hit ? '' : freeze.t < freeze.hit + 0.3 ? 'panic' : 'frozen');
  // 進捗ゲージ。洗濯機の上に立っていて、一緒に揺れる
  const sinceHit = freeze.t < 0 ? 9 : freeze.t - freeze.hit;
  ctx.translate(0, -WASHER.h);
  drawGauge(ctx, {
    ...gaugeState(), value: done, cracks, lives: level.lives, sinceHit, time: flowTime,
    glitch: sinceHit >= 0 && !calm.matches ? Math.max(0, 1 - sinceHit / 0.45) : 0,
  });
  if (cracks.length && !calm.matches) drawShards(ctx, cracks.at(-1), sinceHit, game.state === 'broken');
  ctx.restore();


  // 叫び声が届くと汗を飛ばし、すぐに目を回す。頭の上でひよこが回る
  if (freeze.t >= 0 && freeze.t >= freeze.hit) {
    const jump = washerJump(), since = freeze.t - freeze.hit;
    const sweat = Math.min(1, (0.75 - since) * 4);
    if (sweat > 0) drawSweat(ctx, WASHER_X + jump.x, -WASHER.h - jump.y, freeze.t, sweat);
    // 出てくるときと消えるときは、ぽんっと大きさを変える
    const size = Math.min(1, (since - 0.2) * 7, freeze.left * 7);
    if (size > 0) drawChicks(ctx, WASHER_X + jump.x, GAUGE_TOP - 9, flowTime, size);
  }

  if (freeze.yelp && freeze.t >= 0 && freeze.t < YELP_TIME) { // 鬼が走り去っても、声は残る
    drawYelp(ctx, (oni.x - W / 2) / u, (pathY - floorY) / u - 112, WASHER_X, GAUGE_TOP, freeze.t, W / 2 / u);
  }

  for (const b of bubbles) {
    // 出るときはふくらみ、最後は少し大きくなって、ぱちんと消える
    const left = b.life - b.age;
    const grow = Math.min(1, b.age * 5) * (left < 0.1 ? 1.3 : 1);
    drawBubble(ctx, b.x, b.y, b.r * grow, left < 0.1 ? Math.max(0, left * 10) : 1, true);
  }
  ctx.restore();

  drawConfetti(ctx, u);

  // 鬼の叫び。いちばん手前に、画面いっぱいに描く
  if (freeze.t >= 0 && freeze.t < freeze.show && !freeze.yelp) {
    look().scream(ctx, { x: freeze.x, y: pathY - 126 * u, ground: pathY, t: freeze.t, W, H, u, calm: calm.matches });
  }
}

// ---- 画面の揺れ（叫んだときと、難易度おにの重い足音） ----
const screaming = () => freeze.t >= 0 && freeze.t < SCREAM_TIME && !freeze.yelp;

const JOLT_TIME = 0.2; // 足音の揺れがおさまるまでの秒数

function shakeScreen() {
  if (calm.matches) return;
  if (!screaming()) {
    // 1歩ごとに、縦に「ズシン」と小さく揺れる。すぐおさまるので、鬼の動きは見失わない
    const left = 1 - oni.jolt / JOLT_TIME;
    if (left <= 0) { canvas.style.transform = ''; return; }
    const y = Math.cos(oni.jolt * 55) * left ** 2 * CONFIG.joltSize * u;
    canvas.style.transform = `translate(0, ${y}px) scale(${1 + Math.abs(y) * 2.2 / H})`;
    return;
  }
  const power = (1 - freeze.t / SCREAM_TIME) ** 1.5 * 15 * u; // 最初が最大で、すぐおさまる
  const x = Math.sin(freeze.t * 95) * power, y = Math.cos(freeze.t * 78) * power * 0.7;
  // 揺れても画面のはしに隙間が出ないよう、ほんの少し拡大しておく
  const zoom = 1 + power * 2.2 / Math.min(W, H);
  canvas.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
}

// ---- 進捗ゲージに出すことば ----
function gaugeState() {
  if (game.state === 'clear') return { mode: 'done', text: '洗濯完了！' };
  if (freeze.t >= freeze.hit && freeze.t >= 0) {
    return game.state === 'broken' ? { mode: 'broken', text: '' } : { mode: 'frozen', text: `あと${level.lives - misses}回` };
  }
  if (game.state === 'over') return { mode: 'stop', text: '時間切れ' };
  if (on) return { mode: 'run', text: learned ? '洗濯中' : '離すと停止' };
  if (!look().ready()) return { mode: 'stop', text: '準備中…' };
  if (game.state === 'ready') return { mode: 'hint', text: '押しっぱなしで洗濯' };
  if (idle > 0.8) return { mode: 'hint', text: '長押し' };
  return { mode: 'stop', text: '停止中' };
}

// ---- ゲームの進行 ----
// state … select:難易度を選んでいる / ready:まだ始まっていない / play:計測中 / clear:クリア / over:日没で失敗 / broken:ライフがなくなって液晶が割れた
const game = { state: 'select', time: 0, night: 0 };
const $ = id => document.getElementById(id);

// 自己ベストは難易度ごとに、この端末のブラウザにだけ保存する。使えない環境でも遊べるように try で囲む
const bestKey = lv => 'oni-no-inuma-best-' + lv.id;
function loadBest(lv) {
  try { return Number(localStorage.getItem(bestKey(lv))) || 0; } catch { return 0; }
}
function saveBest(lv, seconds) {
  try { localStorage.setItem(bestKey(lv), seconds); } catch { /* 保存できなくても困らない */ }
}

// その難易度で新しく入るフェイントを、もう見たか（これも端末に保存する）
const met = new Set();
const metKey = lv => 'oni-no-inuma-met-' + lv.id;
function hasMet(lv) {
  if (met.has(lv.id)) return true;
  try { return localStorage.getItem(metKey(lv)) === lv.newFeint; } catch { return false; }
}
function markMet(lv) {
  if (hasMet(lv)) return;
  met.add(lv.id);
  try { localStorage.setItem(metKey(lv), lv.newFeint); } catch { /* 保存できなくても困らない */ }
}

// クリアした難易度（保存できない環境でも、開いている間は覚えておく）
const cleared = new Set();
const isCleared = lv => cleared.has(lv.id) || loadBest(lv) > 0;
// 選択画面に出してよい難易度か
const isUnlocked = lv => !lv.unlockBy || isCleared(LEVELS.find(other => other.id === lv.unlockBy));

// 挑戦回数（levels.js で countTries をつけた難易度だけ）。洗濯を始めるたびに1回と数え、クリアしたら次はまた1回目から。
// now は前にクリアしてからの挑戦回数、best はいちばん少ない回数でクリアしたときの回数（0 はまだない）
const triesKey = lv => 'oni-no-inuma-tries-' + lv.id;
const tries = {}; // 保存できない環境でも、開いている間は数えられるように覚えておく
function loadTries(lv) {
  if (!tries[lv.id]) {
    let saved = null;
    try { saved = JSON.parse(localStorage.getItem(triesKey(lv))); } catch { /* 読めなければ0回から */ }
    tries[lv.id] = { now: Number(saved?.now) || 0, best: Number(saved?.best) || 0 };
  }
  return tries[lv.id];
}
function saveTries(lv) {
  try { localStorage.setItem(triesKey(lv), JSON.stringify(tries[lv.id])); } catch { /* 保存できなくても困らない */ }
}
// 「さっきの技をまた見たい」と何度も挑戦する人のための約束。id の難易度で、at 回目の鬼までに必ず新しいフェイントを出す
const treat = { id: '', at: 1 };
const plays = {}; // 難易度ごとの通算の挑戦回数（画面には出さない）
const playsKey = lv => 'oni-no-inuma-plays-' + lv.id;
function countPlay() {
  if (!level.newFeint) return;
  // おにのように挑戦回数を画面に出す難易度では、その数に合わせる
  let n = level.countTries ? loadTries(level).now : 0;
  if (!level.countTries) {
    try { plays[level.id] ??= Number(localStorage.getItem(playsKey(level))) || 0; } catch { plays[level.id] ??= 0; }
    n = ++plays[level.id];
    try { localStorage.setItem(playsKey(level), n); } catch { /* 保存できなくても困らない */ }
  }
  if (treat.id === level.id) treat.at = 1; // 前のゲームが、出す前に終わっていた。今度は最初の鬼で
  // ライフが1つだと2回目の鬼まで続かないことがあるので、必ず最初に出す
  else if (n % CONFIG.treatEvery === 0) Object.assign(treat, { id: level.id, at: level.lives > 1 && Math.random() < 0.5 ? 2 : 1 });
}

function countTry() {
  if (!level.countTries) return;
  loadTries(level).now++;
  saveTries(level);
  showBest();
}

const format = seconds => seconds.toFixed(1) + '秒';

function showTime() {
  $('time').textContent = format(game.time);
}
function showBest() {
  const best = loadBest(level);
  $('best').textContent = best ? 'ベスト ' + format(best) : '';
  // 始める前は「次が何回目か」、始めたあとは「いま何回目か」
  const count = level.countTries ? loadTries(level).now + (game.state === 'ready' ? 1 : 0) : 0;
  $('level-name').textContent = level.name + (count ? `　${count}回目` : '');
}

// Xの投稿画面を、文章を入れた状態で開くリンク。投稿するかどうかは、開いた先で本人が決める
function shareLink(post) {
  const query = new URLSearchParams({ text: post + '\n#鬼の居ぬ間に洗濯\n' });
  // 公開した場所（GitHub Pages）で遊んでいるときだけ、ゲームのURLもつける
  if (location.hostname.endsWith('.github.io')) query.set('url', location.origin + location.pathname);
  // + のままだと、アプリによっては空白が「+」の字で出てしまう
  return 'https://x.com/intent/tweet?' + query.toString().replaceAll('+', '%20');
}

// 結果の札を出す。100%になったところ（または夜になるところ）を少し見せてから
// lead は題の上の小さな字、post はXに投稿する文章
function showResult({ lead = '', title, big, note, post, delay }) {
  const win = game.state === 'clear';
  $('result').classList.toggle('win', win);
  // いちばん押しやすいボタン。失敗したらすぐ再挑戦、クリアしたら次の難易度へ
  const main = $(win ? 'change' : 'again');
  $(win ? 'again' : 'change').classList.remove('main');
  main.classList.add('main');
  main.parentElement.prepend(main); // Tabキーで移る順番も、見た目とそろえる
  $('result-lead').textContent = lead;
  $('result-title').textContent = title;
  $('share').href = shareLink(post);
  $('result-time').textContent = big;
  $('result-note').textContent = note;
  const state = game.state;
  setTimeout(() => {
    if (game.state !== state) return; // 待っている間に、難易度選択へ移っていたら出さない
    $('result').hidden = false;
    main.focus({ preventScroll: true });
  }, delay);
}

function clearGame() {
  game.state = 'clear';
  clearSound();
  on = false;
  const seconds = Math.round(game.time * 10) / 10; // 画面の数字とベストの比較をそろえる
  const old = loadBest(level);
  const isBest = !old || seconds < old;
  const locked = LEVELS.filter(lv => !isUnlocked(lv));
  cleared.add(level.id);
  const opened = locked.filter(isUnlocked); // このクリアで新しく出てきた難易度
  if (isBest) saveBest(level, seconds);
  for (let i = 0; i < 26; i++) addBubble(); // お祝いのシャボン玉
  if (level.confetti && !calm.matches) startConfetti(level.confetti, level.id === 'oni');
  showButton();
  showBest();
  // 何回目の挑戦でクリアできたか。次の挑戦は、また1回目から数える
  let count = 0, countNote = '';
  if (level.countTries) {
    const t = loadTries(level), oldBest = t.best;
    count = t.now;
    if (oldBest) countNote = count < oldBest ? '　最少記録！' : `（最少 ${oldBest}回）`;
    t.best = oldBest ? Math.min(oldBest, count) : count;
    t.now = 0;
    saveTries(level);
  }
  showResult({
    lead: '洗濯完了！ あなたの称号は',
    title: level.title,
    big: format(seconds),
    post: `${count ? count + '回目の挑戦で、' : ''}鬼の居ぬ間に洗濯を${format(seconds)}で終わらせて、【${level.title}】の称号をもらいました！（難易度：${level.name}）`,
    delay: level.confetti && !calm.matches ? 1300 : 600, // 紙吹雪があるときは、少し見せてから
    note: (count ? `${count}回目の挑戦でクリア！${countNote}\n` : '') + level.name + '　' + (isBest ? (old ? `ベスト更新！（これまで ${format(old)}）` : 'はじめての記録！') : 'ベスト ' + format(old)) +
    opened.map(lv => `\n難易度「${lv.name}」が現れた！`).join(''),
  });
}

// 100%までの残り。0.5%残っていても「あと1%」と出す
const leftPercent = () => 100 - Math.floor(done * 100);

// 挑戦回数を数える難易度なら「12回目の挑戦」のような字。数えない難易度では空
const tryText = (before, after) => level.countTries ? `${before}${loadTries(level).now}回目${after}` : '';

// 日没。洗濯が終わらなかった
function sunset() {
  game.state = 'over';
  sunsetSound();
  on = false;
  showButton();
  showResult({
    title: '日が暮れた…',
    big: `あと${leftPercent()}%`,
    note: level.name + tryText('　', 'の挑戦'),
    post: `洗濯が終わる前に日が暮れました…あと${leftPercent()}%だったのに！（難易度：${level.name}${tryText('、', 'の挑戦')}）`,
    delay: level.lives > 1 ? 1100 : 800,
  });
}

// ライフがなくなった。液晶が割れて、ゲームオーバー
function breakGauge() {
  game.state = 'broken';
  const times = level.lives > 1 ? `${level.lives}回` : ''; // ライフ1つなら「鬼に見つかって」
  showResult({
    title: '液晶が割れた…',
    big: `あと${leftPercent()}%`,
    note: `${level.name}${tryText('　', 'の挑戦')}\n鬼に${times}見つかってしまった`,
    post: `鬼に${times}見つかって、洗濯機の液晶が割れました…あと${leftPercent()}%だったのに！（難易度：${level.name}${tryText('、', 'の挑戦')}）`,
    delay: level.lives > 1 ? 1500 : 800, // 何度も挑戦する「おに」は、すぐ次へ行けるように短く
  });
}

function updateGame(dt) {
  if (game.state === 'play') {
    game.time += dt;
    showTime();
    if (level.limit && game.time >= level.limit) sunset();
  }
  const dark = game.state === 'over' ? 1 : 0;
  game.night += (dark - game.night) * (1 - Math.exp(-dt * 1.8));
  document.body.classList.toggle('playing', game.state === 'play'); // 鬼が見えやすいよう、題名を消す
  document.body.classList.toggle('night', game.night > 0.2 || (game.state === 'play' && level.limit > 0 && game.time / level.limit > 0.96));
  $('score').classList.toggle('hurry', game.state === 'play' && level.limit > 0 && level.limit - game.time < 5);
}

// ゲージを0%に、画面も新品にして、選んだ難易度の最初に戻す
function restart(byKeyboard) {
  $('result').hidden = true;
  $('levels').hidden = true;
  Object.assign(game, { state: 'ready', time: 0, night: 0 });
  on = false;
  done = 0;
  boost = 1;
  misses = 0;
  cracks.length = 0;
  freeze.t = -1;
  stopConfetti();
  oni.kind = '';
  oni.passes = 0;
  // 鬼は左の外からやりなおし。最初に洗濯機を回すまでは来ない（press で動き出す）
  Object.assign(oni, { x: -oniMargin(), v: 0, face: 1, backTo: 0 });
  setMode('away', Infinity);
  chase.active = false;
  showTime();
  showBest();
  showButton();
  if (byKeyboard) button.focus({ preventScroll: true });
}
$('again').addEventListener('click', e => restart(e.detail === 0));

// 難易度の札に出す挑戦回数。まだ一度も挑戦していなければ出さない
function triesLine(lv) {
  if (!lv.countTries) return '';
  const { now, best } = loadTries(lv);
  const parts = [now && `挑戦中 ${now}回`, best && `最少 ${best}回でクリア`].filter(Boolean);
  return parts.length ? '\n' + parts.join('　') : '';
}

// 難易度を選ぶ札
function openLevels() {
  game.state = 'select';
  stopConfetti();
  on = false;
  $('result').hidden = true;
  $('levels').hidden = false;
  LEVELS.forEach((lv, i) => {
    const best = loadBest(lv);
    const row = $('levels').querySelectorAll('button')[i];
    row.hidden = !isUnlocked(lv);
    row.querySelector('small').textContent =
      (lv.lives === 1 ? 'ライフ1つ\n' : '') + (lv.limit ? `日没まで${lv.limit}秒` : '時間制限なし') + (best ? `　ベスト ${format(best)}` : '') + triesLine(lv);
  });
  showButton();
}
for (const lv of LEVELS) {
  const row = document.createElement('button');
  row.type = 'button';
  row.className = lv.id;
  row.append(lv.name, document.createElement('small'));
  row.addEventListener('click', e => { level = lv; restart(e.detail === 0); });
  $('levels').append(row);
}
$('change').addEventListener('click', openLevels);
$('level-name').addEventListener('click', openLevels);

const canWash = () => game.state === 'ready' || game.state === 'play';

function showButton() {
  button.setAttribute('aria-label', on ? '洗濯機を止める' : '洗濯機を回す');
  button.setAttribute('aria-pressed', on);
  button.classList.toggle('gone', !canWash());
}

// 押した：洗濯を始める
function press() {
  if (held) return;
  wakeSound();
  held = true;
  tapped = 1;
  if (freeze.t >= 0) { nope = 1; return; } // フリーズ中は言うことを聞かない
  startWash();
}

function startWash() {
  if (!canWash() || !look().ready()) return;
  if (game.state === 'ready') { // 最初に洗濯機を回した瞬間から、計測も鬼も動き出す
    game.state = 'play';
    countTry();
    countPlay();
    setMode('away', between(...level.away));
  }
  on = true;
  showButton();
}

// 離した：洗濯を止める
function release() {
  held = false;
  if (!on) return;
  on = false;
  learned = true;
  showButton();
}

button.addEventListener('pointerdown', e => {
  if (e.button !== 0) return;
  // 指が洗濯機から少しずれても、画面から離れるまでは押していることにする
  try { button.setPointerCapture(e.pointerId); } catch { /* 取れなくても遊べる */ }
  press();
});
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) button.addEventListener(type, release);
addEventListener('blur', release); // 別のアプリやタブに切り替えたとき
document.addEventListener('visibilitychange', release);

// 長押しで、iPhoneの虫めがねや文字選択、メニューが出ないようにする
button.addEventListener('touchstart', e => e.preventDefault(), { passive: false });
button.addEventListener('contextmenu', e => e.preventDefault());

// キーボードは、スペースかEnterを押している間
const isPressKey = e => e.key === ' ' || e.key === 'Enter';
button.addEventListener('keydown', e => { if (isPressKey(e)) { e.preventDefault(); if (!e.repeat) press(); } });
button.addEventListener('keyup', e => { if (isPressKey(e)) { e.preventDefault(); release(); } });
// 長押しできない読み上げソフトなどでは、1回ごとにオンオフ
button.addEventListener('click', e => { if (e.detail === 0) (on ? release : press)(); });

// ---- 選んでいるボタンの目印の枠 ----
// 結果の札は「もう一回」を自動で選んだ状態にするので、そのままだと指で遊んでいても枠が出てしまう
addEventListener('keydown', () => document.body.classList.add('keys'), true);
addEventListener('pointerdown', () => document.body.classList.remove('keys'), true);

// ---- 音のボタン ----
// 音を出すときは、うっかり鳴らさないよう必ず確認する。消すのはすぐ。確認の札が出ている間は、ゲームを止める
const soundButton = $('sound'), soundAsk = $('sound-ask');
function showSound() {
  const on = Sound.on || Sound.waiting;
  soundButton.textContent = on ? '音あり' : '音なし'; // 今の状態を表す
  soundButton.classList.toggle('on', on);
}
soundButton.addEventListener('click', () => {
  if (Sound.on) turnSound(false);
  else { release(); soundAsk.showModal(); }
  showSound();
});
$('sound-yes').addEventListener('click', () => { turnSound(true); showSound(); soundAsk.close(); });
$('sound-no').addEventListener('click', () => soundAsk.close());
showSound();

// ---- 毎フレーム ----
showTime();
showBest();
openLevels();
let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  // 別のタブから戻ったときに一気に進まないよう、1コマの長さに上限をつける
  const dt = Math.min(0.05, Math.max(0, now - last) / 1000);
  last = now;
  if (soundAsk.open) return; // 音の確認中は、時間を止める
  updateOni(dt);
  updateChase(dt);
  for (const d of dust) d.age += dt * 1.8;
  removeIf(dust, d => d.age >= 1);
  updateWash(dt);
  updateGame(dt);
  updateConfetti(dt, W, H, u, riverY);
  draw(now / 1000);
  shakeScreen();
  motorSound(spin, boost);
  bgmSound(!$('levels').hidden);
  watchSound(dt);
}
requestAnimationFrame(frame);
