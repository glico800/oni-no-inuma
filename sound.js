// ===== 音 =====
// 洗濯機と鬼の叫びは音声ファイル（washer.wav / scream.wav / roar.wav / steps.wav。音ありにしたときに初めて読みこむ）、
// ヒビやメロディはその場で合成する（Web Audio）。出どころは README.md に。
// はじめて開いたときは必ず音なし。「音あり」にするときは、必ず確認の札を出す（main.js）。
// 選んだ設定は端末に保存して、次に開いたときに引き継ぐ。

const Sound = {
  on: false,
  waiting: false, // 前回「音あり」だった。ブラウザの決まりで、画面を1回押すまでは鳴らせないので待っている
  ac: null,      // AudioContext。音を出すと決めるまでは作らない
  out: null,     // 全部の音が通る出口
  stale: false,  // 画面が裏に回るなどして、ac が壊れているかもしれない。次に画面を押したときに作り直す
  files: {},     // 読みこんだ音声ファイル。ac を作り直しても使い回せる
  motor: null,   // 鳴りっぱなしの洗濯機の音
  scream: null,  // 鬼の叫び
  roar: null,    // 難易度おにの鬼が吠える声
  steps: null,   // 難易度おにの鬼の、重い足音
};
const SOUND_VOLUME = 0.55; // 全体の音量（0〜1）

// ---- 切り替え ----
// ボタンを押した流れの中で呼ぶこと（そうしないと、スマホでは音が出ない）
const SOUND_KEY = 'oni-no-inuma-sound';
function turnSound(on) {
  Sound.on = on;
  Sound.waiting = false;
  try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off'); } catch { /* 保存できなくても遊べる */ }
  if (on) { startSound(); return; }
  // 音なしにするときは、ぷつっと切れないように、すっと消す
  if (Sound.ac) Sound.out.gain.setTargetAtTime(0, Sound.ac.currentTime, 0.02);
}
// 音を出せる状態にする。iPhone では、別のアプリから戻ると ac が「動いているのに音が出ない」状態になることがあり、
// resume() では直らない。そのため、裏に回ったあとと「音あり」を押したときは、いつも新しく作り直す
function startSound() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { Sound.on = false; return; }
  const old = Sound.ac;
  Sound.stale = false;
  buildSound(new AC());
  if (old) old.close().catch(() => { /* もう壊れていて閉じられなくても、新しいほうで鳴る */ });
  Sound.ac.resume().catch(() => {});
  Sound.out.gain.setTargetAtTime(SOUND_VOLUME, Sound.ac.currentTime, 0.02);
}
// 前回「音あり」だったら、最初に画面を押したときに音の準備をする
try { Sound.waiting = localStorage.getItem(SOUND_KEY) === 'on'; } catch { /* 読めなければ音なし */ }
document.addEventListener('click', tapSound, true);
document.addEventListener('touchend', tapSound, true); // 洗濯ボタンの長押しでは、click が来ないことがある
function tapSound() {
  if (Sound.waiting) turnSound(true);
  else if (Sound.on && Sound.stale) startSound();
  else wakeSound();
}

// 止まっていた音を起こす
function wakeSound() {
  if (Sound.on && Sound.ac && Sound.ac.state !== 'running') Sound.ac.resume().catch(() => {});
}
// 画面が見えていない間は、完全に止める。戻ったら、まず起こしてみて、次に画面を押したときに作り直す
document.addEventListener('visibilitychange', () => {
  if (!Sound.ac) return;
  Sound.stale = true;
  if (document.hidden) Sound.ac.suspend().catch(() => {}); else wakeSound();
});
// 音の時計が進んでいるかを、毎フレーム見張る。電話などで止まったままなら、次に画面を押したときに作り直す
let soundClock = 0, clockStopped = 0;
function watchSound(dt) {
  if (!Sound.on || !Sound.ac) return;
  clockStopped = Sound.ac.currentTime === soundClock ? clockStopped + dt : 0;
  soundClock = Sound.ac.currentTime;
  if (clockStopped > 1) Sound.stale = true;
}

function buildSound(ac) {
  Sound.ac = ac;
  Sound.motor = null;
  bgm.out = null;
  Sound.out = ac.createGain();
  Sound.out.gain.value = 0;
  // 音が重なっても割れたり、急に大きくなりすぎたりしないように抑える
  const limit = ac.createDynamicsCompressor();
  limit.threshold.value = -14; limit.ratio.value = 12; limit.attack.value = 0.003;
  Sound.out.connect(limit).connect(ac.destination);
  Sound.noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); // 「ザー」の素
  const data = Sound.noise.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  loadSound('washer.wav').then((buffer) => { if (Sound.ac === ac) Sound.motor = buildMotor(buffer); }).catch(() => { /* 読めなければ、この音だけなしで遊べる */ });
  loadSound('scream.wav').then((buffer) => { Sound.scream = buffer; }).catch(() => {});
  loadSound('roar.wav').then((buffer) => { Sound.roar = buffer; }).catch(() => {});
  loadSound('steps.wav').then((buffer) => { Sound.steps = buffer; }).catch(() => {});
}

