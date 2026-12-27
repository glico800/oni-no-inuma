# 鬼の居ぬ間に洗濯

鬼がいない間に、ドラム式洗濯機を押しっぱなしにして洗濯します。離すと止まります。押した時間が長いほど洗濯が速くなり、離しても速さは残ります。水は川から汲みます。昔話の鬼は洗濯機を知らないので、動いているのを見ると怖くて叫びます。その大声で洗濯の速さが元に戻り、進捗ゲージの液晶にヒビが入ります（進み具合は減りません）。3回（「おに」は1回）見つかると液晶が割れて、ゲームオーバーです。
鬼は立ち止まったり、前を向いたまま下がったり、犬・猿・雉に追いかけられて戻ってきたりします（「おに」の鬼は、追いかけられません）。ゲージが100%になったらクリアで、タイムを競います（自己ベストと、「おに」のクリアまでの挑戦回数は、その端末のブラウザに保存）。
結果はXに投稿できます（投稿画面を開くだけで、勝手には投稿しません）。クリアすると、難易度ごとの称号がもらえます。
難易度は やさしい・ふつう・むずかしい・おに の4つ。むずかしい以上は、日没までに終わらないと失敗です。「おに」は、むずかしいをクリアすると選べるようになります。

- `index.html` … 画面の骨組み
- `levels.js` … 難易度の設定表（難しさの調整はここだけ）
- `sky.js` … 空と太陽
- `scene.js` … 背景
- `river.js` … 川と、水を汲むホースの絵
- `oni.js` … 鬼の描き分けと、叫びの演出
- `oni-painted.js` … 絵の鬼（やさしい・ふつう・むずかしい）
- `blast.js` … リアルな鬼の叫び。空気がゆがみ、土ぼこりが吹き飛ぶ
- `oni-real.js` … リアルな鬼（おに）。`oni.webp` のコマを切り替えて動かす
- `oni.webp` … 3Dで作った鬼を焼いた画像
- `animals.js` … 犬・猿・雉の絵
- `washer.js` … 洗濯機と、目を回したときのひよこの絵
- `gauge.js` … 洗濯機の上の進捗ゲージとヒビの絵
- `sound.js` … 音（はじめは必ず音なし。選んだほうを次も引き継ぐ）
- `washer.wav` / `scream.wav` / `roar.wav` / `steps.wav` … 洗濯機の音、鬼の叫び、難易度おにの「がおー」と重い足音（出どころは下の「音の出どころ」）
- `confetti.js` … むずかしい以上をクリアしたときの紙吹雪
- `main.js` … 動き（数字の調整は `CONFIG`）

素の HTML / CSS / JavaScript だけで、ビルドは不要です。

## OGP画像

`ogp.png` はゲームの画面から作ったもの。

## 音の出どころ

- `washer.wav` … Freesound の「Washing Machine Spins」（DJ Burnham、CC0、https://freesound.org/people/DJ%20Burnham/sounds/141683/ ）の一部をくり返せるように加工。
- 難易度を選ぶ画面のBGM … 自作の曲を、その場で合成（`sound.js` の `BGM`）。
- `scream.wav` … 計算で合成した「わー！」（素材なし）。
- `roar.wav` … Freesound の「Lion loud.mp3」（Bidone、CC0、https://freesound.org/people/Bidone/sounds/69570/ ）、「Tiger Roar」（lauramellis、CC0、https://freesound.org/people/lauramellis/sounds/263115/ ）、「angry tiger」（schots、CC0、https://freesound.org/people/schots/sounds/439280/ ）を低くして重ねたもの。
- `steps.wav` … The Designer's Choice UCS Collection（Nicholas A. Judy、CC0）の倒れる音と走る足音を加工して重ねたもの。Freesound の「Big Monster Stomp」（Yoyamen1212、CC0、https://freesound.org/s/812538/ ）と「Stomping Ground Super Bassy」（oscaraudiogeek、CC0、https://freesound.org/s/334228/ ）も使用。
