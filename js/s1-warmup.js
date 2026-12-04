/* ==========================================================================
 * s1-warmup.js -- the warm-up: recall the parts of the circle
 * --------------------------------------------------------------------------
 * The circle game's opening, replayed as a recall (deck pages 9-14):
 *
 * Page 1. The board opens and the circle is drawn by a pen -- the centre
 * dot lands, the green diameter and the orange radius grow on it. A dashed
 * orange box points at the radius; the three names wait in the tray.
 * "Drag the correct name into its box." A wrong name shakes the box amber
 * and slides home while the bird says why; Radius docks, the box turns
 * green, and the definition is set beside it.
 *
 * Page 2. A second box, pointing at the diameter, with the two names left.
 * Same flow; then the definition, and Continue.
 * ========================================================================== */
(function (global) {
  'use strict';

  var Flow = global.Flow, Beats = global.Beats, Pages = global.Pages, G = global.Geo, W = global.W, M = global.Motion;
  if (!Pages || !Pages.addSection) { console.error('s1-warmup.js: load js/pages.js first.'); return; }
  var K = Pages.kit;
  function T(k, r) { return global.T ? global.T(k, r) : k; }
  var BEAT = K.BEAT, SHORT = K.SHORT;

  /* ---- the layout ------------------------------------------------------------
     The circle on the left; the two dock boxes on the right, the radius's
     above the diameter's, each with a dotted pointer to its line. */
  var C0 = { x: 275, y: 222 }, R = 158;
  var A_RAD = -12 * Math.PI / 180;        /* the radius, to the right        */
  var A_DIA = -118 * Math.PI / 180;       /* the diameter, upper-left end    */
  var BOX_RAD = { x: 610, y: 118 };
  var BOX_DIA = { x: 610, y: 330 };
  var NAMES = ['lblDiameter', 'lblCentre', 'lblRadius'];

  var dom = null, group = null, layerNodes = [];
  var s = null, centreDot = null, radius = null, diameter = null;
  var boxRad = null, boxDia = null, ptrRad = null, ptrDia = null;
  var radLbl = null, diaLbl = null;

  function build(kit) {
    dom = kit.dom();
    group = document.getElementById('figWarm');
  }

  function buildFigure() {
    if (s) return;
    group.removeAttribute('hidden');
    s = G.circle(group, C0, R, {});
    diameter = G.line(group, G.polar(C0, R, A_DIA), G.polar(C0, R, A_DIA + Math.PI), { cls: 'is-green' });
    radius = G.line(group, C0, G.polar(C0, R, A_RAD), { cls: 'is-orange' });
    centreDot = G.dot(group, C0, { cls: 'is-blue', r: 6 });
    /* the boxes and their pointers */
    boxRad = G.box(group, BOX_RAD, {});
    ptrRad = G.pointerTo(group, { x: BOX_RAD.x - 100, y: BOX_RAD.y + 14 },
                         G.add(G.polar(C0, R * 0.55, A_RAD), { x: 0, y: -10 }), {});
    boxDia = G.box(group, BOX_DIA, { cls: 'is-grey' });
    ptrDia = G.pointerTo(group, { x: BOX_DIA.x - 100, y: BOX_DIA.y - 10 },
                         G.add(G.polar(C0, R * 0.62, A_DIA + Math.PI), { x: 12, y: 0 }), { cls: 'is-grey' });
  }

  /* ======================================================================
   * A name dragged into a box
   * ----------------------------------------------------------------------
   * The chips are the tray's buttons (DOM); the box is on the figure (SVG).
   * A chip follows the pointer by transform, so the tray never reflows. A
   * release inside the box answers it: the right name docks (the chip is
   * spent, the box fills with the word and turns green), a wrong one slides
   * home while the box shakes amber and the bird says why. A chip can also
   * be picked with a tap and dropped with a tap on the box. Resolves
   * { tries, auto } as every ask in the game does.
   * ====================================================================== */
  function boxCentreClient(box) {
    var r = box.rect.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, h: r.height };
  }
  function dragInto(box, rightName, o) {
    o = o || {};
    var chips = K.chips().filter(function (c) { return !c.classList.contains('is-docked'); });
    var live = true, busy = false, press = null, picked = null, tries = 0, auto = false, done = false;
    var stopHand = null, touched = false;

    function fill(asRight) {
      box.text.textContent = T(rightName);
      box.rect.classList.add('is-filled', 'is-right');
      M.set(box.text, { opacity: 1 });
      if (!asRight) return;
      Beats.sfx('correct');
      var q = box.centre;
      K.burstAt(q.x, q.y);
      K.quiet(Flow.anim(Beats.markRight(box.rect, q.x + ' ' + q.y)));
    }
    function dockChip(chip) {
      chip.classList.add('is-docked', 'is-done');
      chip.classList.remove('is-picked', 'is-lifted');
    }
    function announce() { dom.gate.dispatchEvent(new MouseEvent('click')); }

    function accept(chip) {
      if (done) return;
      done = true; live = false;
      dockChip(chip);
      fill(true);
      announce();
    }
    function refuse(chip) {
      busy = true;
      chip.classList.remove('is-picked', 'is-lifted');
      K.quiet(Flow.anim(Beats.chipHome(chip)));
      var said = o.onWrong ? o.onWrong(chip.dataset.name, tries) : null;
      K.quiet(Promise.all([Flow.anim(Beats.markWrong(box.rect)), said]).then(function () {
        box.rect.classList.remove('is-wrong');
        busy = false;
      }, function () { box.rect.classList.remove('is-wrong'); busy = false; }));
    }
    function over(x, y) {
      var b = boxCentreClient(box);
      return Math.abs(x - b.x) < b.w * 0.75 && Math.abs(y - b.y) < b.h * 1.2;
    }
    function moved() {
      touched = true;
      if (stopHand) { stopHand(); stopHand = null; }
    }

    function onDown(ev) {
      if (!live || busy || press) return;
      var chip = ev.currentTarget;
      if (chip.classList.contains('is-docked')) return;
      if (ev.cancelable) ev.preventDefault();
      press = { chip: chip, id: ev.pointerId, x0: ev.clientX, y0: ev.clientY, moved: false };
      try { chip.setPointerCapture(ev.pointerId); } catch (e) {}
      chip.classList.add('is-lifted');
      moved();
    }
    function onMove(ev) {
      if (!press || ev.pointerId !== press.id) return;
      var dx = ev.clientX - press.x0, dy = ev.clientY - press.y0;
      if (Math.abs(dx) + Math.abs(dy) > 4) press.moved = true;
      M.set(press.chip, { x: dx, y: dy });
      box.rect.classList.toggle('is-near', over(ev.clientX, ev.clientY));
    }
    function onUp(ev) {
      if (!press || ev.pointerId !== press.id) return;
      var p = press; press = null;
      var chip = p.chip;
      box.rect.classList.remove('is-near');
      chip.classList.remove('is-lifted');
      if (!p.moved) {
        /* a tap: picked up (or put down) */
        picked = picked === chip ? null : chip;
        chips.forEach(function (c) { c.classList.toggle('is-picked', c === picked); });
        return;
      }
      if (!live || busy) { K.quiet(Flow.anim(Beats.chipHome(chip))); return; }
      if (over(ev.clientX, ev.clientY)) {
        tries++;
        if (chip.dataset.name === rightName) accept(chip);
        else refuse(chip);
      } else {
        K.quiet(Flow.anim(Beats.chipHome(chip)));
      }
    }
    function onCancel(ev) {
      if (press && ev.pointerId === press.id) {
        var chip = press.chip; press = null;
        chip.classList.remove('is-lifted');
        K.quiet(Flow.anim(Beats.chipHome(chip)));
      }
    }
    function onBoxTap() {
      if (!live || busy || !picked) return;
      moved();
      var chip = picked; picked = null;
      chip.classList.remove('is-picked');
      tries++;
      if (chip.dataset.name === rightName) accept(chip);
      else refuse(chip);
    }

    chips.forEach(function (c) {
      c.addEventListener('pointerdown', onDown);
      c.classList.remove('is-done');
    });
    document.addEventListener('pointermove', onMove);
    document.addEventListener('pointerup', onUp);
    document.addEventListener('pointercancel', onCancel);
    box.rect.addEventListener('click', onBoxTap);
    group.classList.add('is-live');

    /* the hand shows the move once; and again if nothing happens */
    K.quiet(Flow.wait(K.NUDGE_AFTER).then(function () {
      if (live && !touched) stopHand = K.dragGuide(box.rect);
    }));

    function off() {
      live = false;
      if (stopHand) { stopHand(); stopHand = null; }
      chips.forEach(function (c) {
        c.removeEventListener('pointerdown', onDown);
        c.classList.remove('is-picked', 'is-lifted');
      });
      document.removeEventListener('pointermove', onMove);
      document.removeEventListener('pointerup', onUp);
      document.removeEventListener('pointercancel', onCancel);
      box.rect.removeEventListener('click', onBoxTap);
      group.classList.remove('is-live');
    }
    return Flow.once(dom.gate, { auto: true }).then(function () {
      if (!done) {         /* a skip: the right name put in for the learner */
        auto = true;
        var chip = chips.filter(function (c) { return c.dataset.name === rightName; })[0];
        if (chip) dockChip(chip);
        fill(false);
      }
      off();
      return { tries: tries, auto: auto };
    }, function (err) { off(); throw err; });
  }

  /* The definition, set beside the box. */
  function defCard(key, topPct) {
    var card = W.card(dom.layer, { cls: 'card--msg card--line', left: 70, top: topPct });
    layerNodes.push(card.el);
    var row = card.row(T(key));
    M.set(card.el, { opacity: 1 });
    return Flow.anim(Beats.cardIn(card.el)).then(function () { return row.show(); });
  }

  /* ---- page 1: the radius ----------------------------------------------------- */
  function pageRadius() {
    return K.openBoard()
      .then(function () {
        buildFigure();
        return Flow.anim(Beats.drawCircle(s, { time: 1.1 }));
      })
      .then(function () { return Flow.anim(Beats.dotIn(centreDot)); })
      .then(function () { return Flow.anim(Beats.growLine(diameter, 0.5)); })
      .then(function () { return Flow.anim(Beats.growLine(radius, 0.45)); })
      .then(function () { return Flow.wait(SHORT); })
      .then(function () {
        /* the box and its pointer arrive as the bird asks */
        var acted = K.onPhrase('w1Drag', 'box', function () {
          return Promise.all([
            Flow.anim(Beats.fadeIn([boxRad.rect].concat(ptrRad.parts()), 0.4)),
            Flow.anim(Beats.partPulse(radius, 2))
          ]);
        });
        return Promise.all([K.say('w1Drag'), acted]);
      })
      .then(function () {
        K.chips(K.buildChips(dom.tray, K.shuffle(NAMES)));
        return Flow.anim(Beats.trayIn(dom.tray, K.chips()));
      })
      .then(function () {
        return dragInto(boxRad, 'lblRadius', {
          onWrong: function (name, tries) {
            if (name === 'lblCentre') return K.say('w1WrongCentre', 'confused');
            if (name === 'lblDiameter') return K.say('w1WrongDiameter', 'confused');
            return K.say('w1Hint', 'confused');
          }
        });
      })
      .then(function () {
        return Promise.all([K.say('w1Right', 'happy'), defCard('w1Def', 16)]);
      })
      .then(function () { return K.autoTurn(900); });
  }

  /* ---- page 2: the diameter --------------------------------------------------- */
  function pageDiameter() {
    return Promise.resolve()
      .then(function () {
        var acted = K.onPhrase('w1Drag', 'box', function () {
          return Promise.all([
            Flow.anim(Beats.fadeIn([boxDia.rect].concat(ptrDia.parts()), 0.4)),
            Flow.anim(Beats.partPulse(diameter, 2))
          ]);
        });
        return Promise.all([K.say('w1Drag'), acted]);
      })
      .then(function () {
        return dragInto(boxDia, 'lblDiameter', {
          onWrong: function (name) {
            if (name === 'lblCentre') return K.say('w2WrongCentre', 'confused');
            return K.say('w2Hint', 'confused');
          }
        });
      })
      .then(function () {
        return Promise.all([K.say('w2Right', 'happy'), defCard('w2Def', 62)]);
      })
      .then(function () { return Flow.wait(BEAT); })
      .then(function () { return K.handOver(); })
      .then(function () {
        return Flow.anim(Beats.trayOut(dom.tray, K.chips()));
      });
  }

  function sceneWarm() {
    return pageRadius().then(pageDiameter);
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
    s = null; centreDot = null; radius = null; diameter = null;
    boxRad = null; boxDia = null; ptrRad = null; ptrDia = null;
    radLbl = null; diaLbl = null;
  }
  function stage() { /* the scene opens the board itself */ }

  Pages.addSection({
    name: 'Warm-up',
    scenes: [{ name: 'Parts of the circle', play: sceneWarm }],
    build: build, parts: parts, wipe: wipe, reset: reset, stage: stage
  });
})(window);