async function loadSound(file) {
  if (!Sound.files[file]) {
    const data = await (await fetch(file)).arrayBuffer();
    Sound.files[file] = await new Promise((ok, ng) => Sound.ac.decodeAudioData(data, ok, ng));
  }
  return Sound.files[file];
}

// ---- 部品 ----
function tone(type, freq, to = Sound.out) {
  const o = Sound.ac.createOscillator();
  o.type = type; o.frequency.value = freq;
  o.connect(to);
  return o;
}
function filter(type, freq, q, to) {
  const f = Sound.ac.createBiquadFilter();
  f.type = type; f.frequency.value = freq; f.Q.value = q;
  f.connect(to);
  return f;
}
function gain(value, to = Sound.out) {
  const g = Sound.ac.createGain();
  g.gain.value = value;
  g.connect(to);
  return g;
}
function hiss(to) {
  const n = Sound.ac.createBufferSource();
  n.buffer = Sound.noise; n.loop = true;
  n.connect(to);
  return n;
}
// 0 からぱっと立ち上がり、なめらかに消える音量。hold は、消え始めるまで伸ばす秒数
function swell(g, at, peak, attack, length, hold = 0) {
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(peak, at + attack);
  if (hold) g.gain.exponentialRampToValueAtTime(peak * 0.7, at + attack + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, at + length);
}

// ---- 洗濯機 ----
// ガタガタ揺れる洗濯機の録音。つなぎ目なしでくり返し、速くなるほど早回しにする
function buildMotor(buffer) {
  const volume = gain(0), tape = Sound.ac.createBufferSource();
  tape.buffer = buffer; tape.loop = true;
  tape.connect(volume);
  tape.start();
  return { tape, volume };
}
// 毎フレーム呼ぶ。spin: 回る勢い（0〜1）、boost: 速さ（1〜4倍）
function motorSound(spin, boost) {
  if (!Sound.on || !Sound.motor) return;
  const { tape, volume } = Sound.motor, now = Sound.ac.currentTime;
  const speed = 0.8 + 0.16 * boost;
  tape.playbackRate.setTargetAtTime(speed * (0.5 + 0.5 * spin), now, 0.05); // 止まるときは、ゆっくりになって消える
  volume.gain.setTargetAtTime(spin * (0.8 + 0.1 * boost), now, 0.05);
}

// 音が本当に鳴っているか（音ありでも、開き直した直後などは鳴らせないことがある）
const soundPlaying = () => Sound.on && !!Sound.ac && Sound.ac.state === 'running';

// ---- 鬼の叫び ----
// 太くてざらついた「わー！」。short: 犬猿雉に追われたときは、少し高く短く。
// roar: 難易度おにのリアルな鬼は、ライオンのような「がおー」
function screamSound(short, roar) {
  const sound = roar ? Sound.roar : Sound.scream;
  if (!Sound.on || !sound) return;
  const voice = Sound.ac.createBufferSource();
  voice.buffer = sound;
  voice.playbackRate.value = short ? 1.2 : 1;
  voice.connect(gain(1.5));
  voice.start();
}

// ---- 鬼が走る足音 ----
// 地面をける「ダッ」を1回。小さめの音。strong: 強い足と弱い足を交互にすると「ダダッ、ダダッ」と聞こえる
// notice: 画面の外からの予告は、洗濯機の音に埋もれないよう大きめに
function stepSound(strong, notice) {
  if (!Sound.on) return;
  const t = Sound.ac.currentTime, volume = (strong ? 0.5 : 0.32) * (notice ? 2.2 : 1);
  const body = gain(0), o = tone('triangle', 230, body); // 低い「ド」。スマホの小さなスピーカーでも聞こえる高さから落とす
  o.frequency.exponentialRampToValueAtTime(90, t + 0.07);
  swell(body, t, volume, 0.003, 0.1);
  o.start(t); o.stop(t + 0.12);
  const dirt = gain(0), n = hiss(filter('bandpass', 700, 0.8, dirt)); // 土をける「ザッ」
  swell(dirt, t, volume, 0.003, 0.06);
  n.start(t, Math.random()); n.stop(t + 0.08);
}

// 難易度おにの足音。象が土の道を走るような「ドスッ」。
// steps.wav には4歩分が0.5秒おきに入っているので、順番に1歩ずつ切り出して鳴らす（同じ音が続くと、機械っぽくなるため）
let stepCount = 0;
function heavyStepSound(strong) {
  if (!Sound.on || !Sound.steps) return;
  const foot = Sound.ac.createBufferSource();
  foot.buffer = Sound.steps;
  foot.playbackRate.value = 0.96 + Math.random() * 0.08;
  foot.connect(gain(strong ? 0.8 : 0.65));
  foot.start(0, (stepCount++ % 4) * 0.5, 0.5);
}

