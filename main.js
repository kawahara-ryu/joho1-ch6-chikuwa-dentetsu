/**
 * ちくわ電鉄 〜サイコロ期待値と物件データ総資産バトル〜 (main.js)
 */
const sound = new LegoSoundEngine();
const ROUTE = ['S', 'B', 'Y', 'B', 'R', 'B', 'Y', 'B', 'R', 'B', 'Y', 'B', 'G'];
let pos = 0, money = 10, month = 4, year = 1, simDone = false, rolledOnce = false;
let hasOutlier = false, s2Ok = false;
const s3Ok = { 1: false, 2: false };
const clearedStages = { 1: false, 2: false, 3: false, 4: false };

const PROPS = [
    { id: 0, name: '駅前ちくわ屋', price: 4, rate: 50, owned: false },
    { id: 1, name: 'おでん特急工場', price: 6, rate: 40, owned: false },
    { id: 2, name: 'バナナ直売所', price: 2, rate: 80, owned: false },
];

function showScreen(id) { document.querySelectorAll('.screen').forEach(s => s.classList.remove('active')); document.getElementById(id)?.classList.add('active'); }
function toggleAudio() { const btn = document.getElementById('btn-audio'); if (btn) sound.toggleMute(btn, 'main'); }
function startApp() { sound.playClick(); showScreen('screen-play'); switchStage(1); }
function startAtStage(n) { sound.playClick(); showScreen('screen-play'); switchStage(n); }
function restartApp() { sound.playClick(); showScreen('screen-title'); }

function switchStage(num) {
    sound.playClick();
    document.querySelectorAll('.st-tab').forEach(t => t.classList.toggle('active', Number(t.dataset.st) === num));
    document.querySelectorAll('.stage-pane').forEach(p => p.classList.remove('active'));
    document.getElementById(`stage-${num}`)?.classList.add('active');
    if (num === 1) drawRail();
}

function updateHud() {
    document.getElementById('hud-date') && (document.getElementById('hud-date').textContent = `${year}年目 ${month}月`);
    document.getElementById('hud-money') && (document.getElementById('hud-money').textContent = `${money}億円`);
    document.getElementById('hud-goal') && (document.getElementById('hud-goal').textContent = `あと ${Math.max(0, ROUTE.length - 1 - pos)}マス`);
    const rank = money >= 25 ? '伝説大社長' : money >= 15 ? '中堅社長' : '見習い社長';
    document.getElementById('hud-rank') && (document.getElementById('hud-rank').textContent = rank);
    document.getElementById('clear-money') && (document.getElementById('clear-money').textContent = `${money}億円`);
    document.getElementById('clear-props') && (document.getElementById('clear-props').textContent = `${PROPS.filter(p => p.owned).length}件`);
    for (let i = 1; i <= 4; i++) document.querySelector(`.st-tab[data-st="${i}"]`)?.classList.toggle('done', clearedStages[i]);
}

function drawRail() {
    const cv = document.getElementById('rail-cv'); if (!cv) return;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#050C1F'; ctx.fillRect(0, 0, cv.width, cv.height);
    const startX = 34, stepX = 41, y = 84;
    ctx.strokeStyle = '#94A3B8'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(startX, y); ctx.lineTo(startX + (ROUTE.length - 1) * stepX, y); ctx.stroke();
    ROUTE.forEach((st, i) => {
        const x = startX + i * stepX;
        const col = st === 'B' ? '#2563EB' : st === 'R' ? '#DC2626' : st === 'Y' ? '#FACC15' : st === 'G' ? '#10B981' : '#64748B';
        ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y, st === 'G' ? 16 : 12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#FFF'; ctx.lineWidth = 2; ctx.stroke();
        ctx.fillStyle = st === 'Y' ? '#0F172A' : '#FFF'; ctx.font = 'bold 10px Consolas'; ctx.textAlign = 'center';
        ctx.fillText(st === 'G' ? '★' : st, x, y + 4);
    });
    const tx = startX + pos * stepX;
    if (window.LegoPixelWorld) {
        window.LegoPixelWorld.drawSprite(ctx, 'chikuwa', tx - 14, y - 54, 1.9, 0, { mood: 'doya' });
    }
    ctx.fillStyle = '#FEF08A'; ctx.font = 'bold 11px Consolas'; ctx.textAlign = 'center';
    ctx.fillText(`現在地: ${pos}/${ROUTE.length - 1}`, cv.width / 2, 132);
}

