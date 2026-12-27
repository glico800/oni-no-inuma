// ===== クリアのお祝いの紙吹雪 =====
// 空からひらひら落ちて、川に着くと水に浮かび、下流（右）へ流れていく。次の画面へ進むまで、ずっと降り続ける。

const CONFETTI_COLORS = ['#e8675a', '#f4c14f', '#63ab84', '#4f86c6', '#f29bb0', '#ffffff'];
const CONFETTI_GOLD = ['#ffd84a', '#f0b429', '#fff0a8', '#e8392e', '#ffffff']; // いちばん難しいときは、金と紅白
const confetti = { falling: false, time: 0, rate: 0, burst: 0, colors: CONFETTI_COLORS, papers: [] };

// 降らせ始める。rate は、落ち着いたあとに1秒あたり降る枚数
function startConfetti(rate, gold) {
  Object.assign(confetti, { falling: true, time: 0, rate, burst: rate * 2 }); // 最初は、まとめてどっと降る
  confetti.colors = gold ? CONFETTI_GOLD : CONFETTI_COLORS;
}

// 次のゲームの邪魔にならないよう、空中の分は消す。川に浮かんだ分はそのまま流れていく
function stopConfetti() {
  confetti.falling = false;
  confetti.papers = confetti.papers.filter(p => p.wet);
}

// W, H は画面の大きさ、riverY は川の始まる高さ
function updateConfetti(dt, W, H, u, riverY) {
  // 最初のひとかたまりのあとは勢いよく降り、数秒かけて落ち着く
  confetti.time += dt;
  const rate = confetti.rate * (1 + 1.5 * Math.exp(-confetti.time / 2));
  for (let n = confetti.falling ? confetti.burst + dt * rate + Math.random() : 0; n >= 1; n--) {
    const first = confetti.burst > 0;
    confetti.papers.push({
      x: Math.random() * W, y: -10 * u - (first ? Math.random() * H * 0.3 : 0), vy: (210 + Math.random() * 130) * u,
      land: riverY + (10 + Math.random() * 48) * u, // 落ちる場所。奥から手前までばらばらに
      size: (7 + Math.random() * 6) * u,
      color: confetti.colors[Math.floor(Math.random() * confetti.colors.length)],
      sway: Math.random() * 7, age: 0, angle: Math.random() * 7, wet: false,
    });
  }
  confetti.burst = 0;
  for (const p of confetti.papers) {
    p.age += dt;
    if (p.wet) {
      p.x += (40 + p.size) * u * Math.min(1, p.age * 2) * dt;
      continue;
    }
    p.x += Math.sin(p.age * 3 + p.sway) * 46 * u * dt;
    p.y += p.vy * (0.75 + 0.25 * Math.sin(p.age * 6 + p.sway)) * dt; // ひらひらと、速くなったり遅くなったり
    if (p.y >= p.land) Object.assign(p, { y: p.land, wet: true, age: 0 });
  }
  confetti.papers = confetti.papers.filter(p => p.x < W + 20 * u && !(p.wet && p.age > 9));
}

function drawConfetti(c, u) {
  for (const p of confetti.papers) {
    c.save();
    c.translate(p.x, p.y);
    if (p.wet) {
      // 着水の波紋
      if (p.age < 0.6) {
        c.strokeStyle = `rgba(255,255,255,${0.8 - p.age / 0.75})`;
        c.lineWidth = 1.5 * u;
        c.beginPath(); c.ellipse(0, 0, p.size + p.age * 24 * u, (p.size + p.age * 24 * u) * 0.28, 0, 0, 7); c.stroke();
      }
      c.globalAlpha = Math.min(1, 9 - p.age);
      c.translate(0, Math.sin(p.age * 3 + p.sway) * 1.2 * u);
      c.scale(1, 0.42); // 水面に寝ている
      c.rotate(p.angle + p.age * 0.3);
    } else {
      c.rotate(p.angle + Math.sin(p.age * 2.4 + p.sway) * 0.9);
      c.scale(1, Math.cos(p.age * 7 + p.sway)); // くるくる裏返る
    }
    c.fillStyle = p.color;
    c.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
    c.restore();
  }
}
