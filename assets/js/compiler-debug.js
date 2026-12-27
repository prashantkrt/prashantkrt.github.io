/* Debugger controls for the Live Compiler: breakpoints, stepping and variables.
 * The recording comes from debug-tracers.js; this file moves through it. */
(function () {
  'use strict';

  const svg = (body) => '<svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + body + '</svg>';
  const DOT = '<circle cx="8" cy="12.8" r="1.6" fill="currentColor" stroke="none"/>';
  const BUTTONS = [
    ['continue', 'Jump to next breakpoint (F8)', svg('<path d="M2 3.5 8.5 8 2 12.5z" fill="currentColor"/><circle cx="12.6" cy="8" r="2.6" fill="#ff5c72" stroke="none"/>')],
    ['over', 'Next line (F10)', svg('<path d="M2.6 8.2a5.5 5.5 0 0 1 10.6-1.6"/><path d="M13.6 2.8v4h-4"/>' + DOT)],
    ['into', 'Step into (F11)', svg('<path d="M8 1.6v7.6"/><path d="M5 6.4 8 9.4l3-3"/>' + DOT)],
    ['out', 'Step out (Shift+F11)', svg('<path d="M8 9.4V1.8"/><path d="M5 4.8 8 1.8l3 3"/>' + DOT)],
    ['back', 'Previous step (Shift+F10)', svg('<path d="M6 3.5 2.5 7 6 10.5"/><path d="M2.8 7h6.4a4 4 0 0 1 4 4v1.8"/>')],
    ['skip', 'Skip debugging: run to the end', svg('<path d="M2 4l4.5 4L2 12zM7.5 4 12 8l-4.5 4z" fill="currentColor"/><path d="M14 3.8v8.4"/>')],
    ['stop', 'Stop debugging (Esc)', svg('<rect x="3.5" y="3.5" width="9" height="9" rx="1.5" fill="currentColor"/>')]
  ];

  function create(ctx) {
    const { codeEl, gutterEl, highlightEl, outEl, button, esc } = ctx;
    const breakpoints = new Map(); // "lang/file" -> Set of line numbers
    const seenText = new Map(); // "lang/file" -> text the breakpoint numbers refer to
    let session = null;
    let loading = 0; // id of the recording in progress
    let lastId = 0;

    const fileKey = () => ctx.getLang() + '/' + ctx.getFile();
    const marks = () => {
      const key = fileKey();
      if (!breakpoints.has(key)) breakpoints.set(key, new Set());
      return breakpoints.get(key);
    };

    const bar = document.createElement('div');
    bar.className = 'comp-debugbar';
    bar.setAttribute('role', 'toolbar');
    bar.setAttribute('aria-label', 'Debugger controls');
    bar.hidden = true;
    bar.innerHTML = BUTTONS.map(([id, title, art]) => '<button type="button" class="comp-dbg-btn dbg-' + id + '" data-dbg="' + id + '" title="' + title + '" aria-label="' + title + '">' + art + '</button>').join('') +
      '<span class="comp-dbg-count" aria-live="polite"></span>';
    const wrap = ctx.editorPane.querySelector('.comp-editor-wrap');
    ctx.editorPane.insertBefore(bar, wrap);
    const countEl = bar.querySelector('.comp-dbg-count');

    /* ---------- breakpoints ---------- */

    // Keeps breakpoints on their lines when lines are added or removed above them.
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
      const set = marks();
      if (set.has(line)) set.delete(line);
      else set.add(line);
      paint();
    }

    gutterEl.addEventListener('mousedown', (e) => {
      const cell = e.target.closest('.comp-g-ln');
      if (!cell) return;
      e.preventDefault();
      toggle(Array.prototype.indexOf.call(gutterEl.children, cell) + 1);
    });

    /* ---------- moving through the recording ---------- */

    const steps = () => session.result.steps;

    // False when this step is only the return to a line that was still running.
    function arrives(j) {
      const all = steps();
      const s = all[j];
      let k = j - 1;
      while (k >= 0 && all[k].d > s.d) k--;
      if (k < 0 || k === j - 1) return true;
      return !(all[k].d === s.d && all[k].l === s.l && all[k].f === s.f);
    }

    function find(from, test) {
      const all = steps();
      for (let j = from + 1; j < all.length; j++) if (test(all[j], j)) return j;
      return all.length;
    }

    function move(kind) {
      if (!session) return;
      if (kind === 'stop') { stop(); return; }
      if (kind === 'skip') { skip(); return; }
      const all = steps();
      const i = session.at;
      const here = all[Math.min(i, all.length - 1)];
      if (kind === 'back') session.at = Math.max(0, i - 1);
      else if (i >= all.length) return;
      else if (kind === 'into') session.at = i + 1;
      else if (kind === 'over') session.at = find(i, (s, j) => s.d <= here.d && arrives(j));
      else if (kind === 'out') session.at = find(i, (s) => s.d < here.d);
      else session.at = find(i, (s, j) => marks().has(s.l) && arrives(j));
      show();
    }

    /* ---------- drawing ---------- */

    const outputUpTo = (result, length) => (result.codePoints
      ? Array.from(result.output).slice(0, length).join('')
      : result.output.slice(0, length));

    function varsHtml() {
      const all = steps();
      const at = Math.min(session.at, all.length - 1);
      const step = all[at];
      let previous = null;
      for (let k = at - 1; k >= 0; k--) {
        if (all[k].d < step.d) break;
        if (all[k].d === step.d && all[k].f === step.f) { previous = new Map(all[k].v); break; }
      }
      const rows = step.v.map(([name, value]) => {
        const changed = previous && previous.get(name) !== value;
        return '<div class="comp-dbg-var' + (changed ? ' changed' : '') + '"><span class="comp-dbg-name">' + esc(name) + '</span><span class="comp-dbg-value">' + esc(value) + '</span></div>';
      }).join('');
      return '<div class="comp-dbg-frame" title="Function and call depth">ƒ ' + esc(step.f) + (step.d ? ' <span>· depth ' + step.d + '</span>' : '') + '</div>' +
        (rows || '<div class="comp-dbg-none" title="No variables yet">—</div>');
    }

    function show() {
      const { result } = session;
      const all = steps();
      const done = session.at >= all.length;
      const step = done ? null : all[session.at];
      const output = done ? result.output : outputUpTo(result, step.o);
      let note = '';
      if (done && result.truncated) note = 'Recording stopped after ' + all.length + ' steps (step or time limit).';
      outEl.innerHTML = '<div class="comp-dbg-vars">' + varsHtml() + '</div>' +
        '<pre class="comp-dbg-out">' + esc(output) + (done && result.error ? '<span class="comp-dbg-error">' + esc(result.error) + '</span>' : '') + '</pre>' +
        (note ? '<div class="comp-line-mute">' + esc(note) + '</div>' : '');
      const stream = outEl.querySelector('.comp-dbg-out');
      stream.scrollTop = stream.scrollHeight;

      countEl.textContent = (done ? all.length : session.at + 1) + '/' + all.length;
      countEl.title = (done ? 'Program finished' : 'Step ' + (session.at + 1) + ' of ' + all.length) + ' · ' + result.engine;
      bar.querySelectorAll('button').forEach((b) => {
        const id = b.dataset.dbg;
        b.disabled = id === 'back' ? session.at === 0 : /^(continue|over|into|out)$/.test(id) && done;
      });
      if (done) ctx.setStatus(result.error ? '✕ Error' : '✓ Finished', result.error ? 'err' : 'ok');
      else ctx.setStatus('⏸ Line ' + step.l, 'busy');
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

    // The editor redraws its lines often, so the markers are reapplied after each redraw.
    function paint() {
      const set = breakpoints.get(fileKey()) || new Set();
      const current = session && session.at < steps().length ? steps()[session.at].l : 0;
      Array.from(gutterEl.children).forEach((cell, i) => {
        cell.classList.toggle('bp', set.has(i + 1));
        cell.classList.toggle('dbg', current === i + 1);
        cell.title = (set.has(i + 1) ? 'Remove' : 'Add') + ' breakpoint (F9)';
      });
      Array.from(highlightEl.children).forEach((row, i) => row.classList.toggle('dbg', current === i + 1));
    }

    /* ---------- session ---------- */

    function setButton(state) {
      button.classList.toggle('active', Boolean(state));
      button.classList.toggle('busy', state === 'busy');
      button.setAttribute('aria-pressed', String(Boolean(state)));
    }

    async function start() {
      if (session || loading) { stop(); return; }
      const code = codeEl.value;
      if (!code.trim()) return;
      if (!window.DebugTracers) return;
      const lang = ctx.getLang();
      const id = ++lastId;
      loading = id;
      const current = () => loading === id && codeEl.value === code && ctx.getLang() === lang;
      ctx.onStart();
      setButton('busy');
      const wait = (message) => {
        if (!current()) return;
        ctx.setStatus('◌ Debugger…', 'busy');
        outEl.innerHTML = '<div class="comp-loading"><span class="comp-spinner" aria-hidden="true"></span><span>' + esc(message) + '</span></div>';
      };
      wait('Recording your program…');
      let result = null;
      let failure = null;
      try {
        result = await window.DebugTracers.trace(lang, {
          code, stdin: ctx.getStdin(), verId: ctx.getVerId(), wandbox: ctx.getWandbox(), deps: ctx.deps, onStatus: wait
        });
      } catch (err) {
        failure = err;
      }
      if (loading !== id) return;
      if (!current()) { cancel(); return; }
      loading = 0;

      if (failure || result.compileError || !result.steps.length) {
        setButton(null);
        const reason = String((failure && failure.message) || failure);
        const busyServer = failure && /HTTP (429|5\d\d)/.test(reason);
        const text = busyServer ? 'The compile server did not answer (' + reason + '). Press Debug to try again.'
          : failure ? 'Could not debug: ' + reason : result.compileError || result.error || 'There are no lines to step through.';
        outEl.innerHTML = '<pre class="comp-dbg-out"><span class="comp-dbg-error">' + esc(text) + '</span></pre>';
        ctx.setStatus(failure ? '✕ Debugger failed' : result.compileError ? '✕ Compile Error' : '✕ Error', 'err');
        ctx.applyDiagnostics(result && result.errorLine ? [{ line: result.errorLine, message: text.trim().split('\n')[0] }] : []);
        return;
      }
      session = { code, lang, file: ctx.getFile(), result, at: 0 };
      // With breakpoints set, run up to the first one.
      const set = marks();
      if (set.size && !set.has(result.steps[0].l)) {
        const first = find(0, (s) => set.has(s.l));
        if (first < result.steps.length) session.at = first;
      }
      setButton('on');
      bar.hidden = false;
      ctx.modal.classList.add('debugging');
      show();
    }

    function end() {
      loading = 0;
      session = null;
      bar.hidden = true;
      ctx.modal.classList.remove('debugging');
      setButton(null);
      paint();
    }

    // Recording was abandoned before anything could be shown.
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

    function skip() {
      const { result } = session;
      end();
      plainOutput(result.output + (result.truncated ? '\n(output recording stopped at the step or time limit)\n' : ''), result.error);
      ctx.setStatus(result.error ? '✕ Error' : '✓ Finished', result.error ? 'err' : 'ok');
      ctx.applyDiagnostics(result.error && result.errorLine ? [{ line: result.errorLine, message: result.error.trim().split('\n')[0] }] : []);
    }

    // Called after every editor redraw: editing or switching files ends the session.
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
    bar.addEventListener('click', (e) => {
      const b = e.target.closest('[data-dbg]');
      if (b) move(b.dataset.dbg);
    });

    // Returns true when the key was a debugger shortcut.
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

    return { key, sync, stop: () => stop(), busy: () => Boolean(session || loading) };
  }

  window.CompilerDebugger = { create };
})();
