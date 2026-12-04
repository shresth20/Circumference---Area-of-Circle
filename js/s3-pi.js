/* ==========================================================================
 * s3-pi.js -- how many diameters fit around? (deck pages 31-40)
 * --------------------------------------------------------------------------
 * Page 1. "A bigger circle has a longer way around. How many diameters fit
 * around the circle?" A circle with its diameter marked and an orange handle
 * on its edge: "Drag the edge of the circle in or out." The readings beside
 * it -- Diameter, Circumference, Circumference ÷ Diameter -- follow the
 * drag, and the quotient never moves off 3.14. Each size the learner settles
 * on is collected; after enough sizes, on.
 *
 * Page 2. The five rows as a table. "Did you notice something? Tap the
 * column that stayed the same for every circle." C and d refuse with the
 * reason; the quotient column greens, the others step back: "No matter how
 * big or how small the circle is, Circumference ÷ Diameter never changes!"
 * "It is always about 3.14, or 22/7."
 *
 * Page 3. "This fixed value ... has a special name: pi." The big π, how it
 * is said, and the rule on a plate.
 * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, G = global.Geo, W = global.W, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s3-pi.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var BEAT = K.BEAT, SHORT = K.SHORT;

  /* ---- the layout ----------------------------------------------------------- */
  var KCM = 15;                               /* figure units per cm          */
  var C0 = { x: 255, y: 225 };
  /* the sizes the deck uses, in the order its rows list them */
  var SIZES = [
    { d: 7,  c: '22 cm' },
    { d: 10, c: '31.43 cm' },
    { d: 14, c: '44 cm' },
    { d: 5,  c: '15.71 cm' },
    { d: 3,  c: '9.43 cm' }
  ];
  var NEEDED = 4;                             /* distinct sizes before on     */

  var dom = null, group = null, layerNodes = [];
  var s = null, dia = null, hnd = null, read = null, readRows = null;
  var table = null, cols = null;

  function build(kit) {
    dom = kit.dom();
    group = document.getElementById('figPi');
  }
  function rOf(d) { return d * KCM / 2; }
  function sizeOfD(d) {
    for (var i = 0; i < SIZES.length; i++) if (SIZES[i].d === d) return SIZES[i];
    return SIZES[0];
  }

  function buildFigure() {
    if (s) return;
    group.removeAttribute('hidden');
    s = G.circle(group, C0, rOf(7), {});
    dia = G.line(group, function () { return { x: s.c.x - s.r, y: s.c.y }; },
                        function () { return { x: s.c.x + s.r, y: s.c.y }; }, { cls: 'is-green' });
    s.keep({ layout: function () { dia.layout(); hnd.layout(); } });
    hnd = G.handle(group, function () { return { x: s.c.x + s.r, y: s.c.y }; }, {});
  }

  /* ---- the readings beside the circle --------------------------------------- */
  function buildReadings() {
    read = document.createElement('div');
    read.className = 'pi-read';
    dom.layer.appendChild(read);
    layerNodes.push(read);
    function row(cls) {
      var r = document.createElement('p');
      r.className = 'pi-read__row' + (cls ? ' ' + cls : '');
      r.style.margin = '0';
      read.appendChild(r);
      return r;
    }
    readRows = { d: row(''), c: row(''), rule: row('is-rule'), calc: row('') };
    readRows.rule.textContent = T('lblRatio');
    paintReadings(sizeOfD(7));
    return read;
  }
  function paintReadings(size) {
    readRows.d.innerHTML = W.html(T('lblDia')) + ' <span class="k-val k-green">' + W.html(T('lblCm', { n: size.d })) + '</span>';
    readRows.c.innerHTML = W.html(T('lblCirc')) + ' <span class="k-val k-blue">' + W.html(size.c) + '</span>';
    readRows.calc.innerHTML = W.html(T('lblRatioIs', { c: size.c.replace(' cm', ''), d: size.d })) +
      ' <span class="k-orange">' + W.html(T('lblPi314')) + '</span>';
  }
  /* the colour names, spelled for innerHTML spans */
  var READ_CSS = document.createElement('style');
  READ_CSS.textContent = '.pi-read .k-green{color:var(--pg-green)}.pi-read .k-blue{color:var(--pg-edge)}.pi-read .k-orange{color:var(--pg-orange)}';
  document.head.appendChild(READ_CSS);

  /* ---- page 1: drag the edge ------------------------------------------------- */
  function dragEdge() {
    var live = true, press = null, seen = {}, count = 0, nudged = false, stopHand = null;
    var curD = 7;
    seen[7] = true; count = 1;
    group.classList.add('is-live');
    hnd.g.setAttribute('tabindex', '0');
    Beats.dotCall({ g: hnd.g });

    function toFig(ev) {
      var pt = dom.figure.createSVGPoint();
      pt.x = ev.clientX; pt.y = ev.clientY;
      var m = dom.figure.getScreenCTM();
      return m ? pt.matrixTransform(m.inverse()) : { x: 0, y: 0 };
    }
    function nearestD(r) {
      var best = SIZES[0].d, err = 1e9;
      SIZES.forEach(function (z) {
        var e = Math.abs(rOf(z.d) - r);
        if (e < err) { err = e; best = z.d; }
      });
      return best;
    }
    function settle(d) {
      var size = sizeOfD(d);
      K.quiet(Flow.anim(M.to({ r: s.r }, {
        r: rOf(d), duration: M.dur(0.25), ease: 'power2.out',
        onUpdate: function () { s.set(null, this.targets()[0].r); }
      })));
      if (d !== curD || !seen[d]) Beats.pop();
      curD = d;
      paintReadings(size);
      if (!seen[d]) {
        seen[d] = true;
        count++;
        if (count >= NEEDED) {
          live = false;
          K.quiet(Flow.wait(500).then(function () { dom.gate.dispatchEvent(new MouseEvent('click')); }));
        } else if (count === 2 && !nudged) {
          nudged = true;
          K.quiet(K.say('p2More'));
        }
      }
    }
    function onDown(ev) {
      if (!live || press) return;
      if (ev.cancelable) ev.preventDefault();
      press = { id: ev.pointerId };
      try { hnd.hit.setPointerCapture(ev.pointerId); } catch (e) {}
      hnd.g.classList.add('is-held');
      Beats.dotStill({ g: hnd.g });
    }
    function onMove(ev) {
      if (!press || ev.pointerId !== press.id) return;
      var q = toFig(ev);
      var r = Math.max(rOf(3) * 0.8, Math.min(rOf(14) * 1.08, Math.abs(q.x - s.c.x)));
      s.set(null, r);
      paintReadings(sizeOfD(nearestD(r)));
    }
    function onUp(ev) {
      if (!press || ev.pointerId !== press.id) return;
      press = null;
      hnd.g.classList.remove('is-held');
      settle(nearestD(s.r));
    }
    function onKeyNudge(ev) {
      if (!live) return;
      var order = [3, 5, 7, 10, 14];
      var i = order.indexOf(curD);
      if (ev.key === 'ArrowRight' && i < order.length - 1) settle(order[i + 1]);
      else if (ev.key === 'ArrowLeft' && i > 0) settle(order[i - 1]);
      else return;
      ev.preventDefault();
    }
    hnd.hit.addEventListener('pointerdown', onDown);
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    hnd.g.addEventListener('keydown', onKeyNudge);
    stopHand = W.handDrag(function () {
      var pt = dom.figure.createSVGPoint();
      pt.x = s.c.x + s.r; pt.y = s.c.y;
      var m = dom.figure.getScreenCTM();
      var q = m ? pt.matrixTransform(m) : pt;
      return { x: q.x, y: q.y };
    }, function () {
      var pt = dom.figure.createSVGPoint();
      pt.x = s.c.x + rOf(14); pt.y = s.c.y;
      var m = dom.figure.getScreenCTM();
      var q = m ? pt.matrixTransform(m) : pt;
      return { x: q.x, y: q.y };
    }, 54, { seconds: 1.1 });
    hnd.hit.addEventListener('pointerdown', function offHand() {
      if (stopHand) { stopHand(); stopHand = null; }
      hnd.hit.removeEventListener('pointerdown', offHand);
    });

    function off() {
      live = false;
      if (stopHand) { stopHand(); stopHand = null; }
      hnd.hit.removeEventListener('pointerdown', onDown);
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      hnd.g.removeEventListener('keydown', onKeyNudge);
      hnd.g.setAttribute('tabindex', '-1');
      Beats.dotStill({ g: hnd.g });
      group.classList.remove('is-live');
    }
    return Flow.once(dom.gate, { auto: true }).then(function () {
      off();
      s.set(null, rOf(7));
      paintReadings(sizeOfD(7));
    }, function (err) { off(); throw err; });
  }

  function pagePlay() {
    return K.say('p1Ask')
      .then(function () {
        buildFigure();
        return Flow.anim(Beats.drawCircle(s, { time: 1.0 }));
      })
      .then(function () { return Flow.anim(Beats.growLine(dia, 0.45)); })
      .then(function () {
        buildReadings();
        M.set(hnd.g, { opacity: 1 });
        return Promise.all([
          Flow.anim(M.fromTo(read, { opacity: 0, y: 10 }, { opacity: 1, y: 0, duration: M.dur(0.4), ease: 'power2.out' })),
          Flow.anim(Beats.fadeIn(hnd.g, 0.3))
        ]);
      })
      .then(function () { return K.say('p2Drag'); })
      .then(dragEdge)
      .then(function () { return K.autoTurn(500); });
  }

  /* ---- page 2: the table ------------------------------------------------------ */
  function buildTable() {
    table = document.createElement('div');
    table.className = 'ptable';
    dom.layer.appendChild(table);
    layerNodes.push(table);
    var heads = ['thC', 'thD', 'thR'];
    cols = heads.map(function (hk, ci) {
      var col = document.createElement('button');
      col.type = 'button';
      col.className = 'ptable__col';
      col.setAttribute('aria-label', T('a11yColumn'));
      var th = document.createElement('span');
      th.className = 'ptable__th';
      th.textContent = T(hk);
      col.appendChild(th);
      SIZES.forEach(function (z) {
        var td = document.createElement('span');
        td.className = 'ptable__td';
        td.textContent = ci === 0 ? z.c : ci === 1 ? T('lblCm', { n: z.d }) : '≈ 3.14';
        col.appendChild(td);
      });
      table.appendChild(col);
      return col;
    });
  }
  function pageTable() {
    return Promise.all([
        Flow.anim(Beats.clearFigure([group])),
        Flow.anim(Beats.fadeTo(read, 0, 0.35)),
        Flow.anim(K.collapseHeader(false))
      ])
      .then(function () {
        group.setAttribute('hidden', '');
        if (read && read.parentNode) read.parentNode.removeChild(read);
        layerNodes = layerNodes.filter(function (n) { return n !== read; });
        read = null;
        M.set(group, { clearProps: 'opacity' });
        buildTable();
        var tds = table.querySelectorAll('.ptable__td');
        M.set(table, { opacity: 1 });
        return Flow.anim(Beats.cardIn(table)).then(function () {
          return Flow.anim(Beats.fadeIn(Array.prototype.slice.call(tds), 0.3, 0.06));
        });
      })
      .then(function () { return K.say('p3Notice'); })
      .then(function () {
        table.classList.add('is-live');
        return K.tapOn(cols, {
          answer: 2,
          onWrong: function (i) {
            return K.say(i === 0 ? 'p3WrongC' : 'p3WrongD', 'confused');
          }
        });
      })
      .then(function () {
        table.classList.remove('is-live');
        cols[0].classList.add('is-faded');
        cols[1].classList.add('is-faded');
        return K.say('p3Same', 'happy');
      })
      .then(function () { return K.say('p4Fixed'); })
      .then(function () { return K.autoTurn(900); });
  }

  /* ---- page 3: pi -------------------------------------------------------------- */
  function pagePi() {
    var pi = null, said = null, rule = null;
    return Flow.anim(Beats.cardOut([table]))
      .then(function () {
        if (table && table.parentNode) table.parentNode.removeChild(table);
        layerNodes = layerNodes.filter(function (n) { return n !== table; });
        table = null;
        group.removeAttribute('hidden');
        pi = G.el('text', { 'class': 'cg__pi', x: 500, y: 225 }, group);
        pi.textContent = T('lblPi');
        said = W.caption(dom.layer, T('lblPiSaid'), { cls: '', left: 50, top: 62, centre: true });
        rule = W.card(dom.layer, { cls: 'card--rule card--line', left: 50, top: 76, centre: true });
        layerNodes.push(said, rule.el);
        var row = rule.row(T('lblPiRule'));
        row.el.innerHTML = W.html(T('lblPiRule')).replace('π', '<span class="k-orange">π</span>');
        M.set(rule.el, { opacity: 1 });
        var acted = K.onPhrase('p5Pi', 'pi', function () {
          return Flow.anim(M.fromTo(pi, { opacity: 0, scale: 0.4, svgOrigin: '500 190' },
            { opacity: 1, scale: 1, duration: M.dur(0.6), ease: 'back.out(1.5)' }))
            .then(function () { return Flow.anim(Beats.ruleIn(said)); });
        });
        return Promise.all([K.say('p5Pi'), acted]);
      })
      .then(function () {
        return Flow.anim(Beats.ruleIn(rule.el)).then(function () {
          return Flow.anim(Beats.rowIn(rule.rows[0]));
        });
      })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.handOver(); });
  }

  function scenePi() {
    return pagePlay().then(pageTable).then(pagePi);
  }

  function parts() { return [group]; }
  function wipe() {
    var nodes = layerNodes.slice();
    return nodes.length ? [Flow.anim(Beats.cardOut(nodes))] : [];
  }
  function reset() {
    group.setAttribute('hidden', '');
    group.classList.remove('is-live');
    group.textContent = '';
    layerNodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    layerNodes = [];
    s = null; dia = null; hnd = null; read = null; readRows = null; table = null; cols = null;
  }
  function stage() {
    var prev = document.getElementById('figRound');
    if (prev) { prev.setAttribute('hidden', ''); prev.textContent = ''; }
  }

  Pages.addSection({
    name: 'Pi',
    scenes: [{ name: 'The fixed value', play: scenePi }],
    build: build, parts: parts, wipe: wipe, reset: reset, stage: stage
  });
})(window);