function rollDice(n) {
    sound.playClick();
    let sum = 0;
    const rolls = [];
    for (let i = 0; i < n; i++) { const d = 1 + Math.floor(Math.random() * 6); rolls.push(d); sum += d; }
    pos = Math.min(ROUTE.length - 1, pos + sum);
    month++; if (month > 12) { month = 1; year++; }
    const cell = ROUTE[pos];
    let msg = `出目 [${rolls.join('+')}] = ${sum}マス前進！ `;
    if (cell === 'B') { money += 3; msg += '青駅で +3億円 ゲット！'; sound.playSuccess(); }
    else if (cell === 'R') { money = Math.max(2, money - 2); msg += '赤駅で -2億円…'; sound.playAlert(); }
    else if (cell === 'Y') { money += 1; msg += '黄駅でボーナス +1億円！'; sound.playLightOn(); }
    else if (cell === 'G') { money += 10; msg += '★ 目的地到着！援助金 +10億円！'; pos = 0; sound.playFanfare(); }
    rolledOnce = true;
    document.getElementById('s1-msg') && (document.getElementById('s1-msg').textContent = msg);
    checkS1Clear();
    drawRail();
    updateHud();
}

function simDice100() {
    sound.playLightOn();
    const counts = [0, 0, 0, 0, 0, 0];
    let total = 0;
    for (let i = 0; i < 100; i++) {
        const d = Math.floor(Math.random() * 6);
        counts[d]++;
        total += (d + 1);
    }
    const mean = (total / 100).toFixed(2);
    const cv = document.getElementById('dice-hist-cv');
    if (cv) {
        const ctx = cv.getContext('2d');
        ctx.fillStyle = '#050C1F'; ctx.fillRect(0, 0, cv.width, cv.height);
        const maxC = Math.max(...counts, 25);
        counts.forEach((c, i) => {
            const x = 44 + i * 76, h = Math.round((c / maxC) * 76);
            ctx.fillStyle = '#38BDF8'; ctx.fillRect(x, 96 - h, 46, h);
            ctx.fillStyle = '#FEF08A'; ctx.font = 'bold 11px Consolas'; ctx.textAlign = 'center';
            ctx.fillText(`${c}回`, x + 23, 92 - h);
            ctx.fillStyle = '#CBD5E1'; ctx.fillText(`${i + 1}`, x + 23, 112);
        });
    }
    document.getElementById('dice-sim-lbl') && (document.getElementById('dice-sim-lbl').innerHTML = `100回試行の標本平均 = <strong style="color:#FEF08A;">${mean}</strong>（理論期待値 = <strong>3.50</strong> に近づく！）`);
    simDone = true;
    checkS1Clear();
}

function checkS1Clear() {
    const b1 = document.getElementById('badge-s1');
    if (rolledOnce && simDone && b1) { b1.textContent = 'クリア済 ✓'; b1.classList.add('ok'); clearedStages[1] = true; updateHud(); }
}

function renderProps() {
    const wrap = document.getElementById('prop-grid'); if (!wrap) return;
    wrap.innerHTML = PROPS.map(p => {
        const rev = (p.price * p.rate / 100).toFixed(1);
        return `<div class="prop-card ${p.owned ? 'owned' : ''}">
            <strong>${p.name} ${p.owned ? '★所有済' : ''}</strong>
            <div>価格: ${p.price}億円 / 収益率: ${p.rate}%（年+${rev}億）</div>
            ${p.owned ? '' : `<button type="button" class="dt-btn primary" style="margin-top:6px;width:100%;" onclick="buyProp(${p.id})">購入する</button>`}
        </div>`;
    }).join('');
}

function buyProp(id) {
    const p = PROPS[id]; if (!p || p.owned) return;
    if (money < p.price) { sound.playAlert(); return; }
    money -= p.price; p.owned = true;
    sound.playSuccess(); renderProps(); updateHud();
}

