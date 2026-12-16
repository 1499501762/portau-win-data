/* Portau · 必胜数据（只读数据版）
 * 输入开局（起始牌 + 双方 4 张手牌）→ 查 47 张抽牌顺序 + W/U/L 判定。
 * 数据：data/meta.json + data/idx/bNN.json（64 个桶，FNV-1a 分桶）
 */
(() => {
'use strict';
const $ = id => document.getElementById(id);
const RANKS = ['A','2','3','4','5','6','7','8','9','10','J','Q','K'];
const rankName = r => r === 0 ? '鬼' : (RANKS[r - 1] || String(r));

let meta = null;
const bucketCache = new Map();
let imgData = null;
const hands = { me: [-1,-1,-1,-1], opp: [-1,-1,-1,-1] };

function fnv(s) { let h = 2166136261 >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h >>> 0; }
function msg(t) { $('queryMsg').textContent = t || ''; }
function shotMsg(t) { $('shotMsg').textContent = t || ''; }

/* ---------- editors ---------- */
function setupSelects() {
  const st = $('starter'); st.innerHTML = '';
  st.appendChild(new Option('—', '-1'));
  for (let r = 1; r <= 13; r++) st.appendChild(new Option(RANKS[r - 1], String(r)));
  for (const seat of ['me', 'opp']) {
    const cont = $(seat === 'me' ? 'myHand' : 'oppHand'); cont.innerHTML = '';
    for (let i = 0; i < 4; i++) {
      const sel = document.createElement('select'); sel.className = 'cardsel';
      sel.appendChild(new Option('?', '-1'));
      sel.appendChild(new Option('鬼', '0'));
      for (let r = 1; r <= 13; r++) sel.appendChild(new Option(RANKS[r - 1], String(r)));
      sel.value = String(hands[seat][i]);
      sel.onchange = () => { hands[seat][i] = +sel.value; };
      cont.appendChild(sel);
    }
  }
}
function setHand(seat, arr) {
  hands[seat] = arr.map(v => (Number.isInteger(v) && v >= 0 && v <= 13) ? v : -1);
  const cont = $(seat === 'me' ? 'myHand' : 'oppHand');
  [...cont.querySelectorAll('select')].forEach((sel, i) => { sel.value = String(hands[seat][i]); });
}

/* ---------- screenshot ---------- */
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
  im.onload = () => { $('shotPreview').src = url; imgData = toImageData(im); shotMsg('图片已载入，点「识别」'); };
  im.onerror = () => shotMsg('图片读取失败');
  im.src = url;
}
function recognizeShot() {
  if (!imgData) { shotMsg('先选择或粘贴一张截图'); return; }
  if (typeof scanPortau !== 'function') { shotMsg('识别模块未加载'); return; }
  try {
    const x = scanPortau(imgData, []);
    const taken = (x.board || []).filter(b => b && b.taken);
    if (taken.length === 1 && !taken[0].joker) {
      $('starter').value = String(taken[0].rank);
      shotMsg('已识别为开局画面（桌面 1 张起始牌）');
    } else {
      $('starter').value = '-1';
      shotMsg('提示：桌面有 ' + taken.length + ' 张牌，可能不是开局画面；起始牌请手动选择，手牌先填上可手改');
    }
    const grab = arr => (arr || []).slice(0, 4).map(c => {
      if (!c) return -1;
      if (Number.isInteger(c.rank)) return c.rank;
      if (Number.isInteger(c.rawRank)) return c.rawRank;
      return -1;
    });
    setHand('me', grab(x.me)); setHand('opp', grab(x.opp));
    if (x.actor === 'me' || x.actor === 'opp') $('turn').value = x.actor === 'me' ? '0' : '1';
    const unsure = [...(x.me || []), ...(x.opp || [])].filter(c => c && c.unsure).length + (x.board || []).filter(b => b && b.unsure).length;
    if (unsure) shotMsg(shotMsg_() + '；有 ' + unsure + ' 处不确定，请核对后手改');
  } catch (e) { shotMsg('识别失败：' + (e && e.message || e)); }
  function shotMsg_() { return $('shotMsg').textContent; }
}

/* ---------- lookup ---------- */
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

function chipRow(chars, consumed, mark) {
  let out = '<div class="order">';
  chars.forEach((ch, i) => {
    const r = parseInt(ch, 16);
    out += '<span class="chip' + (i < consumed ? ' used' : '') + '">' + rankName(r) + '</span>';
  });
  out += '</div>';
  return out;
}
function statusText(c) {
  if (c === 'W') return '<span class="st w">必胜</span>';
  if (c === 'U') return '<span class="st u">未定</span>';
  if (c === 'L') return '<span class="st l">无必胜</span>';
  return '<span class="st na">—</span>';
}
function renderResult(key, oi, a, b, rec) {
  const consumed = Math.max(0, Math.min(47, +$('consumed').value || 0));
  const s = rec.s || '----';
  const other = 1 - oi;
  const otherHand = oi === 0 ? b : a;
  const meHand = oi === 0 ? a : b;
  let html = '';
  html += '<div class="kv"><span>开局键</span><code>' + key + '</code></div>';
  html += '<div class="kv"><span>我方手牌</span><code>' + meHand.split(',').map(x => rankName(+x)).join(' ') + '</code>　（归属 ' + oi + '）</div>';
  html += '<div class="kv"><span>种子数</span><code>' + (rec.c || '?') + '</code></div>';
  html += '<table class="stt"><tr><th>我方手牌</th><th>谁先手</th><th>判定</th></tr>';
  html += '<tr class="cur"><td>' + meHand.split(',').map(x => rankName(+x)).join(' ') + '</td><td>我方</td><td>' + statusText(s[oi * 2 + 0]) + '</td></tr>';
  html += '<tr class="cur"><td>' + meHand.split(',').map(x => rankName(+x)).join(' ') + '</td><td>对方</td><td>' + statusText(s[oi * 2 + 1]) + '</td></tr>';
  html += '<tr><td>' + otherHand.split(',').map(x => rankName(+x)).join(' ') + '</td><td>我方</td><td>' + statusText(s[other * 2 + 0]) + '</td></tr>';
  html += '<tr><td>' + otherHand.split(',').map(x => rankName(+x)).join(' ') + '</td><td>对方</td><td>' + statusText(s[other * 2 + 1]) + '</td></tr>';
  html += '</table>';
  html += '<div class="kv"><span>抽牌顺序（已抽走 ' + consumed + ' 张，灰色为已抽）</span></div>';
  html += chipRow(rec.d.split(''), consumed);
  const rest = rec.d.slice(consumed).split('').map(ch => rankName(parseInt(ch, 16)));
  html += '<div class="kv"><span>接下来的牌</span><code>' + rest.slice(0, 12).join(' ') + (rest.length > 12 ? ' …' : '') + '</code></div>';
  $('result').innerHTML = html;
}

async function doQuery() {
  const starter = +$('starter').value;
  if (!(starter >= 1)) { msg('请先选择起始牌'); return; }
  if (hands.me.some(v => v < 0) || hands.opp.some(v => v < 0)) { msg('请先把 8 张手牌填全（可截图识别后手改）'); return; }
  const a = hands.me.slice().sort((x, y) => x - y).join(',');
  const b = hands.opp.slice().sort((x, y) => x - y).join(',');
  const pair = [a, b].sort();
  const oi = (a === pair[0]) ? 0 : 1;
  const key = starter + '|' + pair[0] + '|' + pair[1];
  msg('查询中…');
  try {
    const rec = await lookupClass(key);
    if (!rec) { msg('没有找到这个开局：手牌点数可能识别错了，请更正后再查'); $('result').innerHTML = ''; return; }
    renderResult(key, oi, a, b, rec);
    msg('查询完成');
  } catch (e) { msg('查询失败：' + (e && e.message || e) + '（若用 file:// 直接打开，请改用本地静态服务器访问）'); }
}

/* ---------- events ---------- */
setupSelects();
$('shotFile').onchange = e => { const f = e.target.files && e.target.files[0]; if (f) loadShot(f); };
$('btnRecognize').onclick = recognizeShot;
$('btnQuery').onclick = doQuery;
$('btnExample').onclick = () => {
  $('starter').value = '1';
  setHand('me', [2,3,6,12]); setHand('opp', [1,4,5,11]);
  $('turn').value = '1'; $('consumed').value = '0';
  doQuery();
};
window.addEventListener('paste', e => {
  const items = e.clipboardData && e.clipboardData.items;
  if (!items) return;
  for (const it of items) if (it.type && it.type.startsWith('image/')) { const f = it.getAsFile(); if (f) { loadShot(f); e.preventDefault(); } }
});
})();
