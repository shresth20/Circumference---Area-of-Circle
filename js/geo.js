/* ==========================================================================
 * geo.js -- circles on the board, built from centre and radius
 * --------------------------------------------------------------------------
 * Every circle in the lesson is one group made here: the fill, the ring
 * drawn as a PATH (so the dash trick can draw it round, and a cut can open
 * it at a chosen angle), and a wide unpainted hit ring for the taps.
 * Everything else a page puts on a figure -- a radius, a label, a dot, a
 * dock box, a ruler, a sector -- is made by the helpers below from the
 * figure's own geometry, so nothing can drift from the centre it belongs to.
 *
 * Angles are in radians, 0 to the right, positive clockwise (SVG's y runs
 * down). The figure's units are the one SVG's 1000 x 420 viewBox.
 *
 *   Geo.circle(host, c, r, o)        -> { g, fill, ring, hit, set(c, r) }
 *   Geo.arcPath(c, r, a0, a1)        an arc, a0 -> a1 clockwise
 *   Geo.sectorPath(c, r, a0, a1)     the wedge between two radii
 *   Geo.unrollPts(B, R, t, n)        the boundary part-way unrolled
 *   Geo.line / label / dot / box / pointerTo / measure / ruler / handle
 *
 * Load order: before js/animations.js
 * ========================================================================== */
