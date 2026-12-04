/* ==========================================================================
 * s5-semi.js -- the semicircle's perimeter (deck pages 52-57)
 * --------------------------------------------------------------------------
 * Interlude: "We have learnt the circumference of the full circle." / "What
 * if the circle is half? Let's find out."
 *
 * Page 1. A big semicircle is drawn: "This is a semicircle. It is exactly
 * half of a circle!"
 *
 * Page 2. Two semicircles side by side: on the left the CURVED edge is lit
 * with the radius dotted inside ("Length of curved edge -- 2πr ÷ 2 = πr");
 * on the right the STRAIGHT edge is lit orange ("Perimeter of semicircle --
 * πr + 2r", the straight edge 2r). Each lights as the bird names it.
 *
 * Pages 3-4. The bird on its perch beside one semicircle:
 *   - what is the length of the curved edge?  (πr)
 *   - what is the perimeter, both edges together?  (πr + 2r)
 * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, G = global.Geo, W = global.W, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s5-semi.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var BEAT = K.BEAT, SHORT = K.SHORT;

  var dom = null, group = null, layerNodes = [];
  var big = null, left = null, right = null;

  function build(kit) {
    dom = kit.dom();
    group = document.getElementById('figSemi');
  }

  /* A semicircle standing on its flat side. o: fill (true), rLine (the
     dotted radius at -45 degrees with its label), flatCls. */
  function makeSemi(host, c, r, o) {
    o = o || {};
    var g = G.el('g', {}, host);
    var m = { g: g, c: c, r: r };
    if (o.fill !== false) m.fill = G.el('path', { 'class': 'cg__fill', d: G.semiPath(c, r) }, g);
    m.arc = G.el('path', { 'class': 'cg__ring', d: G.arcPath(c, r, Math.PI, G.TAU) }, g);
    m.flat = G.line(g, { x: c.x - r, y: c.y }, { x: c.x + r, y: c.y }, { cls: o.flatCls || '' });
    if (o.rLine) {
      m.rad = G.line(g, c, G.polar(c, r, -Math.PI / 4), { cls: 'is-orange ' + (o.rSolid ? '' : 'is-dotted') });
      m.rLbl = G.label(g, o.rText || T('lblR'), { cls: 'is-orange is-italic', at: G.add(G.polar(c, r * 0.55, -Math.PI / 4), { x: -16, y: -14 }) });
      m.dot = G.dot(g, c, { cls: 'is-blue', r: 5 });
    }
    return m;
  }

  /* ---- page 1: this is a semicircle ------------------------------------------ */
  function pageThis() {
    return K.interlude(['s0Learnt', 's0Half'])
      .then(function () {
        group.removeAttribute('hidden');
        big = makeSemi(group, { x: 500, y: 310 }, 195, { fill: false });
        var acted = K.onPhrase('s1This', 'semicircle', function () {
          return Flow.anim(Beats.growLine(big.arc, 1.0, 'power1.inOut'))
            .then(function () { return Flow.anim(Beats.growLine(big.flat, 0.4)); });
        });
        return Promise.all([K.say('s1This'), acted]);
      })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.autoTurn(700); });
  }

  /* ---- page 2: the two edges --------------------------------------------------- */
  function pageEdges() {
    var cards = [];
    return Flow.anim(Beats.marksOut([big.arc, big.flat]))
      .then(function () {
        left = makeSemi(group, { x: 255, y: 290 }, 148, { rLine: true });
        right = makeSemi(group, { x: 745, y: 290 }, 148, {});
        var show = [left, right].map(function (m) {
          var els = [m.arc, m.flat];
          if (m.fill) els.push(m.fill);
          return Flow.anim(Beats.fadeIn(els, 0.5));
        });
        return Promise.all(show);
      })
      .then(function () {
        var r2Lbl = G.label(right.g, T('lbl2r'), { cls: 'is-orange', at: { x: right.c.x, y: right.c.y + 30 } });
        var cardL = W.card(dom.layer, { cls: 'card--calc', left: 25, top: 78, centre: true });
        var r1 = cardL.row(T('lblCurvedTitle'), 'is-soft');
        var r1b = cardL.row(T('lblCurvedRule'), 'is-result');
        var cardR = W.card(dom.layer, { cls: 'card--calc', left: 75, top: 78, centre: true });
        var r2 = cardR.row(T('lblPeriTitle'), 'is-soft');
        var r2b = cardR.row(T('lblPeriRule'), 'is-result');
        cards = [cardL.el, cardR.el];
        layerNodes.push(cardL.el, cardR.el);
        M.set([cardL.el, cardR.el], { opacity: 1 });
        M.set([r1.el, r1b.el, r2.el, r2b.el], { opacity: 1 });
        var actCurved = K.onPhrase('s2Edges', 'curved', function () {
          return Promise.all([
            Flow.anim(Beats.partPulse(left.arc, 2)),
            Flow.anim(Beats.growLine(left.rad, 0.4)).then(function () { return Flow.anim(Beats.labelIn(left.rLbl)); }),
            Flow.anim(Beats.cardIn(cardL.el))
          ]);
        });
        var actStraight = K.onPhrase('s2Edges', 'straight', function () {
          right.flat.classList.add('is-orange');
          return Promise.all([
            Flow.anim(Beats.partPulse(right.flat, 2)),
            Flow.anim(Beats.labelIn(r2Lbl)),
            Flow.anim(Beats.cardIn(cardR.el))
          ]);
        });
        return Promise.all([K.say('s2Edges'), actCurved, actStraight]);
      })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.handOver(); })
      .then(function () {
        /* the right-hand pair makes way for the perch */
        return Promise.all([
          Flow.anim(Beats.clearFigure([right.g])),
          Flow.anim(Beats.cardOut(cards))
        ]).then(function () {
          cards.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
          layerNodes = layerNodes.filter(function (n) { return cards.indexOf(n) < 0; });
        });
      });
  }

  /* ---- a question asked from the perch --------------------------------------- */
  function askOnPerch(q) {
    var order = K.shuffle(q.opts);
    var right = order.indexOf(q.right);
    return K.perchSay(q.ask)
      .then(function () { return K.perchChoices(order.map(function (k) { return T(k); })); })
      .then(function (btns) {
        return K.perchAsk(btns, right, {
          onWrong: function (i) {
            var key = order[i];
            return Promise.all([K.perchSay(q.wrong[key], 'confused', 'no'), q.hint ? q.hint(key) : null]);
          }
        });
      })
      .then(function (res) {
        return Promise.all([K.perchRight(q.say, res), q.cheer ? q.cheer() : null]);
      });
  }

  var Q1 = {
    ask: 's3Q1',
    opts: ['optPr', 'opt2Pr', 'optPrPlus2r'],
    right: 'optPr',
    say: 's3Right',
    wrong: { opt2Pr: 's3Wrong2pr', optPrPlus2r: 's3WrongPeri' },
    hint: function () { return Flow.anim(Beats.partPulse(left.arc, 2)); },
    cheer: function () {
      K.burstAt(left.c.x, left.c.y - left.r / 2);
      return Flow.anim(Beats.partPulse(left.arc, 2));
    }
  };
  var Q2 = {
    ask: 's4Q2',
    opts: ['optPr', 'optPrPlus2r', 'opt2PrPlus2r'],
    right: 'optPrPlus2r',
    say: 's4Right',
    wrong: { optPr: 's4WrongCurve', opt2PrPlus2r: 's4WrongBig' },
    hint: function () {
      return Promise.all([
        Flow.anim(Beats.partPulse(left.arc, 1)),
        Flow.anim(Beats.partPulse(left.flat, 1))
      ]);
    },
    cheer: function () {
      K.burstAt(left.c.x, left.c.y - left.r / 2);
      left.flat.classList.add('is-orange');
      return Promise.all([
        Flow.anim(Beats.partPulse(left.arc, 2)),
        Flow.anim(Beats.partPulse(left.flat, 2))
      ]);
    }
  };

  function pageCurved() {
    return askOnPerch(Q1)
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return K.perchClear(); });
  }
  function pagePerimeter() {
    return askOnPerch(Q2)
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return K.handOver(); });
  }

  function sceneSemi() {
    return pageThis().then(pageEdges).then(pageCurved).then(pagePerimeter);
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
    big = null; left = null; right = null;
  }
  function stage() {
    var prev = document.getElementById('figFormula');
    if (prev) { prev.setAttribute('hidden', ''); prev.textContent = ''; }
  }

  Pages.addSection({
    name: 'Semicircle',
    scenes: [{ name: 'Half a circle', play: sceneSemi }],
    build: build, parts: parts, wipe: wipe, reset: reset, stage: stage
  });
})(window);
