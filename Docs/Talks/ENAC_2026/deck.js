/* Minimal, dependency-free slide engine for the ENAC deck (HTML twin of ENAC_2026.pdf).

   Overlays mimic beamer:
     data-on="2-"   like \pause / \onslide<2->  : hidden but keeps its space
     data-only="2"  like \only<2>               : removed from the layout
   Specs: "n", "n-", "n-m", "-m", comma separated.
   One "page" = one slide at one overlay step, so page numbers match the PDF pages.

   Keys: Right / Down / PageDown / Space / Enter / n  -> next
         Left / Up / PageUp / Backspace / p          -> previous
         Home / End, digits + Enter = go to PDF page, f or F5 = full screen, b or . = black screen
   Videos start when their slide is shown; click a video to pause / resume. */

(function () {
  'use strict';
  var W = 1280, H = 960;
  var deck, slides = [], pages = [], cur = -1, curSlide = null, buf = '';

  /* ---------------- MathJax 2.7 (vendored, offline) ---------------- */
  var C = function (rgb) { return '{\\color{' + rgb + '}{#1}}'; };
  window.MathJax = {
    config: ['TeX-AMS_SVG.js'],
    showProcessingMessages: false,
    messageStyle: 'none',
    showMathMenu: false,
    menuSettings: { zoom: 'None' },
    'fast-preview': { disabled: true },
    tex2jax: {
      inlineMath: [['$', '$'], ['\\(', '\\)']],
      displayMath: [['$$', '$$'], ['\\[', '\\]']],
      processEscapes: true,
      processEnvironments: true
    },
    TeX: {
      equationNumbers: { autoNumber: 'AMS' },
      extensions: ['AMSmath.js', 'AMSsymbols.js', 'noErrors.js', 'noUndefined.js', 'boldsymbol.js'],
      Macros: {
        /* colours of Preamble.tex */
        red: [C('##B30D33'), 1], blue: [C('##1A1A99'), 1], green: [C('##1A801A'), 1], pink: [C('##E68080'), 1],  /* ## = literal # in a macro */
        eqdef: '\\mathrel{\\stackrel{\\scriptscriptstyle\\mathbf{\\text{def.}}}{=}}',
        norm: ['\\left\\|{#1}\\right\\|', 1], abs: ['\\left|{#1}\\right|', 1],
        argmin: '\\mathop{\\mathrm{argmin}}', argmax: '\\mathop{\\mathrm{argmax}}',
        one: '1\\!\\!1',
        T: '\\mathcal{T}', E: '\\mathbb{E}', N: '\\mathbb{N}', C: '\\mathbb{C}', R: '\\mathbb{R}', K: '\\mathbb{K}',
        Ac: '\\mathcal{A}', Bc: '\\mathcal{B}', Cc: '\\mathcal{C}', Dc: '\\mathcal{D}', Fc: '\\mathcal{F}',
        Gc: '\\mathcal{G}', Hc: '\\mathcal{H}', Mc: '\\mathcal{M}', Nc: '\\mathcal{N}', Pc: '\\mathcal{P}',
        Rc: '\\mathcal{R}', Sc: '\\mathcal{S}', Tc: '\\mathcal{T}',
        ran: '\\mathrm{ran}', Id: '\\mathrm{Id}', dist: '\\mathrm{dist}', supp: '\\mathrm{supp}',
        Prox: '\\mathrm{Prox}', sgn: '\\mathrm{sign}', diam: '\\mathrm{diam}', inv: 'L', kernel: '\\mathrm{ker}',
        bm: ['\\boldsymbol{#1}', 1],
        xb: '\\boldsymbol{x}', yb: '\\boldsymbol{y}', eb: '\\boldsymbol{e}', bb: '\\mathbf{b}', Ab: '\\mathbf{A}',
        alphab: '\\boldsymbol{\\alpha}', thetab: '\\boldsymbol{\\theta}',
        mmse: '\\hat x_{\\scriptscriptstyle MMSE}', map: '\\hat x_{\\scriptscriptstyle MAP}',
        xmmse: '\\hat x_{\\scriptscriptstyle MMSE}', Ammse: '\\hat A_{\\scriptscriptstyle MMSE}',
        Meq: '\\mathcal{M}_{\\Gc}', Mtrans: '\\mathcal{M}_{\\Tc}', Mloc: '\\mathcal{M}_{\\text{loc}}',
        Meqloc: '\\mathcal{M}_{\\Gc, \\text{loc}}', Mtransloc: '\\mathcal{M}_{\\Tc, \\text{loc}}',
        xeq: '\\hat{x}_{\\Gc}', xtrans: '\\hat{x}_{\\T}', xloc: '\\hat{x}_{\\text{loc}}',
        xeqloc: '\\hat{x}_{\\Gc, \\text{loc}}', xtransloc: '\\hat{x}_{\\Tc, \\text{loc}}',
        Normal: ['\\mathcal{N}\\left( {#1} \\right)', 1],
        phieq: '\\phi^{\\star}_{\\Gc}', philoc: '\\phi^{\\star}_{\\text{loc}}', phieqloc: '\\phi^{\\star}_{\\Gc, \\text{loc}}',
        /* LaTeX commands that MathJax 2.7 lacks */
        textrm: ['\\mathrm{#1}', 1], hdots: '\\ldots', ensuremath: ['#1', 1],
        llbracket: '[\\![', rrbracket: ']\\!]'
      }
    },
    SVG: {
      font: 'TeX',
      mtextFontInherit: true,   /* \text, \mbox use the slide font (sans), as in beamer */
      blacker: 1,
      styles: { '.MathJax_SVG_Display': { margin: '12px 0' } }
    },
    AuthorInit: function () {
      var HUB = MathJax.Hub;
      /* Beamer typesets math letters and digits in sans serif (cmssi/cmss); do the same:
         single Latin letters -> sans-serif italic, digits and function names (exp, log, lim...) -> sans-serif.
         Explicit fonts (\mathrm, \mathbb, \mathcal, \boldsymbol...) and Greek letters are left untouched. */
      HUB.Register.StartupHook('TeX Jax Ready', function () {
        var MML = MathJax.ElementJax.mml, TEX = MathJax.InputJax.TeX;
        var txt = function (n) {
          var s = ''; (n.data || []).forEach(function (c) { if (c && c.data) s += c.data.join(''); }); return s;
        };
        var walk = function (n) {
          if (!n || typeof n !== 'object') return;
          if ((n.type === 'mi' || n.type === 'mn' || n.type === 'mo') && !n.hasOwnProperty('mathvariant')) {
            var s = txt(n);
            if (n.type === 'mi' && /^[A-Za-z]$/.test(s)) n.mathvariant = MML.VARIANT.SANSSERIFITALIC;
            else if (n.type === 'mn' && /^[0-9.]+$/.test(s)) n.mathvariant = MML.VARIANT.SANSSERIF;
            else if ((n.type === 'mi' || n.type === 'mo') && /^[A-Za-z]{2,}$/.test(s)) n.mathvariant = MML.VARIANT.SANSSERIF;
          }
          if (n.data && n.data.forEach) n.data.forEach(walk);
        };
        TEX.postfilterHooks.Add(function (data) { walk(data.math && data.math.root ? data.math.root : data.math); });
      });
      HUB.Register.StartupHook('End', function () { ready(); });
    }
  };

  /* ---------------- overlay specs ---------------- */
  function parseSpec(spec) {
    return String(spec).split(',').map(function (p) {
      var m = p.trim().match(/^(\d*)\s*(-?)\s*(\d*)$/);
      if (!m) return [1, Infinity];
      var a = m[1] ? +m[1] : 1;
      var b = m[2] ? (m[3] ? +m[3] : Infinity) : a;
      return [a, b];
    });
  }
  function inSpec(r, k) { for (var i = 0; i < r.length; i++) if (k >= r[i][0] && k <= r[i][1]) return true; return false; }
  function maxStep(r) { var m = 1; r.forEach(function (x) { m = Math.max(m, x[0], isFinite(x[1]) ? x[1] : x[0]); }); return m; }

  /* ---------------- build page list, frame numbers, progress bars ---------------- */
  function setup() {
    deck = document.getElementById('deck');
    slides = Array.prototype.slice.call(deck.querySelectorAll(':scope > section.slide'));
    var total = slides.filter(function (s) { return !s.classList.contains('section'); }).length;
    var frame = 0;
    slides.forEach(function (s, i) {
      var n = 1;
      s.querySelectorAll('[data-on],[data-only]').forEach(function (el) {
        if (el.hasAttribute('data-on')) { el._on = parseSpec(el.getAttribute('data-on')); n = Math.max(n, maxStep(el._on)); }
        if (el.hasAttribute('data-only')) { el._only = parseSpec(el.getAttribute('data-only')); n = Math.max(n, maxStep(el._only)); }
      });
      s._steps = n;
      if (s.classList.contains('section')) {
        var bar = s.querySelector('.sec-bar > div');
        if (bar) bar.style.width = (100 * frame / total) + '%';
      } else {
        frame++;
        if (!s.classList.contains('plain')) {
          var f = document.createElement('div'); f.className = 'fnum'; f.textContent = frame; s.appendChild(f);
        }
      }
      for (var k = 1; k <= n; k++) pages.push({ s: i, k: k });
      s.querySelectorAll('video').forEach(function (v) {
        v.addEventListener('click', function (e) { e.stopPropagation(); if (v.paused) v.play(); else v.pause(); });
      });
    });
    resize();
  }

  /* footnotes push the centred content up, as in beamer */
  function layoutFootnotes() {
    slides.forEach(function (s) {
      var fn = s.querySelector('.fns');
      if (!fn) return;
      s.classList.add('has-fn');
      s.style.setProperty('--fnh', (H - fn.offsetTop + 14) + 'px');
    });
  }

  /* beamer pushes the footnotes down when the frame is full: do the same instead of overlapping them */
  function pushFootnotes(s) {
    var fn = s.querySelector('.fns'), fc = s.querySelector('.fc');
    if (!fn || !fc) return;
    fn.style.bottom = '';
    var sc = s.getBoundingClientRect().height / H || 1, bottom = 0;
    Array.prototype.forEach.call(fc.children, function (k) {
      if (k.classList.contains('anchor') || k.classList.contains('only-off')) return;
      bottom = Math.max(bottom, k.getBoundingClientRect().bottom);
    });
    var over = (bottom - fn.getBoundingClientRect().top) / sc + 6;
    if (over > 0) fn.style.bottom = Math.max(4, 74 - over) + 'px';
  }

  function resize() {
    if (/[?&]noscale/.test(location.search)) { /* 1:1, top-left: used for screenshot comparisons */
      deck.style.left = deck.style.top = '0'; deck.style.transform = 'none'; return;
    }
    var sc = Math.min(window.innerWidth / W, window.innerHeight / H);
    deck.style.transform = 'scale(' + sc + ') translate(' + (-W / 2) + 'px,' + (-H / 2) + 'px)';
  }

  /* ---------------- navigation ---------------- */
  function startVideos(s) {
    s.querySelectorAll('video').forEach(function (v) {
      try { v.currentTime = 0; } catch (e) { /* not loaded yet */ }
      var p = v.play(); if (p && p.catch) p.catch(function () {});
    });
  }
  function stopVideos(s) { s.querySelectorAll('video').forEach(function (v) { v.pause(); }); }

  function show(p) {
    if (!pages.length) return;
    p = Math.max(0, Math.min(pages.length - 1, p));
    var pg = pages[p], s = slides[pg.s];
    if (s !== curSlide) {
      if (curSlide) { curSlide.classList.remove('current'); stopVideos(curSlide); }
      s.classList.add('current');
      curSlide = s;
      startVideos(s);
    }
    s.querySelectorAll('[data-on]').forEach(function (el) { el.classList.toggle('step-off', !inSpec(el._on, pg.k)); });
    s.querySelectorAll('[data-only]').forEach(function (el) { el.classList.toggle('only-off', !inSpec(el._only, pg.k)); });
    pushFootnotes(s);
    cur = p;
    if (location.hash !== '#' + (p + 1)) history.replaceState(null, '', '#' + (p + 1));
  }
  function pageFromHash() { var n = parseInt(location.hash.replace('#', ''), 10); return isNaN(n) ? 0 : n - 1; }

  function toggleFullscreen() {
    var d = document;
    if (!d.fullscreenElement) { if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen(); }
    else if (d.exitFullscreen) d.exitFullscreen();
  }
  function gotoBox(t) {
    var g = document.getElementById('goto');
    if (!g) return;
    g.textContent = t ? 'page ' + t + ' / ' + pages.length : '';
    g.style.display = t ? 'block' : 'none';
  }

  function onKey(e) {
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    var k = e.key;
    if (/^[0-9]$/.test(k)) { buf += k; gotoBox(buf); e.preventDefault(); return; }
    if (buf && (k === 'Enter' || k === 'g')) { show(parseInt(buf, 10) - 1); buf = ''; gotoBox(''); e.preventDefault(); return; }
    if (buf && k === 'Escape') { buf = ''; gotoBox(''); return; }
    switch (k) {
      case 'ArrowRight': case 'ArrowDown': case 'PageDown': case 'Enter': case 'n': case 'N':
        show(cur + 1); break;
      case ' ': case 'Spacebar':
        show(e.shiftKey ? cur - 1 : cur + 1); break;
      case 'ArrowLeft': case 'ArrowUp': case 'PageUp': case 'Backspace': case 'p': case 'P':
        show(cur - 1); break;
      case 'Home': show(0); break;
      case 'End': show(pages.length - 1); break;
      case 'f': case 'F': case 'F5': toggleFullscreen(); break;
      case 'b': case 'B': case '.': document.body.classList.toggle('black'); break;
      default: return;
    }
    e.preventDefault();
  }

  var started = false;
  function ready() {
    if (started) return;
    started = true;
    window.deckReadyMs = Math.round(performance.now());
    layoutFootnotes();
    document.body.classList.remove('typesetting');
    show(pageFromHash());
  }

  document.addEventListener('DOMContentLoaded', function () {
    setup();
    window.addEventListener('resize', resize);
    document.addEventListener('keydown', onKey);
    window.addEventListener('hashchange', function () { var p = pageFromHash(); if (p !== cur) show(p); });
    /* safety net: show the slides even if MathJax could not load */
    setTimeout(ready, 15000);
    if (!window.MathJax || !window.MathJax.Hub) { /* MathJax script not loaded yet: it calls ready() on End */ }
  });
})();
