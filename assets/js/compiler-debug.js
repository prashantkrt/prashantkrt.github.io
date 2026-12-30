/* Debugger controls for the Live Compiler: breakpoints, icon toolbar, Resume/Pause, Skip Line/BP & runtime inspector.
 * The recording comes from debug-tracers.js; this module controls stepping and renders full runtime state. */
(function () {
  'use strict';

  const svg = (body) =>
    '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  const DOT = '<circle cx="8" cy="12.8" r="1.4" fill="currentColor" stroke="none"/>';

  const PLAY_ICON = svg('<path d="M4.2 3.2 12.6 8l-8.4 4.8z" fill="currentColor"/>');
  const PAUSE_ICON = svg('<rect x="4" y="3.2" width="2.8" height="9.6" rx="0.8" fill="currentColor" stroke="none"/><rect x="9.2" y="3.2" width="2.8" height="9.6" rx="0.8" fill="currentColor" stroke="none"/>');

  const MUTE_ICON_OFF = svg(
    '<circle cx="8" cy="8" r="4.6" fill="#ff5c72" fill-opacity="0.22" stroke="#ff5c72" stroke-width="1.6"/>' +
    '<circle cx="8" cy="8" r="2.2" fill="#ff5c72" stroke="none"/>'
  );
  const MUTE_ICON_ON = svg(
    '<circle cx="8" cy="8" r="4.8" fill="#ff5c72" fill-opacity="0.16" stroke="#ff5c72" stroke-width="1.5"/>' +
    '<path d="M4.2 4.2 11.8 11.8M11.8 4.2 4.2 11.8" stroke="#ff4757" stroke-width="2"/>'
  );

  // Clean 7-icon debugger toolbar: no duplicate functions, only Up/Down depth arrows
  const BUTTONS = [
    ['playPause', 'Resume / Pause auto-step', PLAY_ICON],
    ['continue', 'Next debugger point / Jump to next breakpoint (F8)', svg('<path d="M2.5 3.5 8.8 8 2.5 12.5z" fill="currentColor"/><circle cx="12.8" cy="8" r="2.3" fill="#ff5c72" stroke="none"/>')],
    ['over', 'Next line / Step over (F10)', svg('<path d="M2.6 8.4a5.5 5.5 0 0 1 10.6-1.8"/><path d="M13.5 2.8v3.9h-3.9"/>' + DOT)],
    ['into', 'Step into function/method (F11)', svg('<path d="M8 2v7.6"/><path d="M4.8 6.6 8 9.8l3.2-3.2"/>' + DOT)],
    ['out', 'Step out to caller frame (Shift+F11)', svg('<path d="M8 9.8V2"/><path d="M4.8 5.2 8 2l3.2 3.2"/>' + DOT)],
    ['mute', 'Skip all breakpoints (O with cross)', MUTE_ICON_OFF],
    ['stop', 'Stop debugging (Esc)', svg('<rect x="3.8" y="3.8" width="8.4" height="8.4" rx="1.4" fill="currentColor"/>')]
  ];

  const PRIMITIVE_TYPES = new Set([
    'int', 'long', 'double', 'float', 'short', 'byte', 'boolean', 'char',
    'number', 'string', 'str', 'bool', 'None', 'NoneType', 'undefined', 'null', 'bigint', 'symbol',
    'String'
  ]);

  function create(ctx) {
    const { codeEl, gutterEl, highlightEl, outEl, button, esc, editorPane } = ctx;
    const breakpoints = new Map(); // "lang/file" -> Set of line numbers
    const seenText = new Map();    // "lang/file" -> text the breakpoint numbers refer to
    const traceCache = new Map(); // cacheKey -> result (max 10 entries for instant re-debug)
    let session = null;
    let loading = 0;
    let lastId = 0;
    let bpsSkipped = false;
    let autoPlayTimer = null;
    let loadTimer = null;
    let pendingAction = '';
    let transientNote = '';

    const fileKey = () => ctx.getLang() + '/' + ctx.getFile();
    const marks = () => {
      const key = fileKey();
      if (!breakpoints.has(key)) breakpoints.set(key, new Set());
      return breakpoints.get(key);
    };
    const activeMarks = () => (bpsSkipped ? new Set() : marks());

    const bar = document.createElement('div');
    bar.className = 'comp-debugbar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Debugger controls');
    bar.hidden = true;
    bar.innerHTML = BUTTONS.map(([id, title, art]) =>
      '<button type="button" class="comp-dbg-btn dbg-' + id + '" data-dbg="' + id + '" title="' + title + '" aria-label="' + title + '">' + art + '</button>'
    ).join('') + '<span class="comp-dbg-count" aria-live="polite"></span>';

    const wrap = editorPane.querySelector('.comp-editor-wrap');
    editorPane.insertBefore(bar, wrap);
    const countEl = bar.querySelector('.comp-dbg-count');
    const playPauseBtn = bar.querySelector('[data-dbg="playPause"]');
    const muteBtn = bar.querySelector('[data-dbg="mute"]');

    function stopAutoPlay() {
      if (autoPlayTimer) {
        clearInterval(autoPlayTimer);
        autoPlayTimer = null;
      }
      updatePlayPauseBtn();
    }

    function stopLoadTimer() {
      if (loadTimer) {
        clearInterval(loadTimer);
        loadTimer = null;
      }
    }

    function updatePlayPauseBtn() {
      if (!playPauseBtn) return;
      const running = Boolean(autoPlayTimer);
      playPauseBtn.classList.toggle('playing', running);
      playPauseBtn.innerHTML = running ? PAUSE_ICON : PLAY_ICON;
      const tip = running ? 'Pause auto-step on current line' : 'Resume (auto-step line by line & pause at breakpoints)';
      playPauseBtn.title = tip;
      playPauseBtn.setAttribute('aria-label', tip);
    }

    /* ---------- breakpoints ---------- */

    function updateMainDebugButton() {
      const count = marks().size;
      let pill = button.querySelector('.comp-bp-pill');
      if (count > 0) {
        if (!pill) {
          pill = document.createElement('span');
          pill.className = 'comp-bp-pill';
          button.appendChild(pill);
        }
        pill.innerHTML =
          '<span class="comp-bp-dot" aria-hidden="true">' + (bpsSkipped ? '✕' : '') + '</span>' +
          '<span class="comp-bp-num">' + count + '</span>';
        pill.classList.toggle('skipped', bpsSkipped);
        pill.title = bpsSkipped
          ? count + ' breakpoint(s) skipped/disabled'
          : count + ' breakpoint(s) set';
      } else if (pill) {
        pill.remove();
      }
      button.title = count
        ? 'Debug: step through your code (F8) · ' + count + ' breakpoint(s)' + (bpsSkipped ? ' [SKIPPED]' : '')
        : 'Debug: step through your code (F8). Click line numbers in gutter to set breakpoints.';
    }

    function applyMuteState() {
      editorPane.classList.toggle('bps-skipped', bpsSkipped);
      muteBtn.classList.toggle('active', bpsSkipped);
      muteBtn.setAttribute('aria-pressed', String(bpsSkipped));
      muteBtn.innerHTML = bpsSkipped ? MUTE_ICON_ON : MUTE_ICON_OFF;
      muteBtn.title = bpsSkipped
        ? 'All breakpoints SKIPPED/DISABLED (click to re-enable)'
        : 'Skip all breakpoints (cross out all red breakpoint dots)';
      updateMainDebugButton();
    }

    function followEdits() {
      const key = fileKey();
      const now = codeEl.value;
      const before = seenText.get(key);
      seenText.set(key, now);
      const set = breakpoints.get(key);
      if (before == null || before === now || !set || !set.size) return;
      const a = before.split('\n');
      const b = now.split('\n');
      const limit = Math.min(a.length, b.length);
      let head = 0;
      while (head < limit && a[head] === b[head]) head++;
      let tail = 0;
      while (tail < limit - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
      const moved = new Set();
      set.forEach((line) => {
        if (line > a.length - tail) moved.add(line + b.length - a.length);
        else if (line <= head || line <= b.length - tail) moved.add(line);
      });
      breakpoints.set(key, moved);
    }

    function toggle(line) {
      if (line < 1) return;
      const set = marks();
      if (set.has(line)) set.delete(line);
      else set.add(line);
      paint();
      if (session) show();
    }

    gutterEl.addEventListener('mousedown', (e) => {
      const cell = e.target.closest('.comp-g-ln');
      if (!cell) return;
      e.preventDefault();
      toggle(Array.prototype.indexOf.call(gutterEl.children, cell) + 1);
    });

    /* ---------- stepping through the recording ---------- */

    const steps = () => session.result.steps;

    function arrives(j) {
      const all = steps();
      const s = all[j];
      if (!s) return true;
      if (j > 0 && all[j - 1].d === s.d && all[j - 1].l === s.l && !s.e) return true;
      let k = j - 1;
      while (k >= 0 && all[k].d > s.d) k--;
      if (k < 0 || k === j - 1) return true;
      if (s.e) return false;
      return !(all[k].d === s.d && all[k].l === s.l && all[k].f === s.f);
    }

    function find(from, test) {
      const all = steps();
      for (let j = from + 1; j < all.length; j++) {
        if (test(all[j], j)) return j;
      }
      return all.length;
    }

    function startAutoPlay() {
      if (!session || session.at >= steps().length) return;
      stopAutoPlay();
      const stepOnce = () => {
        if (!session) { stopAutoPlay(); return; }
        const all = steps();
        if (session.at >= all.length) {
          stopAutoPlay();
          show();
          return;
        }
        const here = all[session.at];
        const nextIdx = find(session.at, (s, j) => s.d < here.d || (s.d === here.d && arrives(j)));
        session.at = nextIdx;
        if (nextIdx >= all.length || (!bpsSkipped && activeMarks().has(all[nextIdx].l))) {
          stopAutoPlay();
        }
        show();
      };
      autoPlayTimer = setInterval(stepOnce, 300);
      updatePlayPauseBtn();
      stepOnce();
    }

    function move(kind) {
      if (kind === 'stop') { stop(); return; }
      if (kind === 'mute') {
        bpsSkipped = !bpsSkipped;
        transientNote = bpsSkipped ? 'All breakpoints muted/skipped' : 'Breakpoints re-enabled';
        applyMuteState();
        paint();
        if (session) show();
        return;
      }
      if (loading && !session) {
        pendingAction = kind;
        bar.querySelectorAll('.comp-dbg-btn').forEach((b) => b.classList.toggle('queued', b.dataset.dbg === kind));
        countEl.textContent = '⏳ Queued: ' + kind;
        return;
      }
      if (!session) return;

      if (kind === 'playPause') {
        transientNote = '';
        if (autoPlayTimer) {
          stopAutoPlay();
          show();
        } else {
          startAutoPlay();
        }
        return;
      }

      stopAutoPlay();
      transientNote = '';
      const all = steps();
      const i = session.at;
      const here = all[Math.min(i, all.length - 1)];

      if (kind === 'back') {
        session.at = Math.max(0, i - 1);
      } else if (i >= all.length) {
        return;
      } else if (kind === 'into') {
        session.at = i + 1;
      } else if (kind === 'over') {
        session.at = find(i, (s, j) => s.d < here.d || (s.d === here.d && arrives(j)));
      } else if (kind === 'out') {
        session.at = find(i, (s) => s.d < here.d);
      } else if (kind === 'continue') {
        const active = activeMarks();
        if (!active.size) {
          session.at = all.length;
        } else {
          session.at = find(i, (s, j) => active.has(s.l) && (j === i + 1 || all[j - 1].l !== s.l || arrives(j)));
        }
      }
      show();
    }

    /* ---------- value formatting & program analysis ---------- */

    const valText = (v) => {
      if (v && typeof v === 'object' && v.s !== undefined) return String(v.s);
      return v == null ? 'null' : String(v);
    };

    function renderValTree(v, depth) {
      if (!v || typeof v !== 'object' || !Array.isArray(v.c) || !v.c.length) {
        return '<span class="comp-dbg-scalar">' + esc(valText(v)) + '</span>';
      }
      const openAttr = depth === 0 && v.c.length <= 8 ? ' open' : '';
      const children = v.c.map(([k, child]) =>
        '<div class="comp-dbg-child">' +
          '<span class="comp-dbg-ckey">' + esc(String(k)) + '</span>' +
          '<span class="comp-dbg-csep">:</span>' +
          '<span class="comp-dbg-cval">' + renderValTree(child, depth + 1) + '</span>' +
        '</div>'
      ).join('');
      return '<details class="comp-dbg-tree"' + openAttr + '>' +
        '<summary>' + esc(v.s) + ' <span class="comp-dbg-cnt">(' + v.c.length + ')</span></summary>' +
        '<div class="comp-dbg-children">' + children + '</div>' +
      '</details>';
    }

    function buildCallStack(all, at) {
      const idx = Math.min(at, all.length - 1);
      const frames = [];
      for (let k = 0; k <= idx; k++) {
        const s = all[k];
        if (frames.length > s.d + 1) frames.length = s.d + 1;
        frames[s.d] = { f: s.f, l: s.l, d: s.d, c: s.c, v: s.v || [] };
      }
      return frames.filter(Boolean);
    }

    function detectLoopContext(all, at, codeLines) {
      const idx = Math.min(at, all.length - 1);
      const step = all[idx];
      if (!step) return null;

      let frameStart = idx;
      while (frameStart > 0) {
        const prev = all[frameStart - 1];
        if (prev.d < step.d) break;
        if (step.c !== undefined && prev.d === step.d && prev.c !== step.c) break;
        frameStart--;
      }

      const lineNo = step.l;
      let headerLine = 0;
      let headerText = '';
      const scanLimit = Math.max(1, lineNo - 15);
      let balance = 0;
      for (let ln = lineNo; ln >= scanLimit; ln--) {
        const raw = codeLines[ln - 1] || '';
        const trimmed = raw.trim();
        if (!trimmed || /^(\/\/|#|\/\*|\*)/.test(trimmed)) continue;
        if (ln < lineNo) {
          for (const ch of trimmed) {
            if (ch === '}') balance++;
            else if (ch === '{') balance--;
          }
        }
        if (balance > 0) continue;
        if (/^(for\b|while\b|do\s*\{)/.test(trimmed) || /\bfor\s*\(/.test(trimmed) || /\bwhile\s*\(/.test(trimmed)) {
          headerLine = ln;
          headerText = trimmed;
          break;
        }
        if (ln < lineNo && /^(public|private|protected|def\b|function\b|class\b)/.test(trimmed)) break;
      }

      let lineVisits = 0;
      let loopVisits = 0;
      for (let k = frameStart; k <= idx; k++) {
        const s = all[k];
        if (s.d !== step.d || (step.c !== undefined && s.c !== step.c)) continue;
        if (s.l === lineNo && !s.e) lineVisits++;
        if (headerLine && s.l === headerLine && !s.e) loopVisits++;
      }

      if (!headerLine && lineVisits < 2) return null;

      const indexNames = [];
      if (headerText) {
        const cFor = headerText.match(/for\s*\(\s*(?:(?:var|let|const|int|long|short|byte|double|float|char|[A-Za-z_]\w*)\s+)?([A-Za-z_]\w*)\s*=/);
        const enhancedFor = headerText.match(/for\s*\(\s*(?:final\s+)?(?:[A-Za-z_][\w<>,\s\[\]]+\s+)?([A-Za-z_]\w*)\s*(?::|\bin\b|\bof\b)/);
        const pyFor = headerText.match(/^for\s+([A-Za-z_][\w,\s]*)\s+in\s+/);
        if (cFor) indexNames.push(cFor[1]);
        else if (enhancedFor) indexNames.push(enhancedFor[1]);
        else if (pyFor) {
          pyFor[1].split(',').forEach((p) => {
            const name = p.trim();
            if (name && !indexNames.includes(name)) indexNames.push(name);
          });
        } else {
          const wh = headerText.match(/while\s*\((.+)\)/) || headerText.match(/^while\s+(.+):/);
          if (wh) {
            const ids = wh[1].match(/\b[A-Za-z_]\w*\b/g) || [];
            ids.slice(0, 3).forEach((id) => {
              if (!/^(true|false|null|None|True|False|len|length|size)$/.test(id) && !indexNames.includes(id)) {
                indexNames.push(id);
              }
            });
          }
        }
      }

      const varMap = new Map((step.v || []).map(([n, v, t]) => [n, { v, t }]));
      const loopVars = indexNames
        .filter((n) => varMap.has(n))
        .map((n) => ({ name: n, val: valText(varMap.get(n).v), type: varMap.get(n).t || '' }));

      if (!loopVars.length && lineVisits > 1) {
        ['i', 'j', 'k', 'idx', 'index', 'count'].forEach((n) => {
          if (varMap.has(n) && loopVars.length < 2) {
            loopVars.push({ name: n, val: valText(varMap.get(n).v), type: varMap.get(n).t || '' });
          }
        });
      }

      const iteration = loopVisits || lineVisits;
      return {
        headerLine: headerLine || lineNo,
        headerText: headerText || (codeLines[lineNo - 1] || '').trim(),
        iteration,
        lineVisits,
        loopVars
      };
    }

    function isObjectEntry(name, value, type) {
      if (value && typeof value === 'object' && Array.isArray(value.c)) return true;
      const t = String(type || '').trim();
      if (!t || PRIMITIVE_TYPES.has(t)) return false;
      if (name === 'args' && valText(value) === '[]' && !value.c) return true;
      return true;
    }

    function renderInspector() {
      const { result, code } = session;
      const all = steps();
      const done = session.at >= all.length;
      const at = done ? all.length - 1 : session.at;
      const step = all[at];
      const codeLines = session.lines;
      const frames = buildCallStack(all, at);

      let previous = null;
      for (let k = at - 1; k >= 0; k--) {
        if (all[k].d < step.d) break;
        if (all[k].d === step.d && all[k].f === step.f && (step.c === undefined || all[k].c === step.c)) {
          previous = new Map((all[k].v || []).map(([name, value]) => [name, valText(value)]));
          break;
        }
      }

      const activeBps = Array.from(marks()).sort((a, b) => a - b);
      const bpHit = !done && !bpsSkipped && marks().has(step.l);
      const srcLine = done ? '' : (codeLines[step.l - 1] || '').trim();

      const skipNotice = bpsSkipped && activeBps.length
        ? '<div class="comp-dbg-banner skipped">⊘ <strong>Breakpoints Skipped / Disabled</strong> (' +
            activeBps.map((l) => 'L' + l).join(', ') +
            ') — red breakpoint dots are crossed out.</div>'
        : transientNote
          ? '<div class="comp-dbg-banner info">' + esc(transientNote) + '</div>'
          : '';

      const stateClass = done ? (result.error ? 'err' : 'done') : autoPlayTimer ? 'running' : (bpHit ? 'bp' : 'paused');
      const stateTitle = done
        ? (result.error ? '✕ Runtime Error' : '✓ Program Finished')
        : autoPlayTimer
          ? '▶ Running · Line ' + step.l
          : (bpHit ? '● Breakpoint Hit · Line ' + step.l : '⏸ Paused · Line ' + step.l);

      const summaryHtml =
        '<div class="comp-dbg-card comp-dbg-summary">' +
          '<div class="comp-dbg-sum-top">' +
            '<span class="comp-dbg-pill ' + stateClass + '">' + stateTitle + '</span>' +
            '<span class="comp-dbg-meta"><b>' + esc(session.file) + '</b> → <code>' + esc(step.f) + '()</code></span>' +
            '<span class="comp-dbg-stepchip">Step ' + (done ? all.length : at + 1) + '/' + all.length + ' · Depth ' + step.d + '</span>' +
          '</div>' +
          (srcLine ? '<div class="comp-dbg-srcline"><span class="comp-dbg-ln">L' + String(step.l).padStart(2, '0') + '</span><code>' + esc(srcLine) + '</code></div>' : '') +
          '<div class="comp-dbg-submeta">' +
            '<span>Engine: <b>' + esc(result.engine) + '</b></span>' +
            (activeBps.length
              ? '<span class="comp-dbg-bplist' + (bpsSkipped ? ' muted' : '') + '">Breakpoints: ' + activeBps.map((l) => (bpsSkipped ? '<s title="Skipped">L' + l + '</s>' : 'L' + l)).join(', ') + '</span>'
              : '<span>Breakpoints: none (click gutter to add)</span>') +
          '</div>' +
        '</div>';

      // Loop Index & Iteration Details
      const loopInfo = !done ? detectLoopContext(all, at, codeLines) : null;
      let loopHtml = '';
      if (loopInfo) {
        const varBadges = loopInfo.loopVars.length
          ? loopInfo.loopVars.map((lv) =>
              '<span class="comp-dbg-loopvar"><b>' + esc(lv.name) + '</b> = <code>' + esc(lv.val) + '</code>' +
              (lv.type ? ' <small>(' + esc(lv.type) + ')</small>' : '') + '</span>'
            ).join('')
          : '<span class="comp-dbg-none">no explicit index variable in scope</span>';
        loopHtml =
          '<div class="comp-dbg-card comp-dbg-loop">' +
            '<div class="comp-dbg-sec-head">' +
              '<span>⟳ Loop &amp; Iteration</span>' +
              '<span class="comp-dbg-iter-badge">Iteration #' + loopInfo.iteration + '</span>' +
            '</div>' +
            '<div class="comp-dbg-loop-body">' +
              '<div class="comp-dbg-loop-hdr"><span class="comp-dbg-ln">L' + String(loopInfo.headerLine).padStart(2, '0') + '</span><code>' + esc(loopInfo.headerText) + '</code></div>' +
              '<div class="comp-dbg-loop-vars"><span class="comp-dbg-sublabel">Loop index / state:</span> ' + varBadges + '</div>' +
            '</div>' +
          '</div>';
      }

      // Return Values
      let retHtml = '';
      if (step.r && step.r.length) {
        retHtml = '<div class="comp-dbg-card comp-dbg-returns">' +
          '<div class="comp-dbg-sec-head"><span>↩ Return Value</span></div>' +
          step.r.map(([fn, rv]) =>
            '<div class="comp-dbg-ret-row"><span class="comp-dbg-name">' + esc(fn) + '()</span> <span class="comp-dbg-ret-arrow">→</span> ' + renderValTree(rv, 0) + '</div>'
          ).join('') +
        '</div>';
      }

      // Variables & Current Values
      const vars = step.v || [];
      const varsRows = vars.map(([name, value, type]) => {
        const curText = valText(value);
        const isNew = previous && !previous.has(name);
        const prevText = previous ? previous.get(name) : undefined;
        const changed = previous && prevText !== undefined && prevText !== curText;
        return '<div class="comp-dbg-var' + (changed ? ' changed' : isNew ? ' added' : '') + '">' +
          '<div class="comp-dbg-var-head">' +
            '<span class="comp-dbg-name">' + esc(name) + '</span>' +
            (type ? '<span class="comp-dbg-type">' + esc(type) + '</span>' : '') +
            (changed ? '<span class="comp-dbg-tag upd" title="Previously: ' + esc(prevText) + '">UPDATED</span>' : '') +
            (isNew ? '<span class="comp-dbg-tag new">NEW</span>' : '') +
          '</div>' +
          '<div class="comp-dbg-value">' +
            (changed ? '<div class="comp-dbg-prev">was: <s>' + esc(prevText) + '</s></div>' : '') +
            renderValTree(value, 0) +
          '</div>' +
        '</div>';
      }).join('');

      const varsHtml =
        '<div class="comp-dbg-card comp-dbg-vars-card">' +
          '<div class="comp-dbg-sec-head">' +
            '<span>{ } Variables &amp; Current Values</span>' +
            '<span class="comp-dbg-cnt">' + vars.length + ' in ' + esc(step.f) + '()</span>' +
          '</div>' +
          (varsRows || '<div class="comp-dbg-none">No local variables initialized yet at this line.</div>') +
        '</div>';

      // All Objects Instantiated & Collections
      const objectsList = [];
      const seenObjNames = new Set();
      for (let fi = frames.length - 1; fi >= 0; fi--) {
        const fr = frames[fi];
        const inTop = fi === frames.length - 1;
        (fr.v || []).forEach(([name, value, type]) => {
          if (!isObjectEntry(name, value, type)) return;
          const uid = fr.f + ':' + fr.d + ':' + name;
          if (seenObjNames.has(uid)) return;
          seenObjNames.add(uid);
          const isNew = inTop && previous && !previous.has(name);
          objectsList.push({
            name,
            value,
            type: type || (value && value.c ? 'Object' : ''),
            frame: fr.f,
            depth: fr.d,
            inScope: inTop,
            isNew
          });
        });
      }

      const objectsRows = objectsList.map((obj) =>
        '<div class="comp-dbg-obj' + (obj.isNew ? ' added' : '') + '">' +
          '<div class="comp-dbg-var-head">' +
            '<span class="comp-dbg-name">' + esc(obj.name) + '</span>' +
            (obj.type ? '<span class="comp-dbg-type obj">' + esc(obj.type) + '</span>' : '') +
            '<span class="comp-dbg-scope' + (obj.inScope ? ' active' : '') + '">' + (obj.inScope ? 'in scope' : esc(obj.frame) + '()') + '</span>' +
            (obj.isNew ? '<span class="comp-dbg-tag new">INSTANTIATED</span>' : '') +
          '</div>' +
          '<div class="comp-dbg-value">' + renderValTree(obj.value, 0) + '</div>' +
        '</div>'
      ).join('');

      const objectsHtml =
        '<div class="comp-dbg-card comp-dbg-objects-card">' +
          '<div class="comp-dbg-sec-head">' +
            '<span>◫ Objects Instantiated &amp; Values</span>' +
            '<span class="comp-dbg-cnt">' + objectsList.length + '</span>' +
          '</div>' +
          (objectsRows || '<div class="comp-dbg-none">No objects, arrays, or collections instantiated in scope yet.</div>') +
        '</div>';

      // Call Stack
      const stackHtml =
        '<div class="comp-dbg-card comp-dbg-stack-card">' +
          '<div class="comp-dbg-sec-head"><span>☰ Call Stack</span><span class="comp-dbg-cnt">' + frames.length + ' frame' + (frames.length === 1 ? '' : 's') + '</span></div>' +
          '<div class="comp-dbg-stack">' +
            frames.slice().reverse().map((fr, idx) =>
              '<div class="comp-dbg-frame-row' + (idx === 0 ? ' active' : '') + '">' +
                '<span class="comp-dbg-fidx">#' + fr.d + '</span>' +
                '<span class="comp-dbg-fname">' + esc(fr.f) + '()</span>' +
                '<span class="comp-dbg-floc">' + esc(session.file) + ':' + fr.l + '</span>' +
              '</div>'
            ).join('') +
          '</div>' +
        '</div>';

      // Execution Steps Trace Log (windowed ±25 around active step so DOM stays <1ms)
      const winStart = Math.max(0, at - 25);
      const winEnd = Math.min(all.length, winStart + 50);
      const timelineRows = all.slice(winStart, winEnd).map((st, offset) => {
        const idx = winStart + offset;
        const isCurrent = !done && idx === at;
        const isPast = done || idx < at;
        const lineTxt = (codeLines[st.l - 1] || '').trim();
        const varSummary = (st.v || []).slice(0, 3).map(([n, v]) => n + '=' + valText(v)).join(', ');
        return '<button type="button" class="comp-dbg-step-row' + (isCurrent ? ' active' : isPast ? ' past' : '') + '" data-dbg-step="' + idx + '" title="Jump to step #' + (idx + 1) + '">' +
          '<span class="comp-dbg-snum">#' + (idx + 1) + '</span>' +
          '<span class="comp-dbg-sln">L' + String(st.l).padStart(2, '0') + '</span>' +
          '<span class="comp-dbg-sfn">' + esc(st.f) + '()</span>' +
          '<span class="comp-dbg-scode">' + esc(lineTxt) + '</span>' +
          (varSummary ? '<span class="comp-dbg-svar">' + esc(varSummary) + '</span>' : '') +
        '</button>';
      }).join('');

      const timelineHtml =
        '<div class="comp-dbg-card comp-dbg-steps-card">' +
          '<div class="comp-dbg-sec-head"><span>⌖ Execution Steps Trace</span><span class="comp-dbg-cnt">' +
            (all.length > 50 ? 'steps ' + (winStart + 1) + '–' + winEnd + ' of ' + all.length : all.length + ' total · click to jump') +
          '</span></div>' +
          '<div class="comp-dbg-steplist">' + timelineRows + '</div>' +
        '</div>';

      // Program Output Console
      const output = done ? result.output : outputUpTo(result, step.o);
      let note = '';
      if (done && result.truncated) note = 'Recording stopped after ' + all.length + ' steps (step or time limit).';
      const consoleHtml =
        '<div class="comp-dbg-card comp-dbg-console-card">' +
          '<div class="comp-dbg-sec-head"><span>&gt;_ Console Output</span><span class="comp-dbg-cnt">' + (done ? 'final' : 'up to step ' + (at + 1)) + '</span></div>' +
          '<pre class="comp-dbg-out">' +
            (output ? esc(output) : '<span class="comp-dbg-none">(no stdout printed yet)</span>') +
            (done && result.error ? '\n<span class="comp-dbg-error">' + esc(result.error) + '</span>' : '') +
          '</pre>' +
          (note ? '<div class="comp-line-mute">' + esc(note) + '</div>' : '') +
        '</div>';

      return '<div class="comp-dbg-inspector">' +
        skipNotice +
        summaryHtml +
        loopHtml +
        retHtml +
        varsHtml +
        objectsHtml +
        stackHtml +
        timelineHtml +
        consoleHtml +
      '</div>';
    }

    const outputUpTo = (result, length) => (result.codePoints
      ? Array.from(result.output).slice(0, length).join('')
      : result.output.slice(0, length));

    function show() {
      const { result } = session;
      const all = steps();
      const done = session.at >= all.length;
      const step = done ? null : all[session.at];

      outEl.innerHTML = renderInspector();
      const stream = outEl.querySelector('.comp-dbg-out');
      if (stream) stream.scrollTop = stream.scrollHeight;
      const stepListEl = outEl.querySelector('.comp-dbg-steplist');
      const activeStepRow = outEl.querySelector('.comp-dbg-step-row.active');
      if (stepListEl && activeStepRow) {
        const top = activeStepRow.offsetTop - stepListEl.offsetTop;
        if (top < stepListEl.scrollTop || top + activeStepRow.offsetHeight > stepListEl.scrollTop + stepListEl.clientHeight) {
          stepListEl.scrollTop = Math.max(0, top - stepListEl.clientHeight / 2);
        }
      }

      countEl.textContent = (done ? '✓ ' : autoPlayTimer ? '▶ ' : '⏸ ') +
        (done ? 'Done' : 'L' + String(step.l).padStart(2, '0')) +
        ' · ' + (done ? all.length : session.at + 1) + '/' + all.length +
        (bpsSkipped ? ' · ✕ BPs' : '');
      countEl.title = (done ? 'Program finished' : 'Step ' + (session.at + 1) + ' of ' + all.length) + ' · ' + result.engine;

      const atDepthZero = done || !step || step.d === 0;
      bar.querySelectorAll('button').forEach((b) => {
        const id = b.dataset.dbg;
        if (id === 'out') b.disabled = done || atDepthZero;
        else if (/^(playPause|continue|over|into)$/.test(id)) b.disabled = done;
        else b.disabled = false;
      });

      if (done) ctx.setStatus(result.error ? '✕ Error' : '✓ Finished', result.error ? 'err' : 'ok');
      else if (autoPlayTimer) ctx.setStatus('▶ Line ' + step.l, 'busy');
      else ctx.setStatus('⏸ Line ' + step.l + (bpsSkipped ? ' · BPs Skipped' : ''), 'busy');

      ctx.applyDiagnostics(done && result.error && result.errorLine ? [{ line: result.errorLine, message: result.error.trim().split('\n')[0] }] : []);
      paint();
      reveal(done ? 0 : step.l);
    }

    function reveal(line) {
      const row = highlightEl.children[line - 1];
      if (!line || !row) return;
      const top = row.offsetTop;
      if (top < codeEl.scrollTop + 8 || top + row.offsetHeight > codeEl.scrollTop + codeEl.clientHeight - 8) {
        codeEl.scrollTop = Math.max(0, top - codeEl.clientHeight / 3);
      }
    }

    function paint() {
      const set = breakpoints.get(fileKey()) || new Set();
      const current = session && session.at < steps().length ? steps()[session.at].l : 0;
      Array.from(gutterEl.children).forEach((cell, i) => {
        const lineNum = i + 1;
        const hasBp = set.has(lineNum);
        cell.classList.toggle('bp', hasBp);
        cell.classList.toggle('dbg', current === lineNum);
        cell.title = hasBp
          ? (bpsSkipped ? 'Breakpoint on line ' + lineNum + ' (SKIPPED/DISABLED — click to remove)' : 'Remove breakpoint on line ' + lineNum + ' (F9)')
          : 'Add breakpoint on line ' + lineNum + ' (F9)';
      });
      Array.from(highlightEl.children).forEach((row, i) => {
        const lineNum = i + 1;
        row.classList.toggle('dbg', current === lineNum);
        row.classList.toggle('bp-line', set.has(lineNum));
      });
      editorPane.classList.toggle('bps-skipped', bpsSkipped);
      updateMainDebugButton();
    }

    /* ---------- session ---------- */

    function setButton(state) {
      button.classList.toggle('active', Boolean(state));
      button.classList.toggle('busy', state === 'busy');
      button.setAttribute('aria-pressed', String(Boolean(state)));
      const lbl = button.querySelector('.comp-lbl');
      if (lbl) lbl.textContent = state === 'busy' ? 'Debugging…' : state ? 'Debugging' : 'Debug';
    }

    async function start() {
      if (session || loading) { stop(); return; }
      const code = codeEl.value;
      if (!code.trim()) return;
      if (!window.DebugTracers) return;
      const lang = ctx.getLang();
      const id = ++lastId;
      loading = id;
      transientNote = '';
      pendingAction = '';
      const startedAt = Date.now();
      const current = () => loading === id && codeEl.value === code && ctx.getLang() === lang;
      ctx.onStart();
      applyMuteState();
      updatePlayPauseBtn();
      setButton('busy');
      bar.hidden = false;
      ctx.modal.classList.add('debugging');
      // Keep all control icons crisp and clickable while recording; any click queues cleanly.
      bar.querySelectorAll('button').forEach((b) => {
        b.disabled = false;
        b.classList.remove('queued');
      });

      const guideHtml =
        '<div class="comp-dbg-card comp-dbg-guide">' +
          '<div class="comp-dbg-sec-head"><span>ℹ Debugger Controls</span></div>' +
          '<ul class="comp-dbg-guide-list">' +
            '<li><b>▶ / ⏸</b>: Resume auto-step or Pause on current line.</li>' +
            '<li><b>▶● (F8)</b>: Jump to next active breakpoint · <b>↷ (F10)</b>: Next line (Step Over).</li>' +
            '<li><b>↓ / ↑</b>: Step Into (F11) / Step Out (Shift+F11) · <b>⊘</b>: Skip breakpoints (O with cross) · <b>■</b>: Stop.</li>' +
          '</ul>' +
        '</div>';

      let lastMsg = 'Recording your program…';
      const renderLoading = () => {
        if (!current()) return;
        const sec = Math.floor((Date.now() - startedAt) / 1000);
        const tick = sec > 0 ? ' (' + sec + 's)' : '';
        countEl.textContent = '⏳' + tick;
        countEl.title = 'Compiling and recording execution trace';
        ctx.setStatus('◌ Debugger…' + tick, 'busy');
        outEl.innerHTML =
          '<div class="comp-loading"><span class="comp-spinner" aria-hidden="true"></span><span>' + esc(lastMsg + tick) + '</span></div>' +
          guideHtml;
      };
      const wait = (message) => {
        lastMsg = message;
        renderLoading();
      };
      const stdin = ctx.getStdin();
      const verId = ctx.getVerId();
      const cacheKey = lang + '\0' + verId + '\0' + code + '\0' + stdin;
      const cached = traceCache.get(cacheKey);
      let result = null;
      let failure = null;

      if (cached) {
        stopLoadTimer();
        loading = 0;
        result = cached;
      } else {
        wait('Recording your program…');
        stopLoadTimer();
        loadTimer = setInterval(renderLoading, 1000);
        try {
          result = await window.DebugTracers.trace(lang, {
            code, stdin, verId, wandbox: ctx.getWandbox(), deps: ctx.deps, onStatus: wait
          });
        } catch (err) {
          failure = err;
        }
        stopLoadTimer();
        if (loading !== id) return;
        if (!current()) { cancel(); return; }
        loading = 0;
        if (!failure && result && !result.compileError && result.steps && result.steps.length) {
          if (traceCache.size >= 10) traceCache.delete(traceCache.keys().next().value);
          traceCache.set(cacheKey, result);
        }
      }

      if (failure || result.compileError || !result.steps.length) {
        end();
        const reason = String((failure && failure.message) || failure);
        const busyServer = failure && /HTTP (429|5\d\d)/.test(reason);
        const text = busyServer ? 'The compile server did not answer (' + reason + '). Press Debug to try again.'
          : failure ? 'Could not debug: ' + reason : result.compileError || result.error || 'There are no lines to step through.';
        outEl.innerHTML = '<pre class="comp-dbg-out"><span class="comp-dbg-error">' + esc(text) + '</span></pre>';
        ctx.setStatus(failure ? '✕ Debugger failed' : result.compileError ? '✕ Compile Error' : '✕ Error', 'err');
        ctx.applyDiagnostics(result && result.errorLine ? [{ line: result.errorLine, message: text.trim().split('\n')[0] }] : []);
        return;
      }

      session = { code, lines: code.split('\n'), lang, file: ctx.getFile(), result, at: 0 };
      const active = activeMarks();
      if (bpsSkipped) {
        session.at = result.steps.length;
      } else if (active.size && !active.has(result.steps[0].l)) {
        const first = find(0, (s) => active.has(s.l));
        if (first < result.steps.length) session.at = first;
      }
      applyMuteState();
      updatePlayPauseBtn();
      setButton('on');
      bar.hidden = false;
      ctx.modal.classList.add('debugging');
      bar.querySelectorAll('.comp-dbg-btn').forEach((b) => b.classList.remove('queued'));
      show();
      if (pendingAction) {
        const queued = pendingAction;
        pendingAction = '';
        move(queued);
      }
    }

    function end() {
      stopLoadTimer();
      stopAutoPlay();
      loading = 0;
      session = null;
      pendingAction = '';
      transientNote = '';
      bar.hidden = true;
      ctx.modal.classList.remove('debugging');
      setButton(null);
      paint();
    }

    function cancel() {
      end();
      outEl.innerHTML = '<span class="comp-line-mute">Debugging cancelled.</span>';
      ctx.setStatus('● Ready', '');
    }

    function plainOutput(text, error) {
      outEl.innerHTML = '<pre class="comp-dbg-out">' + esc(text) + (error ? '<span class="comp-dbg-error">' + esc(error) + '</span>' : '') + '</pre>' +
        (!text && !error ? '<span class="comp-line-mute">No output.</span>' : '');
    }

    function stop() {
      if (loading) { cancel(); return; }
      if (!session) return;
      const { result, at } = session;
      const done = at >= result.steps.length;
      const text = done ? result.output : outputUpTo(result, result.steps[at].o);
      end();
      plainOutput(text, done ? result.error : '');
      ctx.setStatus('● Ready', '');
    }

    function sync() {
      followEdits();
      if (session && (codeEl.value !== session.code || ctx.getLang() !== session.lang || ctx.getFile() !== session.file)) stop();
      else if (loading && seenText.size && button.dataset.key !== fileKey()) cancel();
      paint();
    }

    button.addEventListener('click', () => {
      button.dataset.key = fileKey();
      start();
    });
    bar.addEventListener('mousedown', (e) => {
      if (e.target.closest('[data-dbg]')) e.preventDefault();
    });
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-dbg]');
      if (b) move(b.dataset.dbg);
    });
    outEl.addEventListener('click', (e) => {
      if (!session) return;
      const stepBtn = e.target.closest('[data-dbg-step]');
      if (!stepBtn) return;
      const idx = Number(stepBtn.dataset.dbgStep);
      if (Number.isInteger(idx) && idx >= 0 && idx < steps().length) {
        stopAutoPlay();
        transientNote = 'Jumped to Step #' + (idx + 1);
        session.at = idx;
        show();
      }
    });

    function key(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return false;
      if (e.key === 'F9') { toggle(codeEl.value.slice(0, codeEl.selectionStart).split('\n').length); return true; }
      if (e.key === 'F8') { if (session) move('continue'); else if (!loading) button.click(); return true; }
      if (!session && !loading) return false;
      if (e.key === 'Escape') { stop(); return true; }
      if (!session) return false;
      if (e.key === 'F10') { move(e.shiftKey ? 'back' : 'over'); return true; }
      if (e.key === 'F11') { move(e.shiftKey ? 'out' : 'into'); return true; }
      return false;
    }

    applyMuteState();
    updatePlayPauseBtn();
    paint();
    return { key, sync, stop: () => stop(), busy: () => Boolean(session || loading) };
  }

  window.CompilerDebugger = { create };
})();
