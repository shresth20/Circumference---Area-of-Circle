/* ==========================================================================
 * s4-formula.js -- deriving C = 2πr, and the first guided calculation
 * (deck pages 41-51)
 * --------------------------------------------------------------------------
 * Page 1. Interlude: "Let's derive the formula for the circumference of the
 * circle." The circle stands on the left, C on its rim and d across it;
 * beside it the steps build one under the other, each as the bird says it:
 *    C ÷ d = π            (what we know)
 *    C = π × d            (turned around)
 *    d = r + r = 2r       (the diameter is two radii -- they light orange)
 *    C = π × 2r = 2πr     (the substitution)
 * then the formula on its plate: C = 2πr, Circumference = 2 × π × radius,
 * or C = πd.
 *
 * Page 2. "Let's find the circumference of the shown circle!" The circle
 * with its 3.5 cm radius on the right; on the left the working builds line
 * by line, each blank a dropdown: the formula, the radius, the values put
 * in (π = 22/7), the answer. Wrong choices are answered in the deck's
 * words; the finished working stays. 2 × 22/7 × 3.5 = 22 cm.
 * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, G = global.Geo, W = global.W, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s4-formula.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var BEAT = K.BEAT, SHORT = K.SHORT;

  var C0 = { x: 240, y: 232 }, R0 = 118;      /* the derivation's circle     */
  var C1 = { x: 725, y: 205 }, R1 = 112;      /* the guided page's circle    */

  var dom = null, group = null, layerNodes = [];
  var s = null, dia = null, cLbl = null, dLbl = null;
  var radHalves = null, rLbls = null;
  var eqCard = null, plate = null;

  function build(kit) {
    dom = kit.dom();
    group = document.getElementById('figFormula');
  }
  function span(cls, text) { return '<span class="' + cls + '">' + W.html(text) + '</span>'; }
  var C_ = function () { return span('k-blue', 'C'); };
  var D_ = function () { return span('k-green', 'd'); };
  var PI_ = function () { return span('k-orange', 'π'); };
  var R_ = function () { return span('k-orange', 'r'); };

  function buildFigure() {
    if (s) return;
    group.removeAttribute('hidden');
    s = G.circle(group, C0, R0, {});
    dia = G.line(group, { x: C0.x - R0, y: C0.y }, { x: C0.x + R0, y: C0.y }, { cls: 'is-green' });
    cLbl = G.label(group, 'C', { cls: 'is-blue is-big', at: G.polar(C0, R0 + 30, -2.1) });
    dLbl = G.label(group, 'd', { cls: 'is-green is-big', at: { x: C0.x + 34, y: C0.y - 22 } });
    radHalves = [
      G.line(group, C0, { x: C0.x - R0, y: C0.y }, { cls: 'is-orange' }),
      G.line(group, C0, { x: C0.x + R0, y: C0.y }, { cls: 'is-orange' })
    ];
    rLbls = [
      G.label(group, 'r', { cls: 'is-orange is-italic', at: { x: C0.x - R0 / 2, y: C0.y - 22 } }),
      G.label(group, 'r', { cls: 'is-orange is-italic', at: { x: C0.x + R0 / 2, y: C0.y + 28 } })
    ];
    var centre = G.dot(group, C0, { cls: 'is-blue', r: 5 });
    M.set(centre.g, { opacity: 1 });
  }

  /* ---- page 1: the derivation -------------------------------------------------- */
  function stepRow(html, cls) {
    var row = eqCard.row('');
    row.el.innerHTML = html;
    if (cls) row.el.classList.add(cls);
    return row;
  }
  function pageDerive() {
    return K.interlude(['f0Intro'])
      .then(function () {
        buildFigure();
        return Flow.anim(Beats.drawCircle(s, { time: 1.0 }));
      })
      .then(function () {
        return Promise.all([Flow.anim(Beats.growLine(dia, 0.45)), Flow.anim(Beats.labelIn(dLbl))]);
      })
      .then(function () { return Flow.anim(Beats.labelIn(cLbl)); })
      .then(function () {
        eqCard = W.card(dom.layer, { cls: 'card--formula', left: 48, top: 14 });
        layerNodes.push(eqCard.el);
        M.set(eqCard.el, { opacity: 1 });
        var r1 = stepRow(C_() + ' ÷ ' + D_() + ' = ' + PI_(), 'is-big');
        var leg1 = stepRow(span('k-blue', 'C') + '<span class="k-soft"> = circumference</span>', 'is-note');
        var leg2 = stepRow(span('k-green', 'd') + '<span class="k-soft"> = diameter</span>', 'is-note');
        var acted = K.onPhrase('f1Know', 'C ÷ d', function () {
          return r1.show().then(function () { return leg1.show(); }).then(function () { return leg2.show(); });
        });
        return Promise.all([K.say('f1Know'), acted]);
      })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () {
        var r2 = stepRow(C_() + ' = ' + PI_() + ' × ' + D_());
        var acted = K.onPhrase('f2Get', 'formula', function () { return r2.show(); });
        return Promise.all([K.say('f2Get'), acted]);
      })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () {
        var r3 = stepRow(D_() + ' = ' + R_() + ' + ' + R_() + '  =  2' + R_());
        var acted = K.onPhrase('f3TwoRadii', 'two radii', function () {
          M.set(dia, { opacity: 0 });
          return Promise.all([
            Flow.anim(Beats.growLine(radHalves[0], 0.4)),
            Flow.anim(Beats.growLine(radHalves[1], 0.4)),
            Flow.anim(Beats.labelsIn(rLbls))
          ]).then(function () {
            return Promise.all([r3.show(), Flow.anim(Beats.partPulse(radHalves, 2))]);
          });
        });
        return Promise.all([K.say('f3TwoRadii'), acted]);
      })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () {
        var r4 = stepRow(C_() + ' = ' + PI_() + ' × ' + span('k-orange', '2r'));
        var r5 = stepRow(C_() + ' = ' + span('k-orange', '2πr'), 'is-big');
        var acted = K.onPhrase('f4Replace', 'replace', function () {
          return r4.show().then(function () { return Flow.wait(BEAT); }).then(function () { return r5.show(); });
        });
        return Promise.all([K.say('f4Replace'), acted]);
      })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () {
        /* the steps make way for the formula on its plate */
        var gone = Flow.anim(Beats.cardOut([eqCard.el])).then(function () {
          if (eqCard.el.parentNode) eqCard.el.parentNode.removeChild(eqCard.el);
          layerNodes = layerNodes.filter(function (n) { return n !== eqCard.el; });
        });
        return gone.then(function () {
          plate = W.card(dom.layer, { cls: 'card--rule card--recap', left: 48, top: 22 });
          layerNodes.push(plate.el);
          var r1 = plate.row(T('lblC2pr'), 'is-result is-big');
          var r2 = plate.row(T('lblCWords'), 'is-soft');
          var r3 = plate.row(T('lblCAlt'), 'is-note');
          M.set(plate.el, { opacity: 1 });
          var acted = K.onPhrase('f5Formula', 'formula', function () {
            return Flow.anim(Beats.ruleIn(plate.el))
              .then(function () { return r1.show(); })
              .then(function () { return r2.show(); })
              .then(function () { return r3.show(); });
          });
          return Promise.all([K.say('f5Formula', 'happy'), acted]);
        });
      })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.handOver(); });
  }

  /* ======================================================================
   * Page 2 -- the guided calculation
   * ====================================================================== */
  function clearDerivation() {
    var out = [group];
    return Promise.all([
      Flow.anim(Beats.clearFigure(out)),
      Flow.anim(Beats.cardOut(layerNodes))
    ]).then(function () {
      group.textContent = '';
      M.set(group, { clearProps: 'opacity' });
      layerNodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
      layerNodes = [];
      s = null;
    });
  }

  function guidedLine(eq, text, dd) {
    var body = document.createElement('span');
    body.appendChild(document.createTextNode(text + ' '));
    var line = eq.line(null, body);
    if (dd) body.appendChild(dd.el);
    return line;
  }
  function pageGuided() {
    var s2, rad, radLbl, eq;
    return clearDerivation()
      .then(function () {
        group.removeAttribute('hidden');
        s2 = G.circle(group, C1, R1, {});
        rad = G.line(group, C1, G.polar(C1, R1, -0.12), { cls: 'is-orange' });
        radLbl = G.label(group, T('lblCm', { n: 3.5 }), { cls: 'is-orange', at: { x: C1.x + R1 / 2 - 6, y: C1.y - 36 } });
        var centre = G.dot(group, C1, { cls: 'is-blue', r: 5 });
        M.set(centre.g, { opacity: 1 });
        return Flow.anim(Beats.drawCircle(s2, { time: 0.9 }));
      })
      .then(function () {
        return Promise.all([Flow.anim(Beats.growLine(rad, 0.4)), Flow.anim(Beats.labelIn(radLbl))]);
      })
      .then(function () { return K.say('g1Find'); })
      .then(function () {
        eq = W.eq(dom.layer, { left: 4, bottom: 10 });
        layerNodes.push(eq.el);
        M.set(eq.el, { opacity: 1 });
        return Flow.anim(Beats.cardIn(eq.el));
      })
      /* 1. the formula */
      .then(function () {
        var dd = W.dropdown(null, {
          options: [
            { key: 'a', text: T('optC2pr') },
            { key: 'b', text: T('optCpr2') },
            { key: 'c', text: T('optCpr') }
          ],
          right: 'a',
          placeholder: T('f3Select'),
          onWrong: function (key) {
            return K.say(key === 'b' ? 'gWrongArea' : 'gWrongHalf', 'confused');
          }
        });
        var line = guidedLine(eq, T('g1Row1'), dd);
        return line.show().then(function () { return dd.ask(); });
      })
      /* 2. the radius */
      .then(function () {
        var dd = W.dropdown(null, {
          options: [
            { key: 'a', text: T('lblCm', { n: 7 }) },
            { key: 'b', text: T('lblCm', { n: 3.5 }) },
            { key: 'c', text: T('lblCm', { n: 22 }) }
          ],
          right: 'b',
          placeholder: T('f3Select'),
          onWrong: function (key) {
            return Promise.all([
              K.say(key === 'a' ? 'gWrongR7' : 'gWrongR22', 'confused'),
              Flow.anim(Beats.partPulse(rad, 2))
            ]);
          }
        });
        var line = guidedLine(eq, T('g1Row2'), dd);
        return line.show().then(function () { return dd.ask(); });
      })
      /* 3. the values put in */
      .then(function () {
        var l1 = guidedLine(eq, T('g1Put'));
        var l2 = guidedLine(eq, T('lblPut35'));
        return l1.show().then(function () { return l2.show(); });
      })
      /* 4. the circumference */
      .then(function () {
        var dd = W.dropdown(null, {
          options: [
            { key: 'a', text: T('lblCm', { n: 11 }) },
            { key: 'b', text: T('lblCm', { n: 44 }) },
            { key: 'c', text: T('lblCm', { n: 22 }) }
          ],
          right: 'c',
          placeholder: T('f3Select'),
          onWrong: function (key) {
            return K.say(key === 'a' ? 'gWrong11' : 'gWrong44', 'confused');
          }
        });
        var line = guidedLine(eq, T('g1Row3'), dd);
        return line.show().then(function () { return dd.ask(); });
      })
      .then(function () {
        var done = guidedLine(eq, T('lblWork22'));
        done.el.classList.add('is-lit');
        return Promise.all([done.show(), K.say('g1Done', 'happy')]);
      })
      .then(function () { return K.praise(); })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return K.handOver(); });
  }

  function sceneFormula() {
    return pageDerive().then(pageGuided);
  }

  function parts() { return [group]; }
  function wipe() {
    var nodes = layerNodes.slice();
    return nodes.length ? [Flow.anim(Beats.cardOut(nodes))] : [];
  }
  function reset() {
    group.setAttribute('hidden', '');
    group.textContent = '';
    layerNodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
    layerNodes = [];
    s = null; dia = null; cLbl = null; dLbl = null; radHalves = null; rLbls = null;
    eqCard = null; plate = null;
  }
  function stage() {
    var prev = document.getElementById('figPi');
    if (prev) { prev.setAttribute('hidden', ''); prev.textContent = ''; }
  }

  Pages.addSection({
    name: 'The formula',
    scenes: [{ name: 'C equals 2 pi r', play: sceneFormula }],
    build: build, parts: parts, wipe: wipe, reset: reset, stage: stage
  });
})(window);