function toggleOutlier() {
    hasOutlier = !hasOutlier;
    sound.playClick();
    const btn = document.getElementById('btn-toggle-ol');
    if (btn) btn.textContent = hasOutlier ? '↩ 外れ値（100億円）を取り除く' : '⚠️ 超高額駅（外れ値100億円）を追加';
    renderOutlier();
}

function renderOutlier() {
    const data = hasOutlier ? [2, 3, 4, 5, 100] : [2, 3, 4, 5, 6];
    const mean = (data.reduce((a, b) => a + b, 0) / data.length).toFixed(1);
    const med = data[2];
    const st = document.getElementById('ol-stats');
    if (st) st.innerHTML = `データ: [${data.join(', ')}] → 平均値 = <strong>${mean}億円</strong> / 中央値 = <strong>${med}億円</strong>`;
    const svgWrap = document.getElementById('ol-svg');
    if (svgWrap) {
        const mx = hasOutlier ? 105 : 10;
        svgWrap.innerHTML = `<svg viewBox="0 0 420 56" width="100%" style="max-width:420px;">
            <line x1="20" y1="30" x2="400" y2="30" stroke="#475569" stroke-width="2"/>
            ${data.map(v => `<circle cx="${20 + (v / mx) * 370}" cy="30" r="6" fill="${v > 50 ? '#EF4444' : '#38BDF8'}"/>`).join('')}
            <line x1="${20 + (med / mx) * 370}" y1="10" x2="${20 + (med / mx) * 370}" y2="48" stroke="#10B981" stroke-width="2.5"/>
            <text x="${Math.min(370, 20 + (med / mx) * 370)}" y="54" fill="#6EE7B7" font-size="9" text-anchor="middle">中央値${med}</text>
            <line x1="${20 + (Number(mean) / mx) * 370}" y1="10" x2="${20 + (Number(mean) / mx) * 370}" y2="48" stroke="#FACC15" stroke-width="2.5" stroke-dasharray="3 2"/>
            <text x="${Math.min(380, Math.max(40, 20 + (Number(mean) / mx) * 370))}" y="9" fill="#FEF08A" font-size="9" text-anchor="middle">平均${mean}</text>
        </svg>`;
    }
}

function renderS2Check() {
    const w = document.getElementById('s2-check'); if (!w) return;
    w.innerHTML = `<strong>チェック問題：</strong>1駅だけ100億円という極端な外れ値が含まれるとき、影響を受けにくい代表値はどっち？
        <div class="opts-row">
            <button type="button" class="opt-btn" onclick="chkS2(true,this)">中央値</button>
            <button type="button" class="opt-btn" onclick="chkS2(false,this)">平均値</button>
        </div>`;
}
function chkS2(ok, btn) {
    btn.classList.add(ok ? 'correct' : 'wrong');
    if (ok) { sound.playSuccess(); s2Ok = true; clearedStages[2] = true; const b = document.getElementById('badge-s2'); if (b) { b.textContent = 'クリア済 ✓'; b.classList.add('ok'); } updateHud(); }
    else sound.playAlert();
}

function renderS3() {
    const w = document.getElementById('s3-checks'); if (!w) return;
    w.innerHTML = `
        <div class="chk-card ${s3Ok[1] ? 'ok' : ''}"><strong>問1：</strong>上のクロス集計表の <strong>※</strong> に入る数は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS3(1,true,this)">10</button><button type="button" class="opt-btn" onclick="chkS3(1,false,this)">12</button><button type="button" class="opt-btn" onclick="chkS3(1,false,this)">14</button></div></div>
        <div class="chk-card ${s3Ok[2] ? 'ok' : ''}"><strong>問2：</strong>回答の種類が少なく集計しやすくしたい時、適している形式は？
            <div class="opts-row"><button type="button" class="opt-btn" onclick="chkS3(2,true,this)">選択式</button><button type="button" class="opt-btn" onclick="chkS3(2,false,this)">自由記述</button></div></div>`;
}
function chkS3(id, ok, btn) {
    btn.classList.add(ok ? 'correct' : 'wrong');
    if (ok) { sound.playSuccess(); s3Ok[id] = true; if (s3Ok[1] && s3Ok[2]) { clearedStages[3] = true; const b = document.getElementById('badge-s3'); if (b) { b.textContent = 'クリア済 ✓'; b.classList.add('ok'); } } updateHud(); }
    else sound.playAlert();
}

