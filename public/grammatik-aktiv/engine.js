/* Grammatik aktiv B2 — Übungs-Engine.
   Aufgabentypen nach dem Vorbild der H5P-Interaktionstypen:
     blanks     ≙ H5P.Blanks         (Lückentext, Eingabe)
     dragtext   ≙ H5P.DragText       (Wörter in die Lücken ziehen/tippen)
     choice     ≙ H5P.MultiChoice    (Einfach-/Mehrfachauswahl)
     mark       ≙ H5P.MarkTheWords   (Wörter im Satz markieren)
     order      ≙ H5P.DragQuestion   (Satzglieder in die richtige Reihenfolge)
     match      ≙ H5P.ImagePair      (Paare bilden)
     transform  ≙ freie Umformung    (Satz umformen, Eingabe + Musterlösung)
     cards      ≙ H5P.Dialogcards    (Wortschatzkarten, „weiß ich / nochmal“)
   Der Fortschritt bleibt im Browser des jeweiligen Geräts (localStorage).
   Kein Build, keine Abhängigkeiten — läuft auch offline aus dem Ordner. */
(function () {
  'use strict';

  var GA = {};
  window.GA = GA;

  /* ── Werkzeuge ─────────────────────────────────────────────── */
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c];
    });
  }
  // Begrenztes Markup: **wichtig**, _kursiv_, `code`.
  // In Aufgabentexten wird **…** fett, in den Regeltabellen gelb hervorgehoben.
  function markup(s, strong) {
    return esc(s)
      .replace(/\*\*([^*]+)\*\*/g, strong)
      .replace(/_([^_]+)_/g, '<i>$1</i>')
      .replace(/`([^`]+)`/g, '<code class="k">$1</code>');
  }
  function rich(s) { return markup(s, '<b>$1</b>'); }
  function richHL(s) { return markup(s, '<em class="hl">$1</em>'); }
  function el(tag, cls, html) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (html != null) n.innerHTML = html;
    return n;
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function uniq(a) {
    var seen = {}, out = [];
    a.forEach(function (x) { var k = x.toLowerCase(); if (!seen[k]) { seen[k] = 1; out.push(x); } });
    return out;
  }

  /* Antwortvergleich: Groß-/Kleinschreibung, Mehrfachleerzeichen, Satzzeichen
     und ae/oe/ue/ss werden verziehen — Endungen und Wortstellung nicht. */
  function norm(s) {
    return String(s == null ? '' : s)
      .replace(/[\u2018\u2019\u2032\u00b4`]/g, "'")
      .replace(/[\u201c\u201d\u201e]/g, '"')
      .replace(/[\u2013\u2014]/g, '-')
      .toLowerCase()
      .replace(/[.,;:!?]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }
  function fold(s) {
    return norm(s).replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');
  }
  function same(given, accepted) {
    var g = norm(given), gf = fold(given);
    if (!g) return false;
    for (var i = 0; i < accepted.length; i++) {
      var a = accepted[i];
      if (g === norm(a) || gf === fold(a)) return true;
    }
    return false;
  }

  /* „Wenn ich Zeit *hätte|haette:haben*, …“ → Teile + Lücken */
  function parseGaps(text) {
    var parts = [], gaps = [], re = /\*([^*]+)\*/g, last = 0, m;
    while ((m = re.exec(text)) !== null) {
      if (m.index > last) parts.push({ t: 'text', v: text.slice(last, m.index) });
      var body = m[1], tip = '';
      var ci = body.indexOf(':');
      if (ci > -1) { tip = body.slice(ci + 1).trim(); body = body.slice(0, ci); }
      var alts = body.split('|').map(function (x) { return x.trim(); }).filter(Boolean);
      var g = { t: 'gap', answers: alts, tip: tip, i: gaps.length };
      gaps.push(g); parts.push(g);
      last = m.index + m[0].length;
    }
    if (last < text.length) parts.push({ t: 'text', v: text.slice(last) });
    return { parts: parts, gaps: gaps };
  }

  /* ── Fortschritt pro Gerät ─────────────────────────────────── */
  var KEY = 'ga:v1:';
  var Store = {
    topic: '',
    data: { sets: {}, cards: {} },
    load: function (id) {
      this.topic = id;
      try {
        var raw = localStorage.getItem(KEY + id);
        if (raw) this.data = JSON.parse(raw);
      } catch (e) { /* privater Modus o. Ä. */ }
      if (!this.data.sets) this.data.sets = {};
      if (!this.data.cards) this.data.cards = {};
    },
    save: function () {
      try { localStorage.setItem(KEY + this.topic, JSON.stringify(this.data)); } catch (e) {}
    },
    mark: function (setId, idx, ok) {
      var s = this.data.sets[setId] || (this.data.sets[setId] = {});
      s[idx] = ok ? 1 : 0;
      this.save();
    },
    get: function (setId, idx) {
      var s = this.data.sets[setId];
      return s && s[idx] != null ? s[idx] : null;
    },
    card: function (setId, idx, known) {
      var c = this.data.cards[setId] || (this.data.cards[setId] = {});
      c[idx] = known ? 1 : 0;
      this.save();
    },
    cardState: function (setId, idx) {
      var c = this.data.cards[setId];
      return c && c[idx] != null ? c[idx] : null;
    },
    reset: function () {
      this.data = { sets: {}, cards: {} };
      this.save();
    }
  };

  /* ── Aufgabenblock: Gerüst, Zählung, Knöpfe ────────────────── */
  var TYPE_LABEL = {
    blanks: 'Lückentext', dragtext: 'Drag the Words', choice: 'Multiple Choice',
    mark: 'Mark the Words', order: 'Satzbau', match: 'Zuordnung',
    transform: 'Umformung', cards: 'Wortschatzkarten'
  };

  function Block(set, host) {
    this.set = set;
    this.id = set.id;
    this.items = set.items || [];
    this.state = [];            // null | true | false je Aufgabe
    this.host = host;
    this.node = el('section', 'set');
    this.node.id = set.id;
    this.build();
  }

  Block.prototype.build = function () {
    var self = this, set = this.set;
    var head = el('div', 'sh');
    head.appendChild(el('h2', null, esc(set.title)));
    head.appendChild(el('span', 'type', esc(TYPE_LABEL[set.type] || set.type)));
    this.scoreEl = el('span', 'score');
    head.appendChild(this.scoreEl);
    this.node.appendChild(head);
    if (set.task) this.node.appendChild(el('p', 'task', rich(set.task)));

    var bar = el('div', 'bar'); this.barEl = el('i'); bar.appendChild(this.barEl);
    this.node.appendChild(bar);

    this.body = el('div', 'body');
    this.node.appendChild(this.body);

    if (set.type === 'cards') {
      this.renderCards();
    } else {
      this.items.forEach(function (item, i) {
        var saved = Store.get(self.id, i);
        self.state[i] = saved == null ? null : !!saved;
        self.body.appendChild(self.renderItem(item, i));
      });
      var act = el('div', 'actions');
      var all = el('button', 'btn primary', 'Alles prüfen');
      all.onclick = function () { self.checkAll(); };
      var sol = el('button', 'btn ghost', 'Lösungen zeigen');
      sol.onclick = function () { self.showAll(); };
      var again = el('button', 'btn ghost', 'Nochmal');
      again.onclick = function () { self.again(); };
      act.appendChild(all); act.appendChild(sol); act.appendChild(again);
      this.node.appendChild(act);
    }
    this.refresh();
  };

  Block.prototype.refresh = function () {
    var done = 0, ok = 0;
    for (var i = 0; i < this.state.length; i++) {
      if (this.state[i] != null) { done++; if (this.state[i]) ok++; }
    }
    this.doneCount = done; this.okCount = ok;
    if (this.set.type !== 'cards') {
      this.scoreEl.textContent = ok + ' / ' + this.items.length;
      this.barEl.style.width = (this.items.length ? (ok / this.items.length) * 100 : 0) + '%';
    }
    if (this.host) this.host.refresh();
  };

  Block.prototype.setItemState = function (i, ok) {
    this.state[i] = ok;
    Store.mark(this.id, i, ok);
    this.refresh();
  };

  // Rückmeldung unter der Aufgabe
  function feedback(item, extra) {
    var fb = el('div', 'fb');
    if (item.sol) fb.appendChild(el('div', 'sol', rich(item.sol)));
    else if (extra) fb.appendChild(el('div', 'sol', rich(extra)));
    if (item.why) fb.appendChild(el('div', 'why', rich(item.why)));
    return fb;
  }

  Block.prototype.renderItem = function (item, i) {
    var fn = this['r_' + this.set.type];
    var wrap = el('div', 'item');
    wrap.appendChild(el('span', 'num', (i + 1) + '.'));
    fn.call(this, wrap, item, i);
    if (this.state[i] != null) wrap.classList.add(this.state[i] ? 'ok' : 'no');
    return wrap;
  };

  /* ── 1. Lückentext ─────────────────────────────────────────── */
  Block.prototype.r_blanks = function (wrap, item, i) {
    var self = this;
    var p = parseGaps(item.t);
    var line = el('div', 'sent');
    var inputs = [];
    p.parts.forEach(function (part) {
      if (part.t === 'text') { line.appendChild(document.createTextNode(part.v)); return; }
      var inp = el('input', 'gap');
      inp.type = 'text'; inp.autocapitalize = 'off'; inp.autocomplete = 'off'; inp.spellcheck = false;
      inp.setAttribute('aria-label', 'Lücke ' + (part.i + 1));
      inp.size = Math.max(6, part.answers[0].length + 1);
      if (part.tip) inp.title = part.tip;
      inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); check(); } };
      inputs.push({ inp: inp, gap: part });
      line.appendChild(inp);
      if (part.tip) line.appendChild(el('span', 'tip', ' (' + esc(part.tip) + ')'));
    });
    wrap.appendChild(line);
    if (item.cue) wrap.appendChild(el('div', 'cue', rich(item.cue)));

    var model = p.gaps.map(function (g) { return g.answers[0]; }).join(' · ');
    var fb = feedback(item, 'Lösung: ' + model);
    wrap.appendChild(fb);

    var act = el('div', 'actions');
    var b1 = el('button', 'btn', 'Prüfen');
    var b2 = el('button', 'btn ghost', 'Lösung');
    act.appendChild(b1); act.appendChild(b2);
    wrap.appendChild(act);

    function check() {
      var allOk = true;
      inputs.forEach(function (x) {
        var ok = same(x.inp.value, x.gap.answers);
        x.inp.classList.remove('ok', 'no');
        x.inp.classList.add(ok ? 'ok' : 'no');
        if (!ok) allOk = false;
      });
      wrap.classList.remove('ok', 'no');
      wrap.classList.add(allOk ? 'ok' : 'no');
      self.setItemState(i, allOk);
    }
    function reveal() {
      inputs.forEach(function (x) {
        x.inp.value = x.gap.answers[0];
        x.inp.classList.remove('no'); x.inp.classList.add('ok');
      });
      wrap.classList.remove('ok'); wrap.classList.add('no');
      self.setItemState(i, false);
    }
    b1.onclick = check; b2.onclick = reveal;
    wrap._check = check; wrap._reveal = reveal;
    wrap._clear = function () {
      inputs.forEach(function (x) { x.inp.value = ''; x.inp.classList.remove('ok', 'no'); });
      wrap.classList.remove('ok', 'no');
    };
  };

  /* ── 2. Drag the Words ─────────────────────────────────────── */
  Block.prototype.r_dragtext = function (wrap, item, i) {
    var self = this;
    var p = parseGaps(item.t);
    var line = el('div', 'sent');
    var drops = [];
    p.parts.forEach(function (part) {
      if (part.t === 'text') { line.appendChild(document.createTextNode(part.v)); return; }
      var d = el('span', 'drop empty', '____');
      d.tabIndex = 0;
      d.dataset.gap = part.i;
      d._gap = part; d._val = null;
      drops.push(d);
      line.appendChild(d);
    });
    wrap.appendChild(line);
    if (item.cue) wrap.appendChild(el('div', 'cue', rich(item.cue)));

    var words = uniq(p.gaps.map(function (g) { return g.answers[0]; }).concat(item.pool || []));
    var pool = el('div', 'pool');
    shuffle(words).forEach(function (w) {
      var c = el('span', 'chip', esc(w));
      c.draggable = true; c.tabIndex = 0; c._word = w;
      c.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', w); sel = c; });
      c.onclick = function () { pick(c); };
      c.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(c); } };
      pool.appendChild(c);
    });
    wrap.appendChild(pool);

    var sel = null;
    function pick(c) {
      if (sel === c) { c.classList.remove('sel'); sel = null; return; }
      if (sel) sel.classList.remove('sel');
      sel = c; c.classList.add('sel');
      // erste freie Lücke automatisch füllen
      for (var k = 0; k < drops.length; k++) if (!drops[k]._val) { place(drops[k]); return; }
    }
    function place(d) {
      if (!sel) return;
      if (d._val) release(d);
      d._val = sel._word; d.textContent = sel._word;
      d.classList.remove('empty', 'ok', 'no');
      sel.remove(); sel = null;
    }
    function release(d) {
      if (!d._val) return;
      var c = el('span', 'chip', esc(d._val));
      c.draggable = true; c.tabIndex = 0; c._word = d._val;
      c.addEventListener('dragstart', function (e) { e.dataTransfer.setData('text/plain', c._word); sel = c; });
      c.onclick = function () { pick(c); };
      pool.appendChild(c);
      d._val = null; d.textContent = '____'; d.classList.add('empty');
      d.classList.remove('ok', 'no');
    }
    drops.forEach(function (d) {
      d.onclick = function () { if (sel) place(d); else release(d); };
      d.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); d.onclick(); } };
      d.addEventListener('dragover', function (e) { e.preventDefault(); d.classList.add('over'); });
      d.addEventListener('dragleave', function () { d.classList.remove('over'); });
      d.addEventListener('drop', function (e) {
        e.preventDefault(); d.classList.remove('over');
        if (sel) place(d);
      });
    });

    var model = p.gaps.map(function (g) { return g.answers[0]; }).join(' · ');
    wrap.appendChild(feedback(item, 'Lösung: ' + model));

    var act = el('div', 'actions');
    var b1 = el('button', 'btn', 'Prüfen');
    var b2 = el('button', 'btn ghost', 'Lösung');
    act.appendChild(b1); act.appendChild(b2); wrap.appendChild(act);

    function check() {
      var allOk = true;
      drops.forEach(function (d) {
        var ok = d._val && same(d._val, d._gap.answers);
        d.classList.remove('ok', 'no');
        d.classList.add(ok ? 'ok' : 'no');
        if (!ok) allOk = false;
      });
      wrap.classList.remove('ok', 'no');
      wrap.classList.add(allOk ? 'ok' : 'no');
      self.setItemState(i, allOk);
    }
    function reveal() {
      drops.forEach(function (d) {
        d._val = d._gap.answers[0]; d.textContent = d._val;
        d.classList.remove('empty', 'no'); d.classList.add('ok');
      });
      pool.innerHTML = '';
      wrap.classList.remove('ok'); wrap.classList.add('no');
      self.setItemState(i, false);
    }
    b1.onclick = check; b2.onclick = reveal;
    wrap._check = check; wrap._reveal = reveal;
  };

  /* ── 3. Multiple Choice ────────────────────────────────────── */
  Block.prototype.r_choice = function (wrap, item, i) {
    var self = this;
    wrap.appendChild(el('div', 'sent', rich(item.q)));
    if (item.cue) wrap.appendChild(el('div', 'cue', rich(item.cue)));
    var multi = Array.isArray(item.a);
    var rightSrc = multi ? item.a.slice() : [item.a];
    // Die Reihenfolge der Optionen wird gemischt: In den Daten steht die
    // richtige Antwort zuerst, auf dem Bildschirm soll sie wandern.
    var shown = item.shuffle === false
      ? item.o.map(function (t, k) { return { t: t, k: k }; })
      : shuffle(item.o.map(function (t, k) { return { t: t, k: k }; }));
    var right = [];
    shown.forEach(function (o, pos) { if (rightSrc.indexOf(o.k) > -1) right.push(pos); });
    var box = el('div', 'opts');
    var btns = [];
    shown.map(function (o) { return o.t; }).forEach(function (text, k) {
      var b = el('button', 'opt');
      b.type = 'button';
      b.setAttribute('aria-pressed', 'false');
      b.appendChild(el('span', 'k', String.fromCharCode(65 + k)));
      b.appendChild(el('span', null, rich(text)));
      b.onclick = function () {
        if (!multi) {
          btns.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); });
          b.setAttribute('aria-pressed', 'true');
          check();
        } else {
          b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
        }
      };
      btns.push(b); box.appendChild(b);
    });
    wrap.appendChild(box);
    var model = right.map(function (k) { return String.fromCharCode(65 + k) + ') ' + shown[k].t; }).join('; ');
    wrap.appendChild(feedback(item, 'Richtig: ' + model));

    if (multi) {
      var act = el('div', 'actions');
      var b1 = el('button', 'btn', 'Prüfen');
      b1.onclick = check; act.appendChild(b1); wrap.appendChild(act);
    }

    function check() {
      var chosen = [];
      btns.forEach(function (b, k) { if (b.getAttribute('aria-pressed') === 'true') chosen.push(k); });
      var allOk = chosen.length === right.length && chosen.every(function (k) { return right.indexOf(k) > -1; });
      btns.forEach(function (b, k) {
        b.classList.remove('ok', 'no');
        if (right.indexOf(k) > -1) b.classList.add('ok');
        else if (chosen.indexOf(k) > -1) b.classList.add('no');
      });
      wrap.classList.remove('ok', 'no');
      wrap.classList.add(allOk ? 'ok' : 'no');
      self.setItemState(i, allOk);
    }
    function reveal() {
      btns.forEach(function (b, k) {
        var r = right.indexOf(k) > -1;
        b.setAttribute('aria-pressed', r ? 'true' : 'false');
        b.classList.remove('ok', 'no');
        if (r) b.classList.add('ok');
      });
      wrap.classList.remove('ok'); wrap.classList.add('no');
      self.setItemState(i, false);
    }
    wrap._check = check; wrap._reveal = reveal;
  };

  /* ── 4. Mark the Words ─────────────────────────────────────── */
  Block.prototype.r_mark = function (wrap, item, i) {
    var self = this;
    var line = el('div', 'sent');
    var tokens = [];
    item.t.split(/(\s+)/).forEach(function (chunk) {
      if (/^\s+$/.test(chunk)) { line.appendChild(document.createTextNode(chunk)); return; }
      var isTarget = /^\*.*\*[.,;:!?)]*$/.test(chunk) || /^\*[^*]+\*/.test(chunk);
      var shown = chunk.replace(/\*/g, '');
      var w = el('span', 'word', esc(shown));
      w._target = /\*/.test(chunk);
      w.tabIndex = 0;
      w.onclick = function () { w.classList.toggle('sel'); };
      w.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); w.classList.toggle('sel'); } };
      tokens.push(w); line.appendChild(w);
      void isTarget;
    });
    wrap.appendChild(line);
    if (item.cue) wrap.appendChild(el('div', 'cue', rich(item.cue)));
    var model = tokens.filter(function (w) { return w._target; }).map(function (w) { return w.textContent; }).join(' · ');
    wrap.appendChild(feedback(item, 'Richtig: ' + model));

    var act = el('div', 'actions');
    var b1 = el('button', 'btn', 'Prüfen');
    var b2 = el('button', 'btn ghost', 'Lösung');
    act.appendChild(b1); act.appendChild(b2); wrap.appendChild(act);

    function check() {
      var allOk = true;
      tokens.forEach(function (w) {
        var sel = w.classList.contains('sel');
        w.classList.remove('ok', 'no', 'miss');
        if (w._target && sel) w.classList.add('ok');
        else if (w._target && !sel) { w.classList.add('miss'); allOk = false; }
        else if (!w._target && sel) { w.classList.add('no'); allOk = false; }
      });
      wrap.classList.remove('ok', 'no');
      wrap.classList.add(allOk ? 'ok' : 'no');
      self.setItemState(i, allOk);
    }
    function reveal() {
      tokens.forEach(function (w) {
        w.classList.remove('no', 'miss');
        if (w._target) { w.classList.add('sel', 'ok'); } else { w.classList.remove('sel'); }
      });
      wrap.classList.remove('ok'); wrap.classList.add('no');
      self.setItemState(i, false);
    }
    b1.onclick = check; b2.onclick = reveal;
    wrap._check = check; wrap._reveal = reveal;
  };

  /* ── 5. Satzbau (Reihenfolge) ──────────────────────────────── */
  Block.prototype.r_order = function (wrap, item, i) {
    var self = this;
    var answers = [].concat(item.a);
    var tokens = item.tokens || answers[0].replace(/\s+/g, ' ').trim().split(' ');
    if (item.cue) wrap.appendChild(el('div', 'cue', rich(item.cue)));
    var lineBox = el('div', 'answerline');
    var pool = el('div', 'pool');
    wrap.appendChild(lineBox); wrap.appendChild(pool);

    function chip(word, inLine) {
      var c = el('span', 'chip', esc(word));
      c._word = word;
      c.tabIndex = 0;
      c.onclick = function () {
        if (c.parentNode === pool) lineBox.appendChild(c);
        else pool.appendChild(c);
        c.classList.remove('ok', 'no');
      };
      c.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); c.onclick(); } };
      (inLine ? lineBox : pool).appendChild(c);
      return c;
    }
    shuffle(tokens).forEach(function (w) { chip(w, false); });

    wrap.appendChild(feedback(item, 'Lösung: ' + answers[0]));
    var act = el('div', 'actions');
    var b1 = el('button', 'btn', 'Prüfen');
    var b2 = el('button', 'btn ghost', 'Lösung');
    var b3 = el('button', 'btn ghost', 'Leeren');
    act.appendChild(b1); act.appendChild(b2); act.appendChild(b3); wrap.appendChild(act);

    function current() {
      return Array.prototype.map.call(lineBox.children, function (c) { return c._word; }).join(' ');
    }
    function check() {
      var ok = same(current(), answers);
      wrap.classList.remove('ok', 'no');
      wrap.classList.add(ok ? 'ok' : 'no');
      Array.prototype.forEach.call(lineBox.children, function (c) {
        c.classList.remove('ok', 'no'); c.classList.add(ok ? 'ok' : 'no');
      });
      self.setItemState(i, ok);
    }
    function reveal() {
      lineBox.innerHTML = ''; pool.innerHTML = '';
      answers[0].replace(/\s+/g, ' ').trim().split(' ').forEach(function (w) {
        var c = chip(w, true); c.classList.add('ok');
      });
      wrap.classList.remove('ok'); wrap.classList.add('no');
      self.setItemState(i, false);
    }
    b1.onclick = check; b2.onclick = reveal;
    b3.onclick = function () {
      Array.prototype.slice.call(lineBox.children).forEach(function (c) { pool.appendChild(c); c.classList.remove('ok', 'no'); });
      wrap.classList.remove('ok', 'no');
    };
    wrap._check = check; wrap._reveal = reveal;
  };

  /* ── 6. Zuordnung ──────────────────────────────────────────── */
  Block.prototype.r_match = function (wrap, item, i) {
    var self = this;
    // Ein „Item“ ist hier eine ganze Zuordnungsrunde mit mehreren Paaren.
    var pairs = item.pairs;
    if (item.q) wrap.appendChild(el('div', 'sent', rich(item.q)));
    var grid = el('div', 'pairs');
    var colL = el('div', 'col'), colR = el('div', 'col');
    colL.appendChild(el('h4', null, esc(item.left || 'A')));
    colR.appendChild(el('h4', null, esc(item.right || 'B')));
    grid.appendChild(colL); grid.appendChild(colR);
    wrap.appendChild(grid);
    var made = el('div', 'made'); wrap.appendChild(made);

    var selL = null, selR = null, lBtns = [], rBtns = [], links = [];
    pairs.forEach(function (p, k) {
      var b = el('button', 'pbtn'); b.type = 'button'; b.innerHTML = rich(p.l); b._k = k;
      b.onclick = function () { choose(b, 'l'); };
      lBtns.push(b); colL.appendChild(b);
    });
    shuffle(pairs.map(function (p, k) { return { v: p.r, k: k }; })).forEach(function (o) {
      var b = el('button', 'pbtn'); b.type = 'button'; b.innerHTML = rich(o.v); b._k = o.k;
      b.onclick = function () { choose(b, 'r'); };
      rBtns.push(b); colR.appendChild(b);
    });

    function choose(b, side) {
      if (side === 'l') { if (selL) selL.classList.remove('sel'); selL = b; }
      else { if (selR) selR.classList.remove('sel'); selR = b; }
      b.classList.add('sel');
      if (selL && selR) link(selL, selR);
    }
    function link(a, b) {
      a.classList.remove('sel'); b.classList.remove('sel');
      a.classList.add('taken'); b.classList.add('taken');
      var row = el('div', 'row');
      row.appendChild(el('span', null, a.innerHTML + ' &nbsp;→&nbsp; ' + b.innerHTML));
      var x = el('button', 'x', '×');
      x.title = 'Paar lösen';
      x.onclick = function () {
        a.classList.remove('taken'); b.classList.remove('taken');
        row.remove();
        links = links.filter(function (l) { return l.row !== row; });
      };
      row.appendChild(x);
      made.appendChild(row);
      links.push({ a: a, b: b, row: row });
      selL = null; selR = null;
    }

    wrap.appendChild(feedback(item, 'Alle Paare siehe Lösung.'));
    var act = el('div', 'actions');
    var b1 = el('button', 'btn', 'Prüfen');
    var b2 = el('button', 'btn ghost', 'Lösung');
    act.appendChild(b1); act.appendChild(b2); wrap.appendChild(act);

    function check() {
      var allOk = links.length === pairs.length;
      links.forEach(function (l) {
        var ok = l.a._k === l.b._k;
        l.row.classList.remove('ok', 'no');
        l.row.classList.add(ok ? 'ok' : 'no');
        if (!ok) allOk = false;
      });
      wrap.classList.remove('ok', 'no');
      wrap.classList.add(allOk ? 'ok' : 'no');
      self.setItemState(i, allOk);
    }
    function reveal() {
      made.innerHTML = ''; links = [];
      lBtns.forEach(function (b) { b.classList.add('taken'); });
      rBtns.forEach(function (b) { b.classList.add('taken'); });
      pairs.forEach(function (p, k) {
        var row = el('div', 'row ok');
        row.appendChild(el('span', null, rich(p.l) + ' &nbsp;→&nbsp; ' + rich(p.r)));
        made.appendChild(row);
        links.push({ a: { _k: k }, b: { _k: k }, row: row });
      });
      wrap.classList.remove('ok'); wrap.classList.add('no');
      self.setItemState(i, false);
    }
    b1.onclick = check; b2.onclick = reveal;
    wrap._check = check; wrap._reveal = reveal;
  };

  /* ── 7. Umformung (freie Eingabe) ──────────────────────────── */
  Block.prototype.r_transform = function (wrap, item, i) {
    var self = this;
    var answers = [].concat(item.a);
    wrap.appendChild(el('div', 'sent', rich(item.q)));
    if (item.cue) wrap.appendChild(el('div', 'cue', rich(item.cue)));
    var inp = el('input', 'line');
    inp.type = 'text'; inp.autocapitalize = 'sentences'; inp.autocomplete = 'off'; inp.spellcheck = false;
    inp.placeholder = item.ph || 'Ihr Satz …';
    inp.onkeydown = function (e) { if (e.key === 'Enter') { e.preventDefault(); check(); } };
    wrap.appendChild(inp);
    wrap.appendChild(feedback(item, 'Musterlösung: ' + answers[0]));

    var act = el('div', 'actions');
    var b1 = el('button', 'btn', 'Prüfen');
    var b2 = el('button', 'btn ghost', 'Lösung');
    act.appendChild(b1); act.appendChild(b2);
    if (item.h) {
      var b3 = el('button', 'btn ghost', 'Tipp');
      var tipEl = el('div', 'cue');
      tipEl.hidden = true; tipEl.innerHTML = rich(item.h);
      b3.onclick = function () { tipEl.hidden = !tipEl.hidden; };
      act.appendChild(b3); wrap.appendChild(act); wrap.appendChild(tipEl);
    } else { wrap.appendChild(act); }

    function check() {
      var ok = same(inp.value, answers);
      inp.classList.remove('ok', 'no');
      wrap.classList.remove('ok', 'no');
      wrap.classList.add(ok ? 'ok' : 'no');
      self.setItemState(i, ok);
    }
    function reveal() {
      inp.value = answers[0];
      wrap.classList.remove('ok'); wrap.classList.add('no');
      self.setItemState(i, false);
    }
    b1.onclick = check; b2.onclick = reveal;
    wrap._check = check; wrap._reveal = reveal;
  };

  /* ── 8. Wortschatzkarten ───────────────────────────────────── */
  Block.prototype.renderCards = function () {
    var self = this, set = this.set, items = this.items;
    var order = items.map(function (_, i) { return i; });
    var pos = 0, flipped = false, onlyHard = false;

    var box = el('div', 'cardbox');
    box.tabIndex = 0;
    this.body.appendChild(box);

    var nav = el('div', 'cardnav');
    var bFlip = el('button', 'btn primary', 'Umdrehen');
    var bKnow = el('button', 'btn', 'Weiß ich');
    var bAgain = el('button', 'btn', 'Nochmal');
    var bShuf = el('button', 'btn ghost', 'Mischen');
    var bHard = el('button', 'btn ghost', 'Nur schwierige');
    var count = el('span', 'count');
    [bFlip, bKnow, bAgain, bShuf, bHard, count].forEach(function (n) { nav.appendChild(n); });
    this.body.appendChild(nav);

    function list() {
      if (!onlyHard) return order;
      var hard = order.filter(function (i) { return Store.cardState(set.id, i) !== 1; });
      return hard.length ? hard : order;
    }
    function draw() {
      var ids = list();
      if (pos >= ids.length) pos = 0;
      var it = items[ids[pos]];
      box.innerHTML = '';
      box.appendChild(el('div', 'front', rich(it.f)));
      if (flipped) {
        box.appendChild(el('div', 'back', rich(it.b)));
        if (it.ex) box.appendChild(el('div', 'ex', rich(it.ex)));
      } else {
        box.appendChild(el('div', 'flip', 'Tippen zum Umdrehen'));
      }
      var known = 0;
      order.forEach(function (i) { if (Store.cardState(set.id, i) === 1) known++; });
      count.textContent = (pos + 1) + ' / ' + ids.length + ' · gelernt ' + known + '/' + items.length;
      self.scoreEl.textContent = known + ' / ' + items.length;
      self.barEl.style.width = (known / items.length) * 100 + '%';
    }
    function next(known) {
      var ids = list();
      if (known != null) Store.card(set.id, ids[pos], known);
      pos = (pos + 1) % Math.max(1, list().length);
      flipped = false;
      draw();
    }
    box.onclick = function () { flipped = !flipped; draw(); };
    bFlip.onclick = function () { flipped = !flipped; draw(); };
    bKnow.onclick = function () { next(true); };
    bAgain.onclick = function () { next(false); };
    bShuf.onclick = function () { order = shuffle(order); pos = 0; flipped = false; draw(); };
    bHard.onclick = function () {
      onlyHard = !onlyHard; pos = 0; flipped = false;
      bHard.textContent = onlyHard ? 'Alle Karten' : 'Nur schwierige';
      draw();
    };
    box.onkeydown = function (e) {
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flipped = !flipped; draw(); }
      if (e.key === 'ArrowRight') { e.preventDefault(); next(null); }
      if (e.key === '1') next(true);
      if (e.key === '2') next(false);
    };
    draw();
  };

  /* ── Blockweite Knöpfe ─────────────────────────────────────── */
  Block.prototype.eachItemNode = function (fn) {
    Array.prototype.forEach.call(this.body.querySelectorAll('.item'), fn);
  };
  Block.prototype.checkAll = function () {
    this.eachItemNode(function (n) { if (n._check) n._check(); });
  };
  Block.prototype.showAll = function () {
    this.eachItemNode(function (n) { if (n._reveal) n._reveal(); });
  };
  Block.prototype.again = function () {
    var self = this;
    this.items.forEach(function (_, i) { self.state[i] = null; delete (Store.data.sets[self.id] || {})[i]; });
    Store.save();
    this.body.innerHTML = '';
    this.items.forEach(function (item, i) { self.body.appendChild(self.renderItem(item, i)); });
    this.refresh();
  };

  /* ── Seite ─────────────────────────────────────────────────── */
  GA.topic = function (cfg) {
    Store.load(cfg.id);
    document.title = cfg.title + ' · Grammatik aktiv B2';

    var wrap = el('div', 'wrap');
    var back = el('a', 'back');
    back.href = cfg.up || '../topic.html';
    back.innerHTML = '← Übersicht';
    wrap.appendChild(back);
    wrap.appendChild(el('div', 'eyebrow', esc(cfg.eyebrow || 'Grammatik aktiv B2')));
    wrap.appendChild(el('h1', null, esc(cfg.title)));
    if (cfg.lead) wrap.appendChild(el('p', 'lead', rich(cfg.lead)));

    var nav = el('nav', 'nav');
    wrap.appendChild(nav);

    if (cfg.rules && cfg.rules.length) {
      var det = el('details', 'rules');
      det.id = 'regeln';
      if (cfg.rulesOpen) det.open = true;
      det.appendChild(el('summary', null, 'Regeln und Formen — kurz zum Nachschlagen'));
      cfg.rules.forEach(function (r) {
        var d = el('div', 'rule');
        if (r.h) d.appendChild(el('h3', null, esc(r.h)));
        if (r.html) d.appendChild(el('div', null, r.html));
        if (r.table) {
          var t = el('table', 'g');
          var html = '';
          r.table.forEach(function (row, ri) {
            html += '<tr>' + row.map(function (c) {
              return ri === 0 ? '<th>' + richHL(c) + '</th>' : '<td>' + richHL(c) + '</td>';
            }).join('') + '</tr>';
          });
          t.innerHTML = html;
          d.appendChild(t);
        }
        det.appendChild(d);
      });
      wrap.appendChild(det);
      var na = el('a', null, 'Regeln'); na.href = '#regeln'; nav.appendChild(na);
    }

    var host = {
      blocks: [],
      refresh: function () {
        var done = 0, total = 0;
        this.blocks.forEach(function (b, k) {
          if (b.set.type === 'cards') return;
          total += b.items.length; done += b.okCount || 0;
          var a = nav.querySelectorAll('a.setlink')[k];
          if (a) a.classList.toggle('done', b.okCount === b.items.length && b.items.length > 0);
        });
        if (this.sumRows) {
          this.sumRows.innerHTML = '';
          var self = this;
          this.blocks.forEach(function (b) {
            var r = el('div', 'r');
            var a = el('a', null, esc(b.set.title)); a.href = '#' + b.set.id; a.style.textDecoration = 'none';
            r.appendChild(a);
            var n = b.set.type === 'cards'
              ? (b.scoreEl.textContent || '')
              : b.okCount + ' / ' + b.items.length;
            r.appendChild(el('span', null, esc(n)));
            self.sumRows.appendChild(r);
          });
          this.totalEl.textContent = done + ' / ' + total;
        }
      }
    };

    (cfg.sets || []).forEach(function (set) {
      var a = el('a', 'setlink', esc(set.navTitle || set.title));
      a.href = '#' + set.id;
      nav.appendChild(a);
      var b = new Block(set, host);
      host.blocks.push(b);
      wrap.appendChild(b.node);
    });

    var sum = el('div', 'summary');
    sum.id = 'bilanz';
    sum.appendChild(el('h2', null, 'Bilanz'));
    host.sumRows = el('div', 'rows');
    sum.appendChild(host.sumRows);
    var tot = el('div', 'r');
    tot.appendChild(el('b', null, 'Gesamt'));
    host.totalEl = el('span'); host.totalEl.style.marginLeft = 'auto';
    host.totalEl.style.fontFamily = 'var(--f-num)';
    tot.appendChild(host.totalEl);
    sum.appendChild(tot);
    var ract = el('div', 'actions');
    var rb = el('button', 'btn ghost', 'Fortschritt löschen');
    rb.onclick = function () {
      if (confirm('Fortschritt für dieses Thema auf diesem Gerät löschen?')) {
        Store.reset(); location.reload();
      }
    };
    ract.appendChild(rb);
    sum.appendChild(ract);
    wrap.appendChild(sum);

    var f = el('footer');
    f.innerHTML = 'Grammatik aktiv B2 · ' + esc(cfg.chapters || '') +
      ' &nbsp;·&nbsp; Der Fortschritt wird nur in diesem Browser gespeichert.';
    wrap.appendChild(f);

    document.body.appendChild(wrap);
    host.refresh();
  };
})();