(function (global) {
  'use strict';

  var NS = 'http://www.w3.org/2000/svg';
  var TAU = Math.PI * 2;

  function round2(n) { return Math.round(n * 100) / 100; }
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    if (attrs) Object.keys(attrs).forEach(function (k) { if (attrs[k] != null) e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }

  /* ---- vectors ------------------------------------------------------------ */
  function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
  function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
  function mul(a, k) { return { x: a.x * k, y: a.y * k }; }
  function len(v) { return Math.sqrt(v.x * v.x + v.y * v.y); }
  function unit(v) { var L = len(v) || 1; return { x: v.x / L, y: v.y / L }; }
  function perp(v) { return { x: -v.y, y: v.x }; }
  function lerp(a, b, t) { return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t }; }
  function mid(a, b) { return lerp(a, b, 0.5); }
  function dist(a, b) { return len(sub(a, b)); }
  function polar(c, r, a) { return { x: c.x + r * Math.cos(a), y: c.y + r * Math.sin(a) }; }
  function angleOf(c, p) { return Math.atan2(p.y - c.y, p.x - c.x); }

  function pathOf(pts, open) {
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + round2(p.x) + ' ' + round2(p.y); }).join(' ');
    return open ? d : d + ' Z';
  }
  function seg(a, b) { return 'M' + round2(a.x) + ' ' + round2(a.y) + ' L' + round2(b.x) + ' ' + round2(b.y); }

  /* ---- arcs ----------------------------------------------------------------
     a0 -> a1, clockwise on screen. Spans of pi or more go in two pieces: a
     single SVG arc cannot be a full turn, and the large-arc flag is easier
     to never need. */
  function arcPath(c, r, a0, a1) {
    var span = a1 - a0;
    var parts = Math.max(1, Math.ceil(Math.abs(span) / (Math.PI * 0.9)));
    var p0 = polar(c, r, a0);
    var d = 'M' + round2(p0.x) + ' ' + round2(p0.y);
    for (var i = 1; i <= parts; i++) {
      var p = polar(c, r, a0 + span * i / parts);
      d += ' A' + round2(r) + ' ' + round2(r) + ' 0 0 ' + (span >= 0 ? 1 : 0) + ' ' + round2(p.x) + ' ' + round2(p.y);
    }
    return d;
  }
  function circlePath(c, r, from) {
    var a0 = from == null ? -Math.PI / 2 : from;
    return arcPath(c, r, a0, a0 + TAU);
  }
  function sectorPath(c, r, a0, a1) {
    var p0 = polar(c, r, a0);
    return 'M' + round2(c.x) + ' ' + round2(c.y) +
           ' L' + round2(p0.x) + ' ' + round2(p0.y) + ' ' +
           arcPath(c, r, a0, a1).replace(/^M[^A]+/, '') +
           ' Z';
  }
  /* A semicircle standing on its flat side: the arc over the diameter. */
  function semiPath(c, r, open) {
    var a = { x: c.x - r, y: c.y }, b = { x: c.x + r, y: c.y };
    var d = 'M' + round2(a.x) + ' ' + round2(a.y) +
            ' A' + round2(r) + ' ' + round2(r) + ' 0 0 1 ' + round2(b.x) + ' ' + round2(b.y);
    return open ? d : d + ' Z';
  }

  /* ---- the boundary, part-way unrolled --------------------------------------
     The circle's boundary keeps its length 2πR while its curvature eases to
     nothing: at time t it is an arc of radius R/(1-t) through the anchor B
     (the point opposite the cut), and at t = 1 it is the straight line of
     length 2πR centred on B. The cut's two ends are the polyline's ends. */
  function unrollPts(B, R, t, n) {
    var pts = [];
    var N = n || 96;
    var L = TAU * R;
    var tt = Math.min(t, 0.999);
    var Rt = R / (1 - tt);
    var cx = B.x, cy = B.y - Rt;             /* the arc's centre, above B */
    for (var i = 0; i <= N; i++) {
      var s = (i / N - 0.5) * L;             /* arc length from B          */
      var th = s / Rt;                       /* angle from the bottom      */
      pts.push({ x: cx + Rt * Math.sin(th), y: cy + Rt * Math.cos(th) });
    }
    if (t >= 1) {
      return [{ x: B.x - L / 2, y: B.y }, { x: B.x + L / 2, y: B.y }];
    }
    return pts;
  }

  /* ---- the circle ---------------------------------------------------------- */
  function circle(host, c, r, opts) {
    var o = opts || {};
    var g = el('g', { 'class': 'cg' + (o.cls ? ' ' + o.cls : '') });
    var s = {
      g: g, c: { x: c.x, y: c.y }, r: r,
      fill: el('circle', { 'class': 'cg__fill' + (o.fillCls ? ' ' + o.fillCls : '') }, g),
      ring: el('path', { 'class': 'cg__ring' + (o.ringCls ? ' ' + o.ringCls : '') }, g),
      hit: null,
      extras: []
    };
    if (o.hit) {
      s.hit = el('path', { 'class': 'cg__hit', role: 'button', tabindex: -1 }, g);
      s.hit.setAttribute('aria-label', global.T ? global.T('a11yEdge') : 'The edge');
    }
    s.keep = function (extra) { if (extra && extra.layout) s.extras.push(extra); return extra; };
    s.set = function (c2, r2) {
      if (c2) s.c = { x: c2.x, y: c2.y };
      if (r2 != null) s.r = r2;
      s.fill.setAttribute('cx', round2(s.c.x));
      s.fill.setAttribute('cy', round2(s.c.y));
      s.fill.setAttribute('r', round2(s.r));
      s.ring.setAttribute('d', circlePath(s.c, s.r, o.from));
      if (s.hit) s.hit.setAttribute('d', circlePath(s.c, s.r, o.from));
      s.extras.forEach(function (x) { x.layout(s); });
    };
    s.at = function (a) { return polar(s.c, s.r, a); };
    s.set(c, r);
    s.parts = function () { return [g]; };
    if (host) host.appendChild(g);
    return s;
  }

  /* ---- marks ---------------------------------------------------------------- */

  /* A word on the figure. o: cls, anchor, dy/dx; at a point (o.at, a point
     or a function). Hands back the <text>, with .layout. */
  function label(host, text, o) {
    o = o || {};
    var t = el('text', { 'class': 'figure-label cg__label' + (o.cls ? ' ' + o.cls : ''),
                         'text-anchor': o.anchor || 'middle', 'dominant-baseline': 'middle' }, host);
    t.textContent = text;
    t.layout = function () {
      var p = typeof o.at === 'function' ? o.at() : (o.at || { x: 0, y: 0 });
      t.setAttribute('x', round2(p.x + (o.dx || 0)));
      t.setAttribute('y', round2(p.y + (o.dy || 0)));
    };
    t.layout();
    return t;
  }

  /* A straight mark: a radius, a diameter, an edge. a and b may be functions. */
  function line(host, a, b, o) {
    o = o || {};
    var p = el('path', { 'class': 'cg__line' + (o.cls ? ' ' + o.cls : '') }, host);
    p.layout = function () {
      var A = typeof a === 'function' ? a() : a, B = typeof b === 'function' ? b() : b;
      p.setAttribute('d', seg(A, B));
    };
    p.layout();
    return p;
  }

  /* A glowing point: the halo breathing under a bright core, and a
     finger-sized hit area. o: cls, r, hit. */
  function dot(host, p, o) {
    o = o || {};
    var g = el('g', { 'class': 'cg__dot' + (o.cls ? ' ' + o.cls : '') }, host);
    var d = { g: g, halo: el('circle', { 'class': 'cg__dot-halo', r: (o.r || 7) * 2.4 }, g),
              core: el('circle', { 'class': 'cg__dot-core', r: o.r || 7 }, g),
              hit: o.hit ? el('circle', { 'class': 'cg__dot-hit', r: 30, role: 'button', tabindex: -1 }, g) : null, p: p };
    if (d.hit) d.hit.setAttribute('aria-label', global.T ? global.T('a11yDot') : 'A point');
    d.layout = function () {
      var q = typeof p === 'function' ? p() : p;
      d.p = q;
      [d.halo, d.core, d.hit].forEach(function (c) { if (c) { c.setAttribute('cx', round2(q.x)); c.setAttribute('cy', round2(q.y)); } });
    };
    d.layout();
    return d;
  }

  /* A dock box a name lands in: a dashed rounded rect, the word unseen until
     it is filled. o: cls (ink), w, h. Hands back { g, rect, text, centre }. */
  function box(host, p, o) {
    o = o || {};
    var g = el('g', { 'class': 'cg__boxg' }, host);
    var w = o.w || 170, hh = o.h || 52;
    var b = { g: g, w: w, h: hh, centre: p };
    b.rect = el('rect', { 'class': 'cg__box' + (o.cls ? ' ' + o.cls : ''), width: w, height: hh, rx: 12 }, g);
    b.text = el('text', { 'class': 'figure-label cg__box-text', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, g);
    b.layout = function () {
      var q = typeof p === 'function' ? p() : p;
      b.centre = q;
      b.rect.setAttribute('x', round2(q.x - w / 2));
      b.rect.setAttribute('y', round2(q.y - hh / 2));
      b.text.setAttribute('x', round2(q.x));
      b.text.setAttribute('y', round2(q.y + 1));
    };
    b.layout();
    return b;
  }

  /* The dotted pointer from a box to the mark it names, with a small head. */
  function pointerTo(host, from, to, o) {
    o = o || {};
    var g = el('g', {}, host);
    var p = { g: g,
              line: el('path', { 'class': 'cg__pointer' + (o.cls ? ' ' + o.cls : '') }, g),
              head: el('path', { 'class': 'cg__pointer-head' + (o.cls ? ' ' + o.cls : '') }, g) };
    p.layout = function () {
      var A = typeof from === 'function' ? from() : from;
      var B = typeof to === 'function' ? to() : to;
      p.line.setAttribute('d', seg(A, B));
      var u = unit(sub(B, A)), v = perp(u), sz = o.head || 10;
      var base = sub(B, mul(u, sz));
      p.head.setAttribute('d', pathOf([B, add(base, mul(v, sz * 0.55)), add(base, mul(v, -sz * 0.55))]));
    };
    p.layout();
    p.parts = function () { return [p.line, p.head]; };
    return p;
  }

  /* A double-headed measure between two points, with ticks. */
  function measure(host, a, b, o) {
    o = o || {};
    var p = el('path', { 'class': 'cg__measure' + (o.cls ? ' ' + o.cls : '') }, host);
    p.layout = function () {
      var A = typeof a === 'function' ? a() : a, B = typeof b === 'function' ? b() : b;
      var u = unit(sub(B, A)), v = perp(u), sz = o.head || 9;
      function arrow(tip, dir) {
        var base = add(tip, mul(dir, sz));
        return seg(tip, add(base, mul(v, sz * 0.6))) + ' ' + seg(tip, add(base, mul(v, -sz * 0.6)));
      }
      p.setAttribute('d', seg(A, B) + ' ' + arrow(A, u) + ' ' + arrow(B, mul(u, -1)));
    };
    p.layout();
    return p;
  }

  /* ---- the ruler --------------------------------------------------------------
     A warm wooden ruler from `origin`, `cm` centimetres long at `k` figure
     units per cm, numbered 0..cm. Hands back { g, set(cm) } -- set() changes
     how many centimetres of it are shown (the body grows, ticks appear). */
  function ruler(host, origin, k, cm, o) {
    o = o || {};
    var g = el('g', { 'class': 'cg__ruler' }, host);
    var H = o.h || 44;
    var body = el('rect', { 'class': 'cg__ruler-body', x: origin.x - 8, y: origin.y, height: H, rx: 6 }, g);
    var marks = el('g', {}, g);
    var r = { g: g, body: body, cm: 0 };
    r.set = function (n) {
      r.cm = n;
      body.setAttribute('width', 16 + n * k);
      marks.textContent = '';
      for (var i = 0; i <= n; i++) {
        var x = origin.x + i * k;
        el('path', { 'class': 'cg__ruler-tick', d: 'M' + round2(x) + ' ' + round2(origin.y) + ' V' + round2(origin.y + (i % 1 === 0 ? 14 : 9)) }, marks);
        var t = el('text', { 'class': 'cg__ruler-num', x: round2(x), y: round2(origin.y + 32) }, marks);
        t.textContent = String(i);
        /* half-centimetre ticks, quieter */
        if (i < n) el('path', { 'class': 'cg__ruler-tick', d: 'M' + round2(x + k / 2) + ' ' + round2(origin.y) + ' V' + round2(origin.y + 8) }, marks);
      }
    };
    r.set(cm);
    return r;
  }

  /* The drag handle on a point: a halo, a core, and two little arrows. */
  function handle(host, p, o) {
    o = o || {};
    var g = el('g', { 'class': 'cg__handle', role: 'button', tabindex: -1 }, host);
    g.setAttribute('aria-label', global.T ? global.T('a11yHandle') : 'Drag');
    var h = { g: g,
              halo: el('circle', { 'class': 'cg__handle-halo', r: 30 }, g),
              core: el('circle', { 'class': 'cg__handle-core', r: 13 }, g),
              arrows: el('path', { 'class': 'cg__handle-arrows' }, g),
              hit: el('circle', { 'class': 'cg__dot-hit', r: 40 }, g),
              p: p };
    h.layout = function () {
      var q = typeof p === 'function' ? p() : p;
      h.p = q;
      [h.halo, h.core, h.hit].forEach(function (c) { c.setAttribute('cx', round2(q.x)); c.setAttribute('cy', round2(q.y)); });
      var x = q.x, y = q.y;
      h.arrows.setAttribute('d',
        'M' + (x - 24) + ' ' + y + ' l7 -6 M' + (x - 24) + ' ' + y + ' l7 6 M' + (x - 24) + ' ' + y + ' h10 ' +
        'M' + (x + 24) + ' ' + y + ' l-7 -6 M' + (x + 24) + ' ' + y + ' l-7 6 M' + (x + 24) + ' ' + y + ' h-10');
    };
    h.layout();
    return h;
  }

  global.Geo = {
    NS: NS, TAU: TAU, el: el, round2: round2,
    add: add, sub: sub, mul: mul, len: len, unit: unit, perp: perp, lerp: lerp, mid: mid, dist: dist,
    polar: polar, angleOf: angleOf, pathOf: pathOf, seg: seg,
    arcPath: arcPath, circlePath: circlePath, sectorPath: sectorPath, semiPath: semiPath, unrollPts: unrollPts,
    circle: circle, label: label, line: line, dot: dot, box: box, pointerTo: pointerTo,
    measure: measure, ruler: ruler, handle: handle
  };
})(window);
