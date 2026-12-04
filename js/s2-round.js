/* ==========================================================================
 * s2-round.js -- the distance all around (deck pages 15-30)
 * --------------------------------------------------------------------------
 * Interlude: "We have recalled the parts of the circle." / "Now! Let's
 * measure the distance all around the circle."
 *
 * Page 1. A fresh circle (outline only). "How do we measure the distance
 * all around?" -- "A ruler can't bend. Let's cut along the circle's
 * boundary and straighten it!" -- "Tap anywhere on the circle's edge to cut
 * it." The tap puts two bright ends on the rim; the cut turns to the top,
 * and the boundary unrolls -- its curvature easing to nothing while its
 * length never changes -- into a straight line along the bottom.
 *
 * Page 2. "Let's measure it." A ruler slides under the line and grows --
 * "Keep the ruler along the line…" -- to its end: "The line is 22 cm long!"
 *
 * Page 3. The ruler goes; the measure arrows span the line, and a small
 * circle reappears above it: "This line is 22 cm long. So the distance all
 * around the circle is also 22 cm!"
 *
 * Page 4. The circle again, whole. The bird hops off the header, walks once
 * around the rim as an orange trace follows it, and names it: "The distance
 * around a circular region is known as its circumference."
 * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, G = global.Geo, W = global.W, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s2-round.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var BEAT = K.BEAT, SHORT = K.SHORT, LOOK = K.LOOK;

  /* ---- the layout -------------------------------------------------------------
     The circle in the middle; its boundary unrolls to a line through B at
     the stage's foot. 22 cm at KCM units/cm = 2πR, so R = 22 * KCM / 2π. */
  var KCM = 40;                                /* figure units per cm        */
  var LINE_LEN = 22 * KCM;                     /* 880 units                  */
  var R = LINE_LEN / G.TAU;                    /* ~140 units                 */
  var C0 = { x: 500, y: 178 };
  var B = { x: 500, y: C0.y + R + 14 };        /* where the line lands       */
  var RULER_Y = B.y + 16;

  var dom = null, group = null, layerNodes = [];
  var s = null, tape = null, ends = null, arc = null, walkSlot = null;
  var rulerObj = null, measureMark = null, measureLbl = null, small = null;

  function build(kit) {
    dom = kit.dom();
    group = document.getElementById('figRound');
  }
  function clientOf(p) {
    var pt = dom.figure.createSVGPoint();
    pt.x = p.x; pt.y = p.y;
    var m = dom.figure.getScreenCTM();
    var q = m ? pt.matrixTransform(m) : pt;
    return { x: q.x, y: q.y };
  }

  function buildFigure() {
    if (s) return;
    group.removeAttribute('hidden');
    s = G.circle(group, C0, R, { hit: true });
    tape = G.el('path', { 'class': 'cg__tape' }, group);
    ends = [G.el('circle', { 'class': 'cg__end', r: 7 }, group),
            G.el('circle', { 'class': 'cg__end', r: 7 }, group)];
    arc = G.el('path', { 'class': 'cg__arc' }, group);
  }

  /* ---- page 1: cut and unroll ------------------------------------------------- */
  function tapToCut() {
    var live = true, cutAt = null, stopHand = null, touched = false;
    group.classList.add('is-live');
    s.hit.setAttribute('tabindex', '0');
    function onTap(ev) {
      if (!live) return;
      live = false;
      touched = true;
      if (ev.clientX != null) {
        K.ripple(ev, s.hit);
        var pt = dom.figure.createSVGPoint();
        pt.x = ev.clientX; pt.y = ev.clientY;
        var m = dom.figure.getScreenCTM();
        var q = m ? pt.matrixTransform(m.inverse()) : { x: C0.x, y: C0.y - R };
        cutAt = G.angleOf(C0, q);
      } else {
        cutAt = -Math.PI / 2;
      }
      Beats.pop();
      dom.gate.dispatchEvent(new MouseEvent('click'));
    }
    function onKey(ev) {
      if (ev.key !== 'Enter' && ev.key !== ' ') return;
      ev.preventDefault();
      onTap({});
    }
    s.hit.addEventListener('click', onTap);
    s.hit.addEventListener('keydown', onKey);
    K.quiet(Flow.wait(K.NUDGE_AFTER).then(function () {
      if (live && !touched) stopHand = W.handNudge(null, function () {
        var q = clientOf(G.polar(C0, R, -Math.PI / 2));
        return { x: q.x, y: q.y, h: 56 };
      });
    }));
    function off() {
      live = false;
      if (stopHand) { stopHand(); stopHand = null; }
      s.hit.removeEventListener('click', onTap);
      s.hit.removeEventListener('keydown', onKey);
      s.hit.setAttribute('tabindex', '-1');
      s.hit.classList.add('is-done');
      group.classList.remove('is-live');
    }
    return Flow.once(dom.gate, { auto: true }).then(function () {
      off();
      return cutAt == null ? -Math.PI / 2 : cutAt;
    }, function (err) { off(); throw err; });
  }

  /* The cut slides to the top: the ring's starting angle (where its two cut
     ends sit) eased from the tapped angle to -90 degrees. */
  function cutToTop(a0) {
    var gap = 0.045;                           /* the cut, slightly open     */
    function paint(a) {
      s.ring.setAttribute('d', G.arcPath(C0, R, a + gap, a + G.TAU - gap));
      var p0 = G.polar(C0, R, a + gap), p1 = G.polar(C0, R, a - gap);
      ends[0].setAttribute('cx', G.round2(p0.x)); ends[0].setAttribute('cy', G.round2(p0.y));
      ends[1].setAttribute('cx', G.round2(p1.x)); ends[1].setAttribute('cy', G.round2(p1.y));
    }
    paint(a0);
    M.set(ends, { opacity: 1 });
    var top = -Math.PI / 2;
    /* the short way round */
    var d = top - a0;
    while (d > Math.PI) d -= G.TAU;
    while (d < -Math.PI) d += G.TAU;
    if (Math.abs(d) < 0.02) return Promise.resolve();
    var run = { a: a0 };
    return Flow.anim(M.to(run, {
      a: a0 + d, duration: M.dur(0.6), ease: 'power2.inOut',
      onUpdate: function () { paint(run.a); }
    }));
  }

  /* The boundary unrolls: one tween, the polyline redrawn each frame. */
  function unroll() {
    var run = { t: 0 };
    function paint() {
      var pts = G.unrollPts(B, R, run.t, 96);
      tape.setAttribute('d', G.pathOf(pts, true));
      var a = pts[0], b = pts[pts.length - 1];
      ends[0].setAttribute('cx', G.round2(b.x)); ends[0].setAttribute('cy', G.round2(b.y));
      ends[1].setAttribute('cx', G.round2(a.x)); ends[1].setAttribute('cy', G.round2(a.y));
    }
    /* the drawn ring gives way to the tape in the same frame */
    M.set(s.ring, { opacity: 0 });
    M.set(tape, { opacity: 1 });
    /* the tape starts as the circle: its anchor is the circle's bottom */
    var lift = { y: B.y - (C0.y + R) };        /* tiny settle onto the line  */
    paint();
    return Flow.anim(M.to(run, {
      t: 1, duration: M.dur(1.8), ease: 'power2.inOut',
      onUpdate: paint
    })).then(function () { paint(); });
  }

  function pageCut() {
    return K.interlude(['w3Done', 'r0Intro'])
      .then(function () {
        buildFigure();
        return Flow.anim(Beats.drawCircle(s, { time: 1.1, fill: false }));
      })
      .then(function () { return K.say('r1Ask'); })
      .then(function () { return K.say('r2Ruler'); })
      .then(function () { return K.say('r2Tap'); })
      .then(tapToCut)
      .then(cutToTop)
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return K.lineAway(); })
      .then(unroll)
      .then(function () { return Flow.wait(SHORT); })
      .then(function () { return K.autoTurn(600); });
  }

  /* ---- page 2: the ruler ------------------------------------------------------ */
  function growRuler(from, to, seconds) {
    var run = { n: from };
    var shown = from;
    rulerObj.set(from);
    return Flow.anim(M.to(run, {
      n: to, duration: M.dur(seconds), ease: 'power1.inOut',
      onUpdate: function () {
        var n = Math.round(run.n);
        if (n !== shown) { shown = n; rulerObj.set(n); Beats.pop(); }
      }
    })).then(function () { rulerObj.set(to); });
  }
  function pageMeasure() {
    return K.say('r3Measure')
      .then(function () {
        rulerObj = G.ruler(group, { x: B.x - LINE_LEN / 2, y: RULER_Y }, KCM, 3, {});
        return Flow.anim(M.fromTo(rulerObj.g, { opacity: 0, y: 14 },
          { opacity: 1, y: 0, duration: M.dur(0.5), ease: 'power2.out' }));
      })
      .then(function () {
        var grown = K.onPhrase('r3Keep', 'along', function () { return growRuler(3, 11, 1.2); });
        return Promise.all([K.say('r3Keep'), grown]);
      })
      .then(function () { return growRuler(11, 22, 1.4); })
      .then(function () {
        var cap = W.caption(dom.layer, T('lbl22'), { cls: 'is-orange', left: 80, top: 86 });
        layerNodes.push(cap);
        return Promise.all([K.say('r3Is22', 'happy'), Flow.anim(Beats.ruleIn(cap))]);
      })
      .then(function () { return Flow.wait(LOOK); })
      .then(function () { return K.autoTurn(600); });
  }

  /* ---- page 3: so the circle is 22 cm around ---------------------------------- */
  function pageSame() {
    return Flow.anim(Beats.fadeTo([rulerObj.g].concat(layerNodes), 0, 0.4))
      .then(function () {
        layerNodes.forEach(function (n) { if (n.parentNode) n.parentNode.removeChild(n); });
        layerNodes = [];
        measureMark = G.measure(group, { x: B.x - LINE_LEN / 2, y: B.y + 34 }, { x: B.x + LINE_LEN / 2, y: B.y + 34 }, {});
        measureLbl = G.label(group, T('lbl22'), { at: { x: B.x, y: B.y + 66 } });
        small = G.circle(group, { x: 430, y: 150 }, 72, {});
        var smallLbl = G.label(group, T('lblAround'), { cls: 'is-orange', at: { x: 620, y: 150 }, anchor: 'start' });
        var acted = K.onPhrase('r4Same', 'circle', function () {
          return Flow.anim(Beats.showCircle(small, { fill: false }))
            .then(function () { return Flow.anim(Beats.labelIn(smallLbl)); });
        });
        var marks = K.onPhrase('r4Same', '22 cm long', function () {
          return Promise.all([
            Flow.anim(Beats.fadeIn(measureMark, 0.4)),
            Flow.anim(Beats.labelIn(measureLbl))
          ]);
        });
        return Promise.all([K.say('r4Same'), acted, marks]);
      })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.autoTurn(900); });
  }

  /* ---- page 4: the bird walks it round, and it is named ------------------------ */
  function walkAround() {
    var mascot = K.mascot();
    walkSlot = document.createElement('div');
    walkSlot.className = 'slot';
    walkSlot.style.left = '0';
    walkSlot.style.top = '0';
    walkSlot.style.height = '17%';
    walkSlot.style.aspectRatio = '1';
    walkSlot.style.position = 'absolute';
    dom.layer.appendChild(walkSlot);

    var layerBox = dom.layer.getBoundingClientRect();
    function place(a) {
      var rim = clientOf(G.polar(C0, R, a));
      var w = walkSlot.offsetWidth, h = walkSlot.offsetHeight;
      M.set(walkSlot, { x: rim.x - layerBox.left - w / 2, y: rim.y - layerBox.top - h * 0.94 });
    }
    place(-Math.PI / 2);
    mascot.placeIn(walkSlot);
    mascot.el.classList.remove('is-away');
    mascot.el.hidden = false;
    mascot.state('happy');

    var run = { t: 0 };
    var trace = Flow.anim(Beats.growLine(arc, 2.6, 'power1.inOut'));
    arc.setAttribute('d', G.circlePath(C0, R, -Math.PI / 2));
    var walked = Flow.anim(M.to(run, {
      t: 1, duration: M.dur(2.6), ease: 'power1.inOut',
      onUpdate: function () { place(-Math.PI / 2 + G.TAU * run.t); }
    }));
    return Promise.all([walked, trace]).then(function () {
      mascot.settle();
    });
  }
  function pageName() {
    return Flow.anim(Beats.marksOut([tape, ends[0], ends[1], measureMark, measureLbl, small.g].concat(
        Array.prototype.slice.call(group.querySelectorAll('.cg__label')))))
      .then(function () {
        /* the circle again, whole, in the middle */
        M.set(s.ring, { opacity: 1 });
        s.ring.setAttribute('d', G.circlePath(C0, R));
        return K.birdAway();
      })
      .then(walkAround)
      .then(function () {
        /* the bird back to the header; the trace stays lit */
        if (walkSlot && walkSlot.parentNode) {
          K.mascot().el.classList.add('is-away');
          walkSlot.parentNode.removeChild(walkSlot);
          walkSlot = null;
        }
        var card = W.card(dom.layer, { cls: 'card--rule card--line', left: 50, top: 76, centre: true });
        layerNodes.push(card.el);
        var row = card.row(T('r6Name'));
        row.el.innerHTML = W.html(T('r6Name')).replace('circumference',
          '<span class="k-orange">circumference</span>');
        M.set(card.el, { opacity: 1 });
        var acted = K.onPhrase('r6Name', 'circumference', function () {
          return Promise.all([
            Flow.anim(Beats.ruleIn(card.el)).then(function () { return row.show(); }),
            Flow.anim(Beats.partPulse(arc, 2))
          ]);
        });
        return Promise.all([K.say('r6Name'), acted]);
      })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.handOver(); });
  }

  function sceneRound() {
    return pageCut().then(pageMeasure).then(pageSame).then(pageName);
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
    if (walkSlot && walkSlot.parentNode) walkSlot.parentNode.removeChild(walkSlot);
    walkSlot = null;
    s = null; tape = null; ends = null; arc = null; rulerObj = null;
    measureMark = null; measureLbl = null; small = null;
  }
  /* A jump here: the warm-up's figure away; the page draws its own. */
  function stage() {
    var warm = document.getElementById('figWarm');
    if (warm) { warm.setAttribute('hidden', ''); warm.textContent = ''; }
  }

  Pages.addSection({
    name: 'Circumference',
    scenes: [{ name: 'All the way around', play: sceneRound }],
    build: build, parts: parts, wipe: wipe, reset: reset, stage: stage
  });
})(window);