const toraModal = LegoUI.createToraModal({
    modalId: 'modal-tora', title: '📘 虎の巻：期待値・外れ値・クロス集計', soundEngine: sound,
    tabs: [
        { label: '1. 期待値', html: '<p>確率的シミュレーションは<strong>試行回数を十分大きくする</strong>と、標本平均が理論上の平均（期待値）へ近づきます（サイコロ1個=3.5）。</p>' },
        { label: '2. 外れ値', html: '<p>極端な外れ値があると<strong>平均値は大きく引っ張られる</strong>。中央値は影響を受けにくい！</p>' },
        { label: '3. クロス集計', html: '<p>属性×回答を組み合わせた表。合計から逆算でき、選択肢が限定されるアンケートは<strong>選択式</strong>が集計しやすい。</p>' },
    ]
});

/* S4: 共通テスト実戦演習（6問・中立SVG・バイアス0/6） */
const quizDataRaw = [
    {
        title: 'Q1. 確率シミュレーションと期待値（2025第1回共テ模試型）',
        text: '図のようにサイコロの試行回数を10回から1000回へ増やすと、標本平均はどうなるか。',
        guideHint: '青い折れ線が右へ行くほど黄色い破線（理論上の期待値 3.5）にどんどん近づいていくよ！',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📊 図1：サイコロ試行回数と標本平均の収束（大数の法則）</div>
        <div class="mock-vis-svg-box">
            <svg viewBox="0 0 560 118" role="img" aria-label="試行回数が増えると期待値3.5に収束するグラフ">
                <rect x="0" y="0" width="560" height="118" rx="6" fill="#0B152B"/>
                <line x1="48" y1="92" x2="528" y2="92" stroke="#475569" stroke-width="1.8"/>
                <line x1="48" y1="52" x2="528" y2="52" stroke="#FACC15" stroke-width="1.8" stroke-dasharray="6 4"/>
                <text x="524" y="45" fill="#FEF08A" font-size="10.5" font-weight="bold" text-anchor="end">期待値 3.5（理論平均）</text>
                <polyline points="56,82 110,20 170,74 235,34 300,62 370,46 445,54 520,52" fill="none" stroke="#38BDF8" stroke-width="2.5"/>
                <text x="72" y="108" fill="#93C5FD" font-size="10" text-anchor="middle">10回</text>
                <text x="275" y="108" fill="#93C5FD" font-size="10" text-anchor="middle">100回</text>
                <text x="500" y="108" fill="#86EFAC" font-size="10" font-weight="bold" text-anchor="middle">1000回</text>
            </svg>
        </div>
    </div>`,
        opts: ['常に最大値の6に固定される', '理論上の期待値3.5に近づく', '必ず最小値の1に収束する', '回数を増やすほどばらつく'],
        ans: 1, exp: '十分に多くの回数を試行して平均を取ると、理論上の平均（期待値＝3.5）に近づく性質があります。',
        elimReasons: {
            '常に最大値の6に固定される': '1〜6が等確率で出るため6だけが出ることはありません。',
            '必ず最小値の1に収束する': '最小値ではなく期待値（平均）へ収束します。',
            '回数を増やすほどばらつく': '回数を増やすほど偶然の偏りが平均化されて安定します。'
        }
    },
    {
        title: 'Q2. クロス集計表の空欄（文科省サンプル問題型）',
        text: '図のクロス集計表で、決勝進出チームの合計が16のとき <strong>※</strong> の値はいくつか。',
        guideHint: '横の合計は 16！左の 5 と右の 3 を 16 から引き算して空欄を求めよう。',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📋 表2：決勝進出16チームのクロス集計表</div>
        <table class="mock-tbl">
            <thead><tr><th>区分</th><th>Q1未満</th><th>Q1〜Q3（※）</th><th>Q3超</th><th>計</th></tr></thead>
            <tbody><tr><td><strong>決勝進出</strong></td><td>5</td><td class="q-blank" data-reveal="8">［ ？ ］</td><td>3</td><td><strong>16</strong></td></tr></tbody>
        </table>
    </div>`,
        opts: ['6', '8', '9', '11'],
        ans: 1, exp: '横の合計は 16 なので、16 − 5 − 3 = 8 が入ります。',
        elimReasons: {
            '6': '5 + 6 + 3 = 14 となり合計16と一致しません。',
            '9': '5 + 9 + 3 = 17 となり合計16を超えてしまいます。',
            '11': '5 + 11 + 3 = 19 となり合計16と一致しません。'
        }
    },
    {
        title: 'Q3. アンケート回答方式の設計（2025第3回共テ模試型）',
        text: '図のように回答の種類が少なく範囲も決まっている質問に適した方式はどれか。',
        guideHint: '答えの種類が「朝・昼・夜」のように決まっているときは、どちらの方式が誤入力を防げるかな？',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📋 表3：アンケート回答方式（自由記述 vs 選択式）の比較</div>
        <table class="mock-tbl">
            <thead><tr><th>方式</th><th>表記揺れ・誤入力</th><th>集計のしやすさ</th><th>適する設問例</th></tr></thead>
            <tbody>
                <tr><td>自由記述</td><td class="ng-mark">起きやすい</td><td>手間が大きい</td><td>改善の具体的アイデア</td></tr>
                <tr><td>選択式</td><td class="ok-mark">防ぎやすい ○</td><td class="ok-mark">正確・高速 ○</td><td>利用時間帯（朝/昼/夜）</td></tr>
            </tbody>
        </table>
    </div>`,
        opts: ['自由記述で何でも入力させる', '選択式で誤入力を防止する！', '設問そのものを全て削除する', '記号や数値のみランダム入力'],
        ans: 1, exp: '種類が限定される設問は選択式にすると範囲外の誤入力を防げ、集計も正確・高速になります。',
        elimReasons: {
            '自由記述で何でも入力させる': '表記揺れや範囲外の回答が混入し集計ミスが増えます。',
            '設問そのものを全て削除する': '必要なデータ自体が得られなくなります。',
            '記号や数値のみランダム入力': '回答の意味が失われて分析できなくなります。'
        }
    },
    {
        title: 'Q4. 外れ値と代表値',
        text: '図のように1件だけ極端に大きい値があるデータで、代表値として比較しやすいものはどれか。',
        guideHint: '外れ値に引っ張られにくく「データ全体の真ん中」を安定して表す代表値はどれかな？',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📊 図4：極端に大きい外れ値が1件あるドットプロット</div>
        <div class="mock-vis-svg-box">
            <svg viewBox="0 0 560 98" role="img" aria-label="右端に外れ値がある分布図">
                <rect x="0" y="0" width="560" height="98" rx="6" fill="#0B152B"/>
                <line x1="36" y1="54" x2="524" y2="54" stroke="#64748B" stroke-width="2"/>
                <circle cx="64" cy="54" r="7" fill="#38BDF8"/><circle cx="84" cy="54" r="7" fill="#38BDF8"/>
                <circle cx="104" cy="54" r="7" fill="#38BDF8"/><circle cx="124" cy="54" r="7" fill="#38BDF8"/>
                <circle cx="144" cy="54" r="7" fill="#38BDF8"/>
                <circle cx="492" cy="54" r="9" fill="#EF4444" stroke="#FEF08A" stroke-width="2"/>
                <text x="104" y="80" fill="#BAE6FD" font-size="10.5" text-anchor="middle">大多数のデータ</text>
                <text x="492" y="32" fill="#FCA5A5" font-size="11" font-weight="bold" text-anchor="middle">極端な外れ値！</text>
                <text x="280" y="80" fill="#FEF08A" font-size="10" text-anchor="middle">平均値 → 右に引きずられる ／ 中央値 → 安定</text>
            </svg>
        </div>
    </div>`,
        opts: ['最大値から最小値を引いた範囲', '外れ値に影響されにくい中央値', '全ての値を足して割った平均値', '外れ値だけを2倍にした合計値'],
        ans: 1, exp: '中央値は並べた時の真ん中の値なので、極端な外れ値があっても大きく歪みません。',
        elimReasons: {
            '最大値から最小値を引いた範囲': '範囲は最大値・最小値を使うため外れ値の影響を強く受けます。',
            '全ての値を足して割った平均値': '平均値は極端に大きな値に強く引きずられます。',
            '外れ値だけを2倍にした合計値': 'さらに外れ値の影響を拡大してしまいます。'
        }
    },
    {
        title: 'Q5. クロス集計を使う目的（2025第3回共テ模試型）',
        text: '図のように「学年」と「利用時間帯」を掛け合わせて集計する手法はどれか。',
        guideHint: '「学年（属性）× 利用時間帯（回答）」のように2軸の表で関係性を分析する手法名を選ぼう！',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📋 表5：2つの項目を掛け合わせた集計表の例</div>
        <table class="mock-tbl">
            <thead><tr><th>学年 ＼ 時間帯</th><th>朝</th><th>昼</th><th>夜</th><th>計</th></tr></thead>
            <tbody>
                <tr><td>1年生</td><td>12</td><td>28</td><td>10</td><td>50</td></tr>
                <tr><td>2年生</td><td>8</td><td>18</td><td>24</td><td>50</td></tr>
            </tbody>
        </table>
    </div>`,
        opts: ['データの単純な削除', '属性別のクロス集計', '画像の可逆圧縮処理', 'パスワードのハッシュ'],
        ans: 1, exp: '回答者の属性と質問項目を組み合わせて表にまとめ、関係性を分析する手法をクロス集計といいます。',
        elimReasons: {
            'データの単純な削除': '削除ではなく組み合わせて集計する手法です。',
            '画像の可逆圧縮処理': 'データ圧縮技術であり統計集計とは無関係です。',
            'パスワードのハッシュ': 'セキュリティ技術であり統計分析ではありません。'
        }
    },
    {
        title: 'Q6. 割合の比較と母数の落とし穴',
        text: '図のA店・B店について、売上件数だけでなく「割合」も確認すべき理由はどれか。',
        guideHint: '件数だけ見るとA店(40＞14)だけど、割合で比べるとB店(70%＞40%)が逆転するよ！なぜ割合が必要かな？',
        svg: `<div class="mock-vis-wrap">
        <div class="mock-vis-cap">📋 表6：A店・B店の来店客数（母数）と購入割合の比較</div>
        <table class="mock-tbl">
            <thead><tr><th>店舗</th><th>来店客数（母数）</th><th>購入件数</th><th>購入率（割合）</th></tr></thead>
            <tbody>
                <tr><td><strong>A店</strong></td><td>100人</td><td>40件</td><td class="q-blank" data-reveal="40%">［ ？ ］</td></tr>
                <tr><td><strong>B店</strong></td><td>20人</td><td>14件</td><td class="q-blank" data-reveal="70%">［ ？ ］</td></tr>
            </tbody>
        </table>
    </div>`,
        opts: ['母数が異なると件数比較は不正確', '合計人数が同じだと誤認しやすい', '割合を計算すると必ず100%になる', '件数が少ない店は必ず赤字だから'],
        ans: 0, exp: 'A店は購入率40%、B店は70%。来店客数（母数）が違うときは割合（相対度数）で比べるのが鉄則です。',
        elimReasons: {
            '合計人数が同じだと誤認しやすい': '実際は母数が異なっている点が比較の落とし穴です。',
            '割合を計算すると必ず100%になる': '購入率は40%・70%のように異なり必ず100%にはなりません。',
            '件数が少ない店は必ず赤字だから': '購入件数だけから赤字かどうかは断定できません。'
        }
    },
];

let quizData = [], quizAnswers = {};
function prepareQuiz() {
    quizData = quizDataRaw.map(q => {
        const ord = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
        return { ...q, opts: ord.map(i => q.opts[i]), ans: ord.indexOf(q.ans) };
    });
}
function renderQuiz() {
    const wrap = document.getElementById('quiz-list'); if (!wrap) return;
    wrap.innerHTML = quizData.map((q, qi) => `<div class="quiz-card" id="qcard-${qi}">
        <div class="q-head"><span>${q.title}</span><span>未解答</span></div>
        <div class="q-text">${q.text}</div>
        <div class="quiz-visual">${q.svg}</div>
        <button type="button" class="guide-cut-btn" onclick="applyGuideCut(${qi})">💡 絞込ガイド（誤答カット＆理由）</button>
        <div class="guide-cut-box" id="qguide-${qi}"></div>
        <div class="quiz-opts">${q.opts.map((o, oi) => `<div class="quiz-opt-row" id="qrow-${qi}-${oi}">
            <button type="button" class="opt-btn" onclick="answerQuiz(${qi},${oi},this)">${oi + 1}. ${o}</button>
            <button type="button" class="quiz-elim-btn" onclick="toggleElim(${qi},${oi},this)">✂️</button>
        </div>`).join('')}</div>
        <div class="quiz-exp" id="qexp-${qi}"></div></div>`).join('');
}
function applyGuideCut(qi) {
    const q = quizData[qi]; if (!q) return;
    const cuts = [];
    q.opts.forEach((o, oi) => { if (oi !== q.ans && cuts.length < 2) cuts.push({ o, oi }); });
    cuts.forEach(c => document.getElementById(`qrow-${qi}-${c.oi}`)?.classList.add('elim'));
    const box = document.getElementById(`qguide-${qi}`);
    if (box) { box.innerHTML = cuts.map(c => `<div>✂️ 「${c.o}」→ ${(q.elimReasons && q.elimReasons[c.o]) || '条件と不一致のため除外！'}</div>`).join(''); box.classList.add('show'); }
    sound.playClick();
}
function toggleElim(qi, oi, btn) { document.getElementById(`qrow-${qi}-${oi}`)?.classList.toggle('elim'); btn.classList.toggle('active'); sound.playClick(); }
function answerQuiz(qi, oi, btn) {
    const q = quizData[qi], card = document.getElementById(`qcard-${qi}`); if (!card) return;
    quizAnswers[qi] = oi;
    card.querySelectorAll('.opt-btn').forEach(b => b.classList.remove('correct', 'wrong'));
    btn.classList.add(oi === q.ans ? 'correct' : 'wrong');
    if (oi === q.ans) sound.playSuccess(); else sound.playAlert();
    const expEl = document.getElementById(`qexp-${qi}`);
    if (expEl) { expEl.innerHTML = `${oi === q.ans ? '✅ <strong>正解ちく！</strong>' : '❌ <strong>不正解ちく！</strong>'} ${q.exp}`; expEl.classList.add('show'); }
    const answered = Object.keys(quizAnswers).length;
    const correct = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    const b4 = document.getElementById('badge-s4');
    if (b4) { b4.textContent = `${correct} / 6 問`; if (answered === 6) { b4.classList.add('ok'); clearedStages[4] = true; updateHud(); } }
    document.getElementById('clear-quiz') && (document.getElementById('clear-quiz').textContent = `${correct}/6`);
}
function showClear() {
    sound.playFanfare(); showScreen('screen-clear');
    const qCnt = Object.keys(quizAnswers).filter(k => quizAnswers[k] === quizData[k].ans).length;
    document.getElementById('clear-quiz') && (document.getElementById('clear-quiz').textContent = `${qCnt}/6`);
    document.getElementById('clear-money') && (document.getElementById('clear-money').textContent = `${money}億円`);
    document.getElementById('clear-props') && (document.getElementById('clear-props').textContent = `${PROPS.filter(p => p.owned).length}件`);
    LegoUI.mountPasscodeBox('passcode-slot', '試行を重ねると平均は期待値に近づきクロス集計で見抜くちく', sound, {
        badges: qCnt === 6 ? ['★', '👑'] : qCnt >= 4 ? ['★'] : [],
        badgeDefs: [{ icon: '★', label: '共テ演習4問以上', earned: qCnt >= 4 }, { icon: '👑', label: '大決算完全制覇', earned: qCnt === 6 }]
    });
}

drawRail();
renderProps();
renderOutlier();
renderS2Check();
renderS3();
prepareQuiz();
renderQuiz();
updateHud();
