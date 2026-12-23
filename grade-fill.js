(function () {
  'use strict';
  // 再點一次書籤:開啟/關閉已存在的視窗
  if (window.__gradeFill103) { window.__gradeFill103(); return; }
  var KEY = 'gradeFill:';
  function GM_getValue(k, def) { try { var v = localStorage.getItem(KEY + k); return v === null ? def : JSON.parse(v); } catch (e) { return def; } }
  function GM_setValue(k, v) { try { localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) {} }
  function GM_addValueChangeListener(k, fn) {
    addEventListener('storage', function (e) {
      if (e.key === KEY + k && e.newValue !== null) fn(k, null, JSON.parse(e.newValue), true);
    });
  }

  // 只顯示一個視窗:一般網頁放在最外層;舊式框架頁 (frameset) 放在較大的那個框架
  function shouldShow() {
    if (!document.body || document.body.tagName !== 'BODY') return false;
    if (window === window.top) return true;
    try {
      return window.parent.document.body.tagName === 'FRAMESET' && innerWidth > 400 && innerHeight > 300;
    } catch (e) { return false; }
  }
  if (!shouldShow()) return;

  var DEF = { open: true, mini: false, x: 40, y: 60, w: 360, h: 480 };
  var state = Object.assign({}, DEF, GM_getValue('state', {}));
  var target = null; // 最後點過的成績欄位

  function h(tag, attrs, text) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) e.setAttribute(k, attrs[k]);
    if (text) e.textContent = text;
    return e;
  }

  var host = h('div');
  var root = host.attachShadow({ mode: 'open' });
  root.appendChild(h('style', {}, [
    '*{box-sizing:border-box;font-family:sans-serif}',
    '#box{position:fixed;z-index:2147483647;display:flex;flex-direction:column;background:#fff;color:#243036;border:2px solid #0f766e;border-radius:10px;box-shadow:0 8px 30px rgba(0,0,0,.25);overflow:hidden;resize:both;min-width:260px;min-height:380px;max-width:95vw;max-height:95vh;font-size:14px}',
    '#box.mini{resize:none;min-height:0;height:auto!important;width:220px!important}',
    '#box.mini #body{display:none}',
    '#head{display:flex;align-items:center;gap:4px;padding:6px 8px;background:#0f766e;color:#fff;cursor:move;user-select:none;touch-action:none}',
    '#head b{flex:1}',
    '#head button{background:none;border:0;color:#fff;font-size:18px;cursor:pointer;padding:0 6px}',
    '#body{flex:1;display:flex;flex-direction:column;gap:8px;padding:10px;min-height:0}',
    'textarea{flex:1;min-height:80px;width:100%;resize:none;font-size:14px;color:#243036;background:#fff}',
    '.row{display:flex;gap:8px}',
    '.row button{flex:1;border:0;border-radius:6px;padding:8px;cursor:pointer;background:#eee;color:#243036}',
    '.row #go{background:#0f766e;color:#fff}',
    '#help{white-space:pre-wrap;line-height:1.5}',
    '#msg{white-space:pre-wrap;line-height:1.5;max-height:40%;overflow:auto}'
  ].join('\n')));

  var box = h('div', { id: 'box' });
  var head = h('div', { id: 'head' });
  var miniBtn = h('button', { title: '收合/展開' }, '–');
  var closeBtn = h('button', { title: '關閉 (再點書籤可重新開啟)' }, '×');
  head.append(h('b', {}, '成績自動填入 V1.04'), miniBtn, closeBtn);
  var body = h('div', { id: 'body' });
  var ta = h('textarea', { placeholder: '座號,分數(一行一位)\n1,85\n2,92.5\n\n或只貼分數,從點選的格子往下填' });
  var row = h('div', { 'class': 'row' });
  var goBtn = h('button', { id: 'go' }, '開始填入');
  var clearBtn = h('button', {}, '清除資料');
  row.append(goBtn, clearBtn);
  var msg = h('div', { id: 'msg' }, '請先點一下第一格成績欄位,再按「開始填入」。');
  var help = h('div', { id: 'help' }, '兩種貼法都可以：\n①「座號,分數」一行一位（照座號填）\n② 只有分數、一行一個（從你點的那格往下依序填）');
  body.append(help, ta, row, msg);
  box.append(head, body);
  root.appendChild(box);
  // 移除舊版懸浮視窗,避免誤用舊版
  Array.from(document.documentElement.children).forEach(function (c) {
    if (c.shadowRoot && c.shadowRoot.querySelector('#box #go')) c.remove();
  });
  document.documentElement.appendChild(host);

  // ───── 視窗狀態(各分頁共用)─────
  function clamp(v, max) { return Math.max(0, Math.min(v, Math.max(0, max))); }
  function render() {
    host.style.display = state.open ? '' : 'none';
    box.classList.toggle('mini', state.mini);
    box.style.width = state.w + 'px';
    box.style.height = state.h + 'px';
    box.style.left = clamp(state.x, innerWidth - 100) + 'px';
    box.style.top = clamp(state.y, innerHeight - 40) + 'px';
  }
  function save(patch) { Object.assign(state, patch); GM_setValue('state', state); render(); }
  function toggle() { save({ open: !state.open }); }

  miniBtn.onclick = function () { save({ mini: !state.mini }); };
  closeBtn.onclick = function () { save({ open: false }); };
  window.__gradeFill103 = toggle;
  addEventListener('keydown', function (e) {
    if (e.altKey && e.code === 'KeyG') { e.preventDefault(); toggle(); }
  }, true);

  head.onpointerdown = function (e) {
    if (e.target.tagName === 'BUTTON') return;
    var r = box.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    head.setPointerCapture(e.pointerId);
    head.onpointermove = function (m) {
      state.x = m.clientX - dx; state.y = m.clientY - dy; render();
    };
    head.onpointerup = head.onpointercancel = function () {
      head.onpointermove = null; save({});
    };
  };
  box.addEventListener('pointerup', function () { // 記住拖拉右下角後的大小
    if (!state.mini && (box.offsetWidth !== state.w || box.offsetHeight !== state.h)) {
      save({ w: box.offsetWidth, h: box.offsetHeight });
    }
  });

  ta.value = GM_getValue('text', '');
  ta.oninput = function () { GM_setValue('text', ta.value); };
  clearBtn.onclick = function () { ta.value = ''; GM_setValue('text', ''); msg.textContent = '已清除。'; };

  GM_addValueChangeListener('state', function (k, o, v, remote) {
    if (remote) { state = Object.assign({}, DEF, v); render(); }
  });
  GM_addValueChangeListener('text', function (k, o, v, remote) { if (remote) ta.value = v; });

  // ───── 記住使用者點過的欄位(含同網域框架)─────
  function isField(el) {
    return el && el.tagName === 'INPUT' && /^(text|number|tel|)$/.test(el.getAttribute('type') || '') && el.closest('td');
  }
  var watched = new WeakSet();
  function watch(doc) {
    if (!watched.has(doc)) {
      watched.add(doc);
      doc.addEventListener('focusin', function (e) { if (isField(e.target)) target = e.target; }, true);
      if (isField(doc.activeElement)) target = doc.activeElement;
    }
    doc.querySelectorAll('iframe,frame').forEach(function (f) {
      try { if (f.contentDocument) watch(f.contentDocument); } catch (e) { /* 跨網域,無法存取 */ }
    });
  }
  watch(document);
  setInterval(function () { watch(document); }, 1500);

  // ───── 解析與填入(沿用 v4.3 邏輯)─────
  function norm(s) {
    return s.replace(/[\uFF10-\uFF19]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0xFEE0); })
      .replace(/\uFF0E/g, '.').replace(/\uFF0C/g, ',');
  }
  function parseSeat(tok) {
    var m = tok.match(/(\d{1,3})-(\d{1,2})$/);
    if (m) return parseInt(m[2], 10);
    return /^\d{1,2}$/.test(tok) ? parseInt(tok, 10) : null;
  }
  function isScore(tok) { return /^(\d+(\.\d+)?|\*)$/.test(tok); }
  function rowSeat(tr) {
    for (var i = 0; tr && i < tr.children.length; i++) {
      var t = (tr.children[i].textContent || '').trim();
      if (/^\d{1,2}$/.test(t)) return parseInt(t, 10);
    }
    return null;
  }
  function setVal(inp, v) {
    var w = inp.ownerDocument.defaultView;
    Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, 'value').set.call(inp, v);
    inp.dispatchEvent(new w.Event('input', { bubbles: true }));
    inp.style.background = '#e6f4ea';
  }
  function pressEnter(inp) {
    var w = inp.ownerDocument.defaultView;
    ['keydown', 'keypress', 'keyup'].forEach(function (type) {
      inp.dispatchEvent(new w.KeyboardEvent(type, { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true, cancelable: true }));
    });
  }

  function parse(text) {
    var lines = norm(text).split(/\r?\n/).map(function (s) { return s.trim(); });
    while (lines.length && lines[lines.length - 1] === '') lines.pop();
    var rowsIn = [];
    lines.forEach(function (ln) {
      if (/^`{3}/.test(ln)) return;
      if (/座號|分數/.test(ln) && !/\d/.test(ln)) return;
      if (/^\|?[\s:|-]+\|?$/.test(ln) && ln.indexOf('-') > -1) return;
      rowsIn.push(ln.replace(/^\|+|\|+$/g, '').split(/[,\t \u3000|]+/).filter(Boolean)
        .map(function (t) { return t.replace(/分$/, ''); }));
    });
    var d = { bySeat: {}, seq: [], dup: [], range: [], noScore: [], bad: [] };
    d.seatMode = rowsIn.some(function (p) { return p.length >= 2 && parseSeat(p[0]) !== null && isScore(p[1]); });
    rowsIn.forEach(function (p) {
      if (d.seatMode) {
        var seat = p.length ? parseSeat(p[0]) : null;
        if (seat === null) return;
        if (p.length < 2 || !isScore(p[1])) d.noScore.push(seat);
        else if (+p[1] > 100) d.range.push(seat);
        else if (d.bySeat[seat] !== undefined) d.dup.push(seat);
        else d.bySeat[seat] = p[1];
      } else if (!p.length) d.seq.push(null);
      else if (p.length === 1 && isScore(p[0])) {
        if (+p[0] > 100) { d.range.push(p[0]); d.seq.push(null); } else d.seq.push(p[0]);
      } else { d.seq.push(null); d.bad.push(p.join(' ')); }
    });
    return d;
  }

  goBtn.onclick = function () {
    var start = target;
    if (!start || !start.isConnected) { msg.textContent = '請先點一下要填入的第一格成績欄位。'; return; }
    var d = parse(ta.value);
    var has = d.seatMode ? Object.keys(d.bySeat).length || d.noScore.length
      : d.seq.some(function (x) { return x !== null; });
    if (!has) { msg.textContent = '看不懂貼上的內容,請檢查格式。'; return; }

    var doc = start.ownerDocument;
    var table = start.closest('table');
    var col = Array.prototype.indexOf.call(start.closest('tr').children, start.closest('td'));
    var rows = Array.from(table.querySelectorAll('tr'));
    var filled = 0, skipped = [], visited = {}, idx = 0, guard = 0;
    goBtn.disabled = true;
    msg.textContent = '填入中…';

    function nextInput(cur) {
      for (var i = rows.indexOf(cur.closest('tr')) + 1; i < rows.length; i++) {
        var cell = rows[i].children[col], inp = cell && cell.querySelector('input');
        if (inp) return inp;
      }
      return null;
    }
    function step() {
      var cur = doc.activeElement;
      if (!cur || cur.tagName !== 'INPUT' || !cur.closest('tr') || ++guard > 300) return finish();
      var seat = rowSeat(cur.closest('tr'));
      var key = seat !== null ? 's' + seat : 'r' + rows.indexOf(cur.closest('tr'));
      if (visited[key]) return finish();
      visited[key] = true;
      var score = null;
      if (d.seatMode) {
        if (seat !== null && d.bySeat[seat] !== undefined) score = d.bySeat[seat];
        else if (seat !== null && d.noScore.indexOf(seat) === -1) skipped.push(seat);
      } else if (idx < d.seq.length) score = d.seq[idx++];
      if (score !== null) { setVal(cur, +score === 100 ? '*' : score); filled++; } // 系統規定 100 分輸入 *
      var last = !d.seatMode && idx >= d.seq.length;
      pressEnter(cur); // 最後一格也按 Enter,避免沒被系統記錄
      setTimeout(function () {
        if (last) return finish();
        if (doc.activeElement === cur) {
          var nx = nextInput(cur);
          if (!nx) return finish();
          nx.focus();
        }
        step();
      }, 60);
    }
    function finish() {
      if (doc.activeElement && doc.activeElement.blur) doc.activeElement.blur();
      var out = ['已填入 ' + filled + ' 筆(綠色格子)。'];
      function add(label, list) { if (list.length) out.push(label + ':' + list.join('、')); }
      add('沒給分數、未填的座號', d.noScore);
      add('座號重複(保留第一筆)', d.dup);
      add('超出 0–100、未填', d.range);
      add('看不懂的行(該生已跳過)', d.bad);
      add('表格有座號但未填入', skipped);
      if (d.seatMode) add('表格中找不到的座號', Object.keys(d.bySeat).filter(function (s) { return !visited['s' + s]; }));
      else if (idx < d.seq.length) out.push('還有 ' + (d.seq.length - idx) + ' 行沒有格子可填。');
      out.push('請全部核對後,再按系統的儲存。');
      msg.textContent = out.join('\n');
      goBtn.disabled = false;
      target = start;
    }
    start.focus();
    step();
  };

  addEventListener('resize', render);
  save({ open: true });
})();
