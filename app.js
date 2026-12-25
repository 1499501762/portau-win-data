/* Portau · 必胜数据 —— 牌桌视图 + 抽牌步进 + 花色标记 */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const rankName = r => r === 0 ? '鬼' : (RANKS[r - 1] || String(r));
const DEC = '0123456789ABCD';
const SUITNAMES = [null, '月亮', '花朵', '太阳', '核心'];

let meta = null;
const bucketCache = new Map();
let imgData = null;
const hands = { me: [-1,-1,-1,-1], opp: [-1,-1,-1,-1] };
const suits = { me: [-1,-1,-1,-1], opp: [-1,-1,-1,-1] };
let board = Array(13).fill(0);       // 0 空 / 1 有牌 / 2 鬼
let boardSuit = Array(13).fill(0);
let deck = null;
let recNow = null, keyNow = null, suitSeq = null, demoData = null;
let guideSteps = [], guideIdx = -1;

function fnv(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
function msg(t) { $('queryMsg').textContent = t || ''; }
function shotMsg(t) { $('shotMsg').textContent = t || ''; }
function suitImg(s) {
  const ic = globalThis.portauSuitIcons && portauSuitIcons.icons && portauSuitIcons.icons[s];
  if (!ic) return '';
  return '<img class="suitimg" alt="' + (SUITNAMES[s] || '') + '" title="' + (SUITNAMES[s] || '') + '" src="' + ic + '">';
}

/* ------------- editors ------------- */
function buildEditor() {
  const st = $('starter'); st.innerHTML = '';
  st.appendChild(new Option('—', '-1'));
  for (let r = 1; r <= 13; r++) st.appendChild(new Option(RANKS[r - 1], String(r)));
  for (const seat of ['me', 'opp']) {
    const cont = $(seat === 'me' ? 'myHandView' : 'oppHandView'); cont.innerHTML = '';
    for (let i = 0; i < 4; i++) {
      const wrap = document.createElement('div'); wrap.className = 'cardwrap';
      const sel = document.createElement('select'); sel.className = 'cardsel';
      sel.appendChild(new Option('?', '-1'));
      sel.appendChild(new Option('鬼', '0'));
      for (let r = 1; r <= 13; r++) sel.appendChild(new Option(RANKS[r - 1], String(r)));
      sel.value = String(hands[seat][i]);
      sel.onchange = () => { hands[seat][i] = +sel.value; if (+sel.value === 0) { suits[seat][i] = -1; drawSuit(seat, i); } };
      const sb = document.createElement('button'); sb.type = 'button'; sb.className = 'suitbtn';
      sb.onclick = ev => openSuitPicker(sb, seat, i);
      wrap.appendChild(sel); wrap.appendChild(sb);
      cont.appendChild(wrap);
      drawSuit(seat, i);
    }
  }
  const bv = $('boardView'); bv.innerHTML = '';
  for (let r = 1; r <= 13; r++) {
    const b = document.createElement('button'); b.className = 'slot'; b.type = 'button';
    b.innerHTML = '<span class="rk">' + RANKS[r - 1] + '</span><span class="val"></span>';
    b.onclick = () => { board[r - 1] = (board[r - 1] + 1) % 3; if (!board[r - 1]) boardSuit[r - 1] = 0; renderBoard(); syncStarterFromBoard(); };
    bv.appendChild(b);
  }
  renderBoard();
}
let pickerEl = null, pickerCtx = null;
function initSuitPicker() {
  const p = document.createElement('div'); p.id = 'suitPicker'; p.className = 'suitpicker'; p.hidden = true;
  const mk = (s) => {
    const b = document.createElement('button'); b.type = 'button'; b.dataset.s = String(s);
    b.innerHTML = s < 1 ? '?' : suitImg(s);
    b.title = s < 1 ? '未知' : (SUITNAMES[s] || '');
    b.onclick = ev => {
      ev.stopPropagation();
      if (pickerCtx) {
        if (pickerCtx.kind === 'board') { boardSuit[pickerCtx.i] = s >= 1 ? s : 0; renderBoard(); }
        else { suits[pickerCtx.seat][pickerCtx.i] = s; drawSuit(pickerCtx.seat, pickerCtx.i); }
      }
      p.hidden = true;
    };
    return b;
  };
  p.appendChild(mk(-1));
  for (let s2 = 1; s2 <= 4; s2++) p.appendChild(mk(s2));
  document.body.appendChild(p);
  pickerEl = p;
  document.addEventListener('click', e => {
    if (p.hidden) return;
    if (p.contains(e.target) || (e.target.closest && e.target.closest('.suitbtn'))) return;
    p.hidden = true;
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') p.hidden = true; });
}
function showPickerAt(btn) {
  if (!pickerEl) return;
  const r = btn.getBoundingClientRect();
  const w = pickerEl.offsetWidth || 200;
  let left = r.left + window.scrollX;
  if (left + w > document.documentElement.clientWidth) left = document.documentElement.clientWidth - w - 6;
  pickerEl.style.left = Math.max(4, left) + 'px';
  pickerEl.style.top = (r.bottom + window.scrollY + 4) + 'px';
}
function openBoardSuitPicker(btn, i) {
  if (!pickerEl) return;
  pickerCtx = { kind: 'board', i };
  const cur = boardSuit[i] >= 1 ? boardSuit[i] : -1;
  [...pickerEl.children].forEach(b => b.classList.toggle('sel', +b.dataset.s === cur));
  pickerEl.hidden = false;
  showPickerAt(btn);
}
function openSuitPicker(btn, seat, i) {
  if (!pickerEl) return;
  pickerCtx = { seat, i };
  const cur = suits[seat][i];
  [...pickerEl.children].forEach(b => b.classList.toggle('sel', +b.dataset.s === cur));
  pickerEl.hidden = false;
  showPickerAt(btn);
}
function drawSuit(seat, i) {
  const cont = $(seat === 'me' ? 'myHandView' : 'oppHandView');
  const wrap = cont.children[i]; if (!wrap) return;
  const s = suits[seat][i];
  wrap.querySelector('.suitbtn').innerHTML = s >= 1 ? suitImg(s) : '✦';
  wrap.classList.toggle('hasSuit', s >= 1);
}
function renderBoard() {
  [...$('boardView').children].forEach((b, i) => {
    const v = board[i];
    b.className = 'slot' + (v === 1 ? ' on' : v === 2 ? ' joker' : '');
    const el = b.querySelector('.val');
    el.innerHTML = '';
    if (v === 1) {
      const sp = document.createElement('span');
      sp.className = 'slotSuit' + (boardSuit[i] >= 1 ? '' : ' empty');
      sp.title = '点击选择花色';
      sp.innerHTML = boardSuit[i] >= 1 ? suitImg(boardSuit[i]) : '✦';
      sp.onclick = ev => { ev.stopPropagation(); openBoardSuitPicker(sp, i); };
      el.appendChild(sp);
    } else if (v === 2) el.textContent = '鬼';
  });
}
function syncStarterFromBoard() {
  const filled = board.map((v, i) => v ? i + 1 : 0).filter(Boolean);
  if (filled.length === 1 && board[filled[0] - 1] === 1) $('starter').value = String(filled[0]);
}
function setHand(seat, arr, suitArr) {
  hands[seat] = arr.map(v => (Number.isInteger(v) && v >= 0 && v <= 13) ? v : -1);
  if (suitArr) suits[seat] = suitArr.map(v => (Number.isInteger(v) && v >= 1 && v <= 4) ? v : -1);
  const cont = $(seat === 'me' ? 'myHandView' : 'oppHandView');
  [...cont.querySelectorAll('select.cardsel')].forEach((sel, i) => { sel.value = String(hands[seat][i]); });
  for (let i = 0; i < 4; i++) drawSuit(seat, i);
}

/* ------------- screenshot ------------- */
function toImageData(img) {
  const c = document.getElementById('shotCanvas') || (() => { const x = document.createElement('canvas'); x.id = 'shotCanvas'; x.hidden = true; document.body.appendChild(x); return x; })();
  const scale = Math.min(1, 1280 / img.naturalWidth);
  c.width = Math.round(img.naturalWidth * scale); c.height = Math.round(img.naturalHeight * scale);
  const ctx = c.getContext('2d'); ctx.drawImage(img, 0, 0, c.width, c.height);
  return ctx.getImageData(0, 0, c.width, c.height);
}
function loadShot(file) {
  const url = URL.createObjectURL(file);
  const im = new Image();
  im.onload = () => { imgData = toImageData(im); shotMsg('图片已载入，识别中…'); setTimeout(recognizeShot, 60); }; // autoRecognize
  im.onerror = () => shotMsg('图片读取失败');
  im.src = url;
}
function recognizeShot() {
  if (!imgData) { shotMsg('先选择或粘贴一张截图'); return; }
  if (typeof scanPortau !== 'function') { shotMsg('识别模块未加载'); return; }
  try {
    const x = scanPortau(imgData, []);
    board = (x.board || []).map(b => b && b.taken ? (b.joker ? 2 : 1) : 0);
    boardSuit = (x.board || []).map(b => b && b.taken && b.suit && b.suit.suit >= 1 && b.suit.suit <= 4 ? b.suit.suit : 0);
    renderBoard();
    const grab = arr => (arr || []).slice(0, 4).map(c => {
      if (!c) return -1;
      if (Number.isInteger(c.rank)) return c.rank;
      if (Number.isInteger(c.rawRank)) return c.rawRank;
      return c.joker ? 0 : -1;
    });
    const grabSuit = arr => (arr || []).slice(0, 4).map(c => c && c.suit && c.suit.suit >= 1 && c.suit.suit <= 4 ? c.suit.suit : -1);
    setHand('me', grab(x.me), grabSuit(x.me));
    setHand('opp', grab(x.opp), grabSuit(x.opp));
    if (x.actor === 'me' || x.actor === 'opp') $('actor').value = x.actor;
    try {
      const sc = readPortauScores(imgData);
      if (sc && Number.isFinite(sc.me)) $('scoreMe').value = sc.me;
      if (sc && Number.isFinite(sc.opp)) $('scoreOpp').value = sc.opp;
    } catch (e) {}
    const filled = board.map((v, i) => v ? i + 1 : 0).filter(Boolean);
    if (filled.length === 1 && board[filled[0] - 1] === 1) {
      $('starter').value = String(filled[0]);
      shotMsg('已识别开局（桌面 1 张起始牌）');
      if (!hands.me.some(v => v < 0) && !hands.opp.some(v => v < 0)) doQuery();
    } else {
      $('starter').value = '-1';
      shotMsg('提示：桌面有 ' + filled.length + ' 张牌，不是开局画面——手牌/桌面已填入，可手改；起始牌请手选');
    }
  } catch (e) { shotMsg('识别失败：' + (e && e.message || e)); }
}

/* ------------- lookup + views ------------- */
async function loadMeta() { if (!meta) meta = await (await fetch('data/meta.json')).json(); return meta; }
async function lookupClass(key) {
  await loadMeta();
  const bi = fnv(key) % meta.buckets;
  if (!bucketCache.has(bi)) {
    const r = await fetch('data/idx/b' + String(bi).padStart(2, '0') + '.json');
    if (!r.ok) throw new Error('数据分块加载失败 ' + r.status);
    bucketCache.set(bi, await r.json());
  }
  return bucketCache.get(bi)[key] || null;
}
function statusText(c, pv) {
  const pct = (pv != null) ? ' <small>' + Math.round(pv * 100) + '%</small>' : '';
  if (c === 'W') return '<span class="st w">必胜</span>' + pct;
  if (c === 'U') return '<span class="st u">未定</span>';
  if (c === 'L') return '<span class="st l">无必胜</span>' + pct;
  return '<span class="st na">—</span>';
}
function obsPattern() {
  const starter = +$('starter').value;
  const sSuit = (starter >= 1 && board[starter - 1] === 1 && boardSuit[starter - 1] >= 1) ? boardSuit[starter - 1] : 0;
  if (hands.me.some(v => v < 0) || hands.opp.some(v => v < 0)) return null;
  const mk = (r, su) => { const arr = r.map((v, i) => ({ r: v, s: su[i] })); arr.sort((p, q) => (p.r - q.r) || (p.s - q.s)); return arr; };
  const meArr = mk(hands.me, suits.me), oppArr = mk(hands.opp, suits.opp);
  if (meArr.concat(oppArr).some(x => x.s < 1)) return null;
  const meStr = hands.me.slice().sort((x, y) => x - y).join(',');
  const oppStr = hands.opp.slice().sort((x, y) => x - y).join(',');
  const first = meStr <= oppStr ? meArr : oppArr, second = meStr <= oppStr ? oppArr : meArr;
  return String(sSuit) + first.map(x => x.s).join('') + second.map(x => x.s).join('');
}
function matchSuitSeq(rec) {
  const sp = rec && rec.sp ? rec.sp : [];
  if (!sp.length) return null;
  const pat = obsPattern();
  if (!pat) return null;
  if (pat[0] !== '0') {
    const hit = sp.find(x => x.p === pat);
    if (hit) return hit.s;
  }
  // starter suit unknown (or full pattern missed): match the 8 hand suits only
  const suffix = pat.slice(1);
  if (suffix.indexOf('0') < 0) {
    const cands = sp.filter(x => x.p.slice(1) === suffix);
    if (cands.length === 1) return cands[0].s;
  }
  return null;
}
async function loadDemo() {
  if (demoData) return demoData;
  try { const r = await fetch('data/demo.json'); if (r.ok) demoData = await r.json(); } catch (e) {}
  return demoData;
}
function actionText(a) {
  if (!a) return '?';
  switch (a.kind) {
    case 'play': return '出 ' + rankName(a.rank) + ' → ' + a.slot + ' 位';
    case 'wild': return '出 鬼 → ' + a.slot + ' 位';
    case 'steal': return '抢鬼（' + rankName(a.rank) + '）';
    case 'trade': return '弃一张、换一张（换牌）';
    case 'end': return '过（结束回合）';
    case 'redraw': return '整手重抽';
    default: return a.kind || '?';
  }
}
function decodeAct(tok) {
  if (!tok) return '';
  tok = tok.toLowerCase();
  const k = tok[0], n = parseInt(tok.slice(1), 10);
  if (k === 'p') return '出 ' + rankName(n) + ' → ' + n + ' 位';
  if (k === 'w') return '出 鬼 → ' + n + ' 位';
  if (k === 's') return '抢鬼（' + rankName(n) + '）';
  if (k === 't') return '弃一张、换一张（换牌）';
  if (k === 'e') return '过（结束回合）';
  if (k === 'r') return '整手重抽';
  return tok;
}
function parseGuideString(str) {
  const parts = str.split('|');
  const mainPart = parts[0] || '', altPart = parts[1] || '';
  const steps = mainPart.split(',').filter(Boolean).map(tok => ({ side: /^[A-Z]/.test(tok) ? 0 : 1, act: tok.toLowerCase() }));
  const alts = {};
  if (altPart) for (const a of altPart.split(';')) {
    const m = a.match(/^(\d+)~(\d+):([^>]*)>(.*)$/);
    if (!m) continue;
    (alts[+m[1]] = alts[+m[1]] || []).push({ prob: +m[2] / 100, act: m[3], cont: (m[4] ? m[4].split(',') : []).filter(Boolean).map(t => ({ side: /^[A-Z]/.test(t) ? 0 : 1, act: t.toLowerCase() })) });
  }
  return { steps: steps, alts: alts, idx: 0 };
}
function hlActions(acts) {
  document.querySelectorAll('.slot.hl,.cardsel.hl').forEach(e => e.classList.remove('hl'));
  for (const a of acts) {
    if (!a) continue;
    const k = a[0].toLowerCase(), n = parseInt(a.slice(1), 10);
    if (k === 'p' || k === 'w' || k === 's') {
      const slot = document.querySelector('#boardView .slot:nth-child(' + n + ')');
      if (slot) slot.classList.add('hl');
    }
    if (k === 'p' || k === 's' || k === 't') {
      document.querySelectorAll('#myHandView .cardsel').forEach(sel => { if (+sel.value === n) sel.classList.add('hl'); });
    }
  }
}
let walk = null;
function guideSnap() { return { me: hands.me.slice(), opp: hands.opp.slice(), board: board.slice(), consumed: +$('consumed').value || 0, scoreMe: $('scoreMe').value, scoreOpp: $('scoreOpp').value }; }
function guideRestore(s) { hands.me = s.me.slice(); hands.opp = s.opp.slice(); board = s.board.slice(); $('consumed').value = String(s.consumed); if (s.scoreMe !== undefined) $('scoreMe').value = s.scoreMe; if (s.scoreOpp !== undefined) $('scoreOpp').value = s.scoreOpp; setHand('me', hands.me); setHand('opp', hands.opp); renderBoard(); renderDeck(); }
function removeOne(arr, v) { const i = arr.indexOf(v); if (i >= 0) arr.splice(i, 1); }
function guidePoints(mask, r) {
  let l = r - 1; while (l > 0 && !(mask & (1 << (l - 1)))) l--;
  let h = r + 1; while (h < 14 && !(mask & (1 << (h - 1)))) h++;
  if (l === 0 || h === 14) return 2;
  return (r - l === h - r) ? 7 : 4;
}
function applyGuideAction(tok, side) {
  const code = tok.toLowerCase(); const k = code[0], n = parseInt(code.slice(1), 10) || 0;
  const hand = side === 0 ? hands.me : hands.opp;
  const d = deck || []; let cons = +$('consumed').value || 0;
  let mask = 0; for (let i = 0; i < 13; i++) if (board[i]) mask |= (1 << i);
  let delta = 0;
  if (k === 'p' || k === 'w') delta = guidePoints(mask, n);
  else if (k === 't') delta = -1;
  const draw = () => { if (cons < d.length) { hand.push(d[cons]); cons++; } };
  if (k === 'p') { removeOne(hand, n); board[n - 1] = 1; draw(); }
  else if (k === 'w') { removeOne(hand, 0); board[n - 1] = 2; draw(); }
  else if (k === 's') { removeOne(hand, n); hand.push(0); board[n - 1] = 1; }
  else if (k === 't') { removeOne(hand, n); draw(); }
  else if (k === 'r') { hand.length = 0; for (let i = 0; i < 4; i++) draw(); }
  while (hand.length < 4) hand.push(-1);
  while (hand.length > 4) hand.pop();
  $('consumed').value = String(cons);
  const inp = side === 0 ? $('scoreMe') : $('scoreOpp');
  inp.value = String((parseInt(inp.value, 10) || 0) + delta);
  setHand('me', hands.me); setHand('opp', hands.opp); renderBoard(); renderDeck();
  return delta;
}
function hideWalkNav() {
  const nav = $('tableNav'), bp = $('branchPanel');
  if (nav) nav.hidden = true;
  if (bp) bp.hidden = true;
}
function walkNext() {
  if (!walk || walk.finished) return;
  const st = walk.steps[walk.idx];
  walk.note = applyGuideAction(st.act, st.side);
  if (walk.idx < walk.steps.length - 1) { walk.idx++; walk.snaps = walk.snaps || []; walk.snaps[walk.idx] = guideSnap(); }
  else { walk.finished = true; }
  renderWalk();
}
function walkPrev() {
  if (!walk || walk.idx <= 0) return;
  walk.idx--; walk.finished = false;
  if (walk.snaps && walk.snaps[walk.idx]) guideRestore(walk.snaps[walk.idx]);
  renderWalk();
}
function walkReset() {
  if (!walk) return;
  if (walk.snaps && walk.snaps[0]) guideRestore(walk.snaps[0]);
  walk.idx = 0; walk.finished = false;
  renderWalk();
}
function chooseAlt(i, b) {
  const w = walk; if (!w || i !== w.idx) return;
  if (b < 0) { walkNext(); return; }
  const alt = w.alts[i] && w.alts[i][b]; if (!alt) return;
  w.note = applyGuideAction(alt.act, 1);
  const cont = (alt.cont || []).map(t => ({ side: t.side, act: t.act }));
  w.steps = w.steps.slice(0, w.idx).concat([{ side: 1, act: alt.act.toLowerCase() }], cont);
  for (const k of Object.keys(w.alts)) if (+k > w.idx) delete w.alts[k];
  w.snaps = (w.snaps || []).slice(0, w.idx + 1);
  w.idx = w.idx + 1;
  if (w.idx >= w.steps.length) { w.idx = w.steps.length - 1; w.finished = !cont.length; } else w.finished = false;
  w.snaps[w.idx] = guideSnap();
  renderWalk();
}
function renderWalk() {
  const el = $('guide'); if (!el) return;
  const w = walk;
  if (!w) { el.innerHTML = ''; hideWalkNav(); return; }
  let h = '<h3>必胜指导（完整线路）</h3>';
  h += '<div class="hint">牌桌下方有「下一步 / 上一步 / 重置」；遇到随机分支会在牌桌下方单独出现选择块。</div><ol class="wlist">';
  w.steps.forEach((st, i) => {
    const who = st.side === 0 ? '我方' : '对手';
    h += '<li class="wstep' + (i === w.idx ? ' active' : '') + (st.side === 0 ? ' me' : '') + '">' + who + '：' + decodeAct(st.act);
    const al = w.alts[i];
    if (al && al.length) {
      const sum = al.reduce((a, b) => a + b.prob, 0);
      h += '<span class="altnote">随机点（另有 ' + Math.round(sum * 100) + '% 分支）</span>';
    }
    h += '</li>';
  });
  h += '</ol>';
  el.innerHTML = h;
  const cur = w.steps[w.idx];
  const b = $('guideBanner');
  if (b && cur) { b.hidden = false; b.innerHTML = '<b>' + (cur.side === 0 ? '我方' : '对手') + '：' + decodeAct(cur.act) + '</b><span class="gcount">' + (w.idx + 1) + '/' + w.steps.length + '</span>'; }
  if (cur) hlActions([cur.act]);
  const nav = $('tableNav'); if (nav) nav.hidden = false;
  const pv = $('btnPrev'); if (pv) pv.disabled = w.idx <= 0;
  const ap = $('btnApply'); if (ap) ap.disabled = !!w.finished;
  const inf = $('walkInfo'); if (inf) inf.textContent = '第 ' + (w.idx + 1) + ' / ' + w.steps.length + ' 步' + (typeof w.note === 'number' && w.note ? '（' + (w.note > 0 ? '+' : '') + w.note + ' 分）' : '') + (w.finished ? '（终局）' : '');
  const bp = $('branchPanel'), bv = $('branchView');
  const al = w.alts[w.idx];
  if (bp && bv) {
    if (al && al.length && cur && cur.side === 1) {
      bp.hidden = false;
      const sum = al.reduce((a, b) => a + b.prob, 0);
      const mainP = Math.max(0, 1 - sum);
      let bh = '<div class="hint">对手这一步有随机性，请点选实际发生的那一支（会按该分支继续）：</div><div class="row">';
      bh += '<button class="altbtn" data-b="-1">' + decodeAct(cur.act) + '（' + Math.round(mainP * 100) + '%）</button>';
      al.forEach((a, bi) => {
        const contTxt = (a.cont || []).length ? ' → 接着 ' + a.cont.slice(0, 3).map(x => (x.side === 0 ? '我方 ' : '对手 ') + decodeAct(x.act)).join(' → ') : '（到终局）';
        bh += '<button class="altbtn" data-b="' + bi + '">' + decodeAct(a.act) + '（' + Math.round(a.prob * 100) + '%）' + contTxt + '</button>';
      });
      bh += '</div>';
      bv.innerHTML = bh;
      bv.querySelectorAll('.altbtn').forEach(bt => { bt.onclick = () => chooseAlt(w.idx, +bt.dataset.b); });
    } else { bp.hidden = true; bv.innerHTML = ''; }
  }
}
function showGuidance(rec, oi, turn) {
  walk = null;
  const el = $('guide'); if (!el) return;
  const gb = $('guideBanner'); if (gb) { gb.hidden = true; gb.innerHTML = ''; }
  hideWalkNav();
  const st = (rec.s || '----')[oi * 2 + turn];
  const g = (rec.g && rec.g[oi * 2 + turn]) || '';
  const str = (rec.t && rec.t[oi * 2 + turn]) || '';
  const pv = (rec.p && rec.p[oi * 2 + turn] != null) ? rec.p[oi * 2 + turn] : null;
  let h = '<h3>' + (st === 'W' ? '必胜指导' : (st === 'L' ? '最优指导（无必胜）' : '指导')) + '</h3>' + (pv != null ? '<div class="hint">胜率（估计）：约 <b>' + Math.round(pv * 100) + '%</b></div>' : '');
  if (st !== 'W' && !(st === 'L' && str)) {
    h += '<div class="hint">该局面：' + (st === 'U' ? '未定（预算内未判定）' : st === 'L' ? '无必胜' : '—') + '，没有指导。</div>';
    el.innerHTML = h; hlActions([]); return;
  }
  if (!str) {
    h += '<div class="hint">该局面判定为必胜，但指导尚未计算' + (g ? '（仅有首手：' + decodeAct(g.split(';')[0].split(':').pop()) + '）' : '') + '。</div>';
    el.innerHTML = h; hlActions([]); return;
  }
  const parsed = parseGuideString(str);
  parsed.snaps = [guideSnap()];
  walk = parsed;
  renderWalk();
}
function renderGuide(entry) {
  const el = $('guide'); if (!el) return;
  if (!entry) { el.innerHTML = ''; return; }
  let h = '<h3>必胜指导（演示）</h3><div class="hint">' + (entry.win ? '示例开局的一条必胜线路（我方按它走，对手按 AI 策略）· 数据版不含求解器，仅演示' : '该开局未证明必胜（' + (entry.unknown ? '未定' : '无必胜') + '）') + '</div>';
  if (entry.win && entry.line) {
    h += '<ol class="line">';
    for (const it of entry.line) {
      if (it.chance) h += '<li class="chance">对手随机：约 ' + Math.round((it.prob || 0) * 100) + '% 会 ' + actionText(it.action) + '</li>';
      else h += '<li' + (it.side === 0 ? ' class="me"' : '') + '>' + (it.side === 0 ? '我方' : '对手') + '：' + actionText(it.action) + '</li>';
    }
    h += '</ol>';
  }
  el.innerHTML = h;
}
function renderResult() {
  if (!recNow) { $('result').innerHTML = ''; return; }
  const s = recNow.s || '----';
  const a = hands.me.join(',');
  const b = hands.opp.join(',');
  const oi = a <= b ? 0 : 1;
  const mine = oi === 0 ? a : b, other = oi === 0 ? b : a;
  const lbl = str => str.split(',').map(x => rankName(+x)).join(' ');
  let h = '<div class="kv"><span>开局键</span><code>' + keyNow + '</code><span>种子数</span><code>' + (recNow.c || '?') + '</code></div>';
  h += '<table class="stt"><tr><th>我方手牌</th><th>谁先手</th><th>判定</th></tr>';
  h += '<tr class="cur"><td>' + lbl(mine) + '</td><td>我方</td><td>' + statusText(s[oi * 2], recNow.p ? recNow.p[oi * 2] : null) + '</td></tr>';
  h += '<tr class="cur"><td>' + lbl(mine) + '</td><td>对方</td><td>' + statusText(s[oi * 2 + 1], recNow.p ? recNow.p[oi * 2 + 1] : null) + '</td></tr>';
  h += '<tr><td>' + lbl(other) + '</td><td>我方</td><td>' + statusText(s[(1 - oi) * 2], recNow.p ? recNow.p[(1 - oi) * 2] : null) + '</td></tr>';
  h += '<tr><td>' + lbl(other) + '</td><td>对方</td><td>' + statusText(s[(1 - oi) * 2 + 1], recNow.p ? recNow.p[(1 - oi) * 2 + 1] : null) + '</td></tr>';
  h += '</table>';
  $('result').innerHTML = h;
}
function renderDeck() {
  const el = $('deckView');
  const cons = Math.max(0, Math.min(47, +$('consumed').value || 0));
  if (!deck) { el.innerHTML = ''; $('deckInfo').textContent = ''; $('nextHint').textContent = ''; return; }
  $('deckInfo').textContent = '共 47 张 · 已抽 ' + cons + (suitSeq ? ' · 含花色（按识别到的花色匹配）' : ' · 仅点数（花色未匹配）');
  let h = '';
  deck.forEach((r, i) => {
    let inner = rankName(r);
    if (suitSeq) { const su = +suitSeq[i]; if (su >= 1) inner += suitImg(su); }
    h += '<span class="chip' + (i < cons ? ' used' : '') + (i === cons ? ' next' : '') + '">' + inner + '</span>';
  });
  el.innerHTML = h;
  const nxt = deck.slice(cons, cons + 5).map(rankName);
  $('nextHint').textContent = nxt.length ? ('接下来: ' + nxt.join(' ')) : '（牌序已用尽）';
}

async function doQuery() {
  const starter = +$('starter').value;
  if (!(starter >= 1)) { msg('请先选择起始牌（或点识别开局截图）'); return; }
  if (!board.some(v => v)) { board[starter - 1] = 1; renderBoard(); }
  if (hands.me.some(v => v < 0) || hands.opp.some(v => v < 0)) { msg('请先把 8 张手牌填全（可截图识别后手改）'); return; }
  if (hands.me.some((r, i) => r > 0 && suits.me[i] < 1) || hands.opp.some((r, i) => r > 0 && suits.opp[i] < 1)) { msg('请把 8 张手牌的花色填全（点卡片右下角圆钮选择）'); return; }
  const stSuit = boardSuit[starter - 1] || 0;
  if (!stSuit) { msg('请给起始牌选花色（点牌位上的 ✦ 选择花色）'); return; }
  const meStr = hands.me.join(','), oppStr = hands.opp.join(',');
  const sw = meStr <= oppStr;
  const A = sw ? hands.me : hands.opp, B = sw ? hands.opp : hands.me;
  const SA = sw ? suits.me : suits.opp, SB = sw ? suits.opp : suits.me;
  const suitDigits = (hand, su) => hand.map((r, i) => r === 0 ? '0' : String(su[i])).join('');
  const key = starter + '|' + A.join(',') + '|' + B.join(',') + '|' + stSuit + '|' + suitDigits(A, SA) + '|' + suitDigits(B, SB);
  msg('查询中…');
  try {
    const rec = await lookupClass(key);
    if (!rec) { msg('没有找到这个开局：手牌点数可能识别错了，请更正后再查'); recNow = null; deck = null; guideSteps = []; guideIdx = -1; const gbx = $('guideBanner'); if (gbx) { gbx.hidden = true; gbx.innerHTML = ''; } const gg = $('guide'); if (gg) gg.innerHTML = ''; hlActions([]); renderResult(); renderDeck(); return; }
    recNow = rec; keyNow = key;
    deck = rec.d.split('').map(ch => DEC.indexOf(ch));
    suitSeq = null;
    renderResult(); renderDeck();
    const oi = sw ? 0 : 1, turn = +$('turn').value | 0;
    showGuidance(rec, oi, turn);
    msg('查询完成');
  } catch (e) { msg('查询失败：' + (e && e.message || e) + '（若是 file:// 打开，请用静态服务器访问）'); }
}

function fmtBudget(b) {
  if (b >= 1e9) return (b / 1e9).toFixed(b % 1e9 ? 1 : 0) + 'B';
  if (b >= 1e6) return (b / 1e6).toFixed(b % 1e6 ? 1 : 0) + 'M';
  if (b >= 1e3) return (b / 1e3).toFixed(0) + 'k';
  return String(b);
}
function renderProgress(p) {
  const el = $('progressView'); if (!el) return;
  if (!p) { el.textContent = '进度数据不可用'; return; }
  const st = p.status || {};
  const n = p.total || 1;
  const bar = (v, max) => '<div class="bar"><i style="width:' + Math.max(0, Math.min(100, 100 * v / (max || 1))).toFixed(1) + '%"></i></div>';
  let h = '';
  h += '<div class="pgline">判定：<b class="st w">必胜 ' + (st.W || 0).toLocaleString() + '</b> (' + (100 * (st.W || 0) / n).toFixed(1) + '%)　·　未定 ' + (st.U || 0).toLocaleString() + '　·　无必胜 ' + (st.L || 0).toLocaleString() + '</div>';
  h += bar(st.W || 0, n);
  const gd = p.guidance || {};
  h += '<div class="pgline">必胜指导覆盖率：<b>' + (gd.covered || 0).toLocaleString() + ' / ' + n.toLocaleString() + ' = ' + (gd.coveragePct || 0) + '%</b>（占必胜局面 ' + (gd.coverageOfWinPct || 0) + '%）</div>';
  h += bar(gd.covered || 0, n);
  for (const t of (p.tiers || [])) {
    const wPct = (100 * (t.w || 0) / n).toFixed(1);
    h += '<div class="pgline">' + fmtBudget(t.budget) + ' 档：已解出 <b>' + (t.w || 0).toLocaleString() + ' / ' + n.toLocaleString() + ' = ' + wPct + '%</b>（本档处理 ' + (t.n || 0).toLocaleString() + ' / ' + (t.expected || 0).toLocaleString() + '，U ' + (t.u || 0).toLocaleString() + '）' + (t.running ? '　⏳ 进行中' : '　✅ 完成') + '</div>';
    h += bar(t.w || 0, n);
  }
  h += '<div class="hint">更新于 ' + (p.updatedAt || '') + '</div>';
  el.innerHTML = h;
}
async function loadProgress() {
  try { const r = await fetch('data/progress.json', { cache: 'no-store' }); if (r.ok) renderProgress(await r.json()); } catch (e) {}
}
function scheduleQuery() {
  clearTimeout(window.__qTimer);
  window.__qTimer = setTimeout(() => {
    const starter = +$('starter').value;
    if (starter >= 1 && !hands.me.some(v => v < 0) && !hands.opp.some(v => v < 0)) doQuery();
  }, 300);
}
document.addEventListener('change', e => {
  const t = e.target;
  if (!t || t.tagName !== 'SELECT') return;
  if (t.id === 'starter' || t.id === 'turn' || t.classList.contains('cardsel')) scheduleQuery();
});
/* ------------- events ------------- */
buildEditor();
initSuitPicker();
$('btnApply').onclick = walkNext;
$('btnPrev').onclick = walkPrev;
$('btnReset').onclick = walkReset;
loadProgress();
setInterval(loadProgress, 30000);
$('shotFile').onchange = e => { const f = e.target.files && e.target.files[0]; if (f) loadShot(f); };
$('btnRecognize').onclick = recognizeShot;
$('btnQuery').onclick = doQuery;
$('btnExample').onclick = () => {
  const st=7;
  $('starter').value = String(st);
  board = Array(13).fill(0); boardSuit = Array(13).fill(0);
  board[st - 1] = 1; boardSuit[st - 1] = 3; renderBoard();
  setHand('me', [0,6,13,7], [-1,2,1,1]);
  setHand('opp', [11,9,13,8], [4,3,2,2]);
  $('turn').value = '0';
  $('consumed').value = '0';
  doQuery();
};
$('btnNext').onclick = () => { $('consumed').value = Math.min(47, (+$('consumed').value || 0) + 1); renderDeck(); };
$('btnBack').onclick = () => { $('consumed').value = Math.max(0, (+$('consumed').value || 0) - 1); renderDeck(); };
$('consumed').oninput = renderDeck;
window.addEventListener('paste', e => {
  const items = e.clipboardData && e.clipboardData.items;
  if (!items) return;
  for (const it of items) if (it.type && it.type.startsWith('image/')) { const f = it.getAsFile(); if (f) { loadShot(f); e.preventDefault(); } }
});
})();
