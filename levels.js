// ===== 難易度の設定表 =====
// 難しさの調整は、ぜんぶここの数字を変えるだけ。
//
// title        … クリアしたときにもらえる称号
// look         … 鬼の見た目。painted（絵の鬼）か real（リアルな鬼）
// walk         … 鬼の歩く速さの倍率（ダッシュは全難易度で同じ）。難しくなるほど速い。速いと早く去ってくれる分、洗濯の量で釣り合いをとる
// lives        … ライフの数。この回数見つかると、液晶が割れてゲームオーバー
// grace        … 鬼が見え始めてから「見つかった」になるまでの秒数。短いほど反射神経がいる
// away         … 鬼がいない時間（秒）の [最短, 最長]。短いほどよく来る。1ゲームが短いので、0.3秒違うだけでもかなり変わる
// dashChance   … ダッシュで走り抜けていく確率
// dashSlowChance … ダッシュの途中で、急にゆっくりになる確率（左右どちら向きでも。省略するとならない）
// feintChance  … 1回の通行で、フェイントを1つかける確率
// feints       … 使うフェイント。この中から1つ選ぶ。難しくなるほど増えるが、おには怖さを優先して chased と peek（かわいい）を入れない
//                stop:立ち止まる / back:前を向いたまま下がる / chased:犬猿雉に追われて逃げる / tempo:速くなったり遅くなったり /
//                reverse:反対側（右）からダッシュ / peek:左右どちらかの端から、ちらっと覗いて帰る
// newFeint     … その難易度で新しく入るフェイント。ほかより出やすい（何倍かは main.js の CONFIG.newFeintWeight）
// returnChance … 右へ出たあと、すぐ戻ってくる確率
// wash         … 洗濯の量。×1.0の速さのまま洗い続けたとき、100%になるまでの秒数。大きいほど1ゲームが長い
// limit        … 日没までの秒数。0 なら時間制限なし（太陽は動かない）
// confetti     … クリアしたときに降り続ける紙吹雪の、1秒あたりの枚数（省略すると出ない）
// countTries   … true なら、クリアまでに何回挑戦したかを数えて記録する
// unlockBy     … この id の難易度をクリアするまで、選択画面に出さない（省略すると最初から出る）
const LEVELS = [
  { id: 'easy',   name: 'やさしい',   title: '洗濯屋見習い', look: 'painted', walk: 0.65, lives: 3, grace: 0.60, away: [2.2, 3.2], dashChance: 0.25, feintChance: 0.35, returnChance: 0.15, wash: 15, limit: 0,
    feints: ['stop', 'back', 'chased'] },
  { id: 'normal', name: 'ふつう',     title: '洗濯職人', look: 'painted', walk: 0.85, lives: 3, grace: 0.50, away: [1.7, 2.6], dashChance: 0.30, feintChance: 0.45, returnChance: 0.20, wash: 14, limit: 0,
    feints: ['stop', 'back', 'chased', 'tempo'], newFeint: 'tempo' },
  { id: 'hard',   name: 'むずかしい', title: '洗濯の達人', look: 'painted', walk: 1.1,  lives: 3, grace: 0.42, away: [1.4, 2.4], dashChance: 0.35, feintChance: 0.50, returnChance: 0.25, wash: 23, limit: 20, confetti: 22,
    feints: ['stop', 'back', 'chased', 'tempo', 'peek'], newFeint: 'peek' },
  { id: 'oni',    name: 'おに',       title: '洗濯の鬼', look: 'real',    walk: 1.4,  lives: 1, grace: 0.38, away: [1.1, 2],   dashChance: 0.45, dashSlowChance: 0.5, feintChance: 0.60, returnChance: 0.35, wash: 35, limit: 20, confetti: 38, countTries: true, unlockBy: 'hard',
    feints: ['stop', 'back', 'tempo', 'reverse'], newFeint: 'reverse' },
];