// ---- 液晶のヒビ ---- all: ぜんぶ割れたとき
function crackSound(all) {
  if (!Sound.on) return;
  const ac = Sound.ac, t = ac.currentTime, length = all ? 0.5 : 0.14;
  const g = gain(0);
  swell(g, t, all ? 2 : 1.8, 0.002, length);
  const n = hiss(filter('highpass', all ? 1800 : 2600, 0.7, g));
  n.start(t); n.stop(t + length);
  // ガラスの「チリン」。割れたときは、かけらの数だけばらばらに鳴る
  for (let i = 0; i < (all ? 12 : 3); i++) {
    const at = t + (all ? Math.random() * 0.5 : i * 0.025), v = gain(0);
    swell(v, at, 0.22, 0.002, 0.18);
    const o = tone('sine', 2400 + Math.random() * 3600, v);
    o.start(at); o.stop(at + 0.2);
  }
}

// ---- 短いメロディ ---- notes: [高さHz, 始まる時刻, 長さ, 音量]
function playNotes(type, notes) {
  if (!Sound.on) return;
  const t = Sound.ac.currentTime;
  for (const [freq, at, length, volume] of notes) {
    const g = gain(0), o = tone(type, freq, g);
    swell(g, t + at, volume, 0.008, length);
    o.start(t + at); o.stop(t + at + length + 0.02);
  }
}
// 昔話に合わせて、どちらも「ドレミソラ」だけで作る
const clearSound = () => playNotes('triangle', [
  [523, 0, 0.25, 0.4], [587, 0.12, 0.25, 0.4], [659, 0.24, 0.25, 0.4], [784, 0.36, 0.3, 0.4], [880, 0.5, 0.3, 0.4],
  [1047, 0.66, 0.9, 0.45], [523, 0.66, 0.9, 0.25], [784, 0.66, 0.9, 0.2],
]);
const sunsetSound = () => playNotes('sine', [[440, 0, 0.5, 0.45], [392, 0.32, 0.5, 0.45], [330, 0.64, 0.5, 0.45], [262, 0.96, 1, 0.45]]);

// ---- 難易度を選ぶ画面のBGM ----
// 明るいお囃子ふう。「音あり」になったことが、押したらすぐ分かるようにするためのもの。
// メロディは自作で、ほかの曲と同じく「ドレミソラ」だけ。1文字が8分音符1つ、- は休み。
// 小文字は低いほうの音（g=ソ a=ラ）、大文字は高いほう（C=ド D=レ E=ミ G=ソ）
const BGM = {
  beat: 0.215, // 8分音符の長さ（秒）
  volume: 0.5,
  tune: 'g-aC-ag-' + 'E-DCD---' + 'E-EG-ED-' + 'CDCag---' + 'a-CD-Ca-' + 'gaCED---' + 'EGEDC-aC' + 'D-EDC---',
  pitch: { g: 392, a: 440, C: 523.3, D: 587.3, E: 659.3, G: 784 },
  // 小節ごとの伴奏。[低い音, 合いの手の2つの音]
  chords: [[131, 330, 392], [196, 294, 392], [131, 330, 392], [220, 330, 440], [175, 349, 440], [196, 294, 392], [131, 330, 392], [131, 330, 392]],
};
const bgm = { out: null, next: 0, step: 0 };
// 毎フレーム呼ぶ。playing: 難易度を選ぶ画面が出ているか
function bgmSound(playing) {
  if (!Sound.on || !Sound.ac) return;
  const now = Sound.ac.currentTime;
  if (!playing) { // すっと消す。次に出るときは、頭から
    if (bgm.out) bgm.out.gain.setTargetAtTime(0, now, 0.06);
    bgm.out = null;
    return;
  }
  if (!bgm.out) {
    bgm.out = gain(BGM.volume);
    bgm.step = 0;
    bgm.next = now + 0.08;
  }
  if (bgm.next < now) bgm.next = now + 0.05; // 画面が止まっていたら、続きから鳴らし直す
  while (bgm.next < now + 0.25) { // 少し先の分まで予約しておくと、画面がかくついても曲は乱れない
    bgmStep(bgm.step++, bgm.next);
    bgm.next += BGM.beat;
  }
}
function bgmStep(step, at) {
  const i = step % BGM.tune.length, inBar = i % 8, [low, ...high] = BGM.chords[Math.floor(i / 8)];
  const note = BGM.pitch[BGM.tune[i]];
  if (note) { pluck('triangle', note, at, 0.5, 0.42); pluck('sine', note * 2, at, 0.16, 0.2); } // 木琴のような、ころんとした音
  if (inBar % 4 === 0) pluck('triangle', inBar ? low * 1.5 : low, at, 0.42, 0.35);
  if (inBar % 4 === 2) for (const h of high) pluck('triangle', h, at, 0.13, 0.16);
  if (inBar % 2 === 0) { // 「チャッ」と小さな合いの手
    const g = gain(0, bgm.out), n = hiss(filter('highpass', 5000, 0.7, g));
    swell(g, at, inBar % 4 ? 0.1 : 0.05, 0.002, 0.05);
    n.start(at); n.stop(at + 0.06);
  }
}
// はじいて、すっと消える音
function pluck(type, freq, at, volume, length) {
  const g = gain(0, bgm.out), o = tone(type, freq, g);
  swell(g, at, volume, 0.005, length);
  o.start(at); o.stop(at + length + 0.02);
}
