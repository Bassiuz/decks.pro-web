/* decks.pro house site: one playable demo per tool. No scroll hijacking:
   scroll only reveals things once and moves the progress line. */
(function () {
  // Demo standings before round 9. Names and points are invented and labelled as such on the page.
  var FIELD = [
    ['Lotte de Wit', 21], ['Jonas Bauer', 19], ['Femke Smit', 19], ['Milan Peeters', 18],
    ['Sven Hartmann', 18], ['Iris Janssen', 16], ['Daan Mulder', 16], ['Lena Vogel', 15],
    ['Bram Claes', 15], ['Noah Vermeulen', 15], ['Sara Koch', 15], ['Thijs Bakker', 13],
    ['Emma Wouters', 13], ['Lucas Hofmann', 12], ['Julia Maes', 12]
  ];
  var WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen'];

  // Worst case: every other player wins (+3); you and your opponent draw (+1 each).
  // ponytail: ignores pairings (two leaders can't both win against each other); the real tool reads them.
  function verdict(p) {
    var t = p + 1;
    var above = FIELD.filter(function (f) { return f[1] + 3 > t; }).length;
    var level = FIELD.filter(function (f) { return f[1] + 3 === t; }).length + 1; // + your opponent
    if (above + level <= 7) return { flag: 'green', call: 'You are in on a draw.', sub: 'Shake hands.',
      why: 'A draw puts you on ' + t + '. At most ' + WORDS[above + level].toLowerCase() + ' players can finish level with you or above. You are in.' };
    if (above <= 7) return { flag: 'yellow', call: 'A draw is a risk.', sub: 'Check your tiebreakers.',
      why: 'A draw puts you on ' + t + '. ' + WORDS[above] + ' can finish above you and ' + WORDS[level].toLowerCase() + ' level with you. Tiebreakers decide the last places.' };
    return { flag: 'red', call: 'A draw is not enough.', sub: 'Play it.',
      why: 'A draw puts you on ' + t + '. ' + WORDS[above] + ' players can still win past that, and only seven places fit above you.' };
  }

  if (typeof module !== 'undefined') { module.exports = { verdict: verdict }; return; }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Pointer tilt for anything marked .tilt (and the fan). Mouse only; touch scrolls.
  function tilt(el, target, max) {
    if (!fine || reduce) return;
    el.addEventListener('pointermove', function (e) {
      var r = el.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width - .5, y = (e.clientY - r.top) / r.height - .5;
      target.style.setProperty('--ry', (x * max).toFixed(2));
      target.style.setProperty('--rx', (-y * max).toFixed(2));
    });
    el.addEventListener('pointerleave', function () { target.style.setProperty('--ry', 0); target.style.setProperty('--rx', 0); });
  }
  $$('.tilt').forEach(function (el) { tilt(el, el, 10); });

  // ---- Hero: the fan. Tap cuts the deck: the top card goes to the back.
  var fan = $('.fan'), top = $('[data-top]');
  var cards = $$('img', fan);
  function lay() {
    cards.forEach(function (c, n) {
      c.style.setProperty('--i', n - 2);
      c.style.setProperty('--n', n);
      c.style.zIndex = n;
      c.style.setProperty('--lift', n === cards.length - 1 ? 1 : 0);
    });
    top.textContent = cards[cards.length - 1].getAttribute('data-game');
  }
  lay();
  // The DOM order never changes (moving a node restarts its deal animation and
  // skips its transition); only z-index and slot do. The top card lifts, then tucks in at the back.
  // Taps during a cut queue up (at most one full round), so fast tappers never lose a tap.
  var cutting = false, queued = 0;
  function cut() {
    cutting = true;
    var c = cards.pop(); cards.unshift(c);
    c.classList.add('cut');
    setTimeout(function () {
      c.classList.remove('cut'); lay();
      if (queued) { queued--; cut(); } else cutting = false;
    }, reduce ? 0 : 240);
  }
  fan.addEventListener('click', function () {
    if (!cutting) cut(); else if (queued < cards.length - 1) queued++;
  });

  // ---- Stripes: one straight run from the top right of the hero to off the
  // left edge, part way down Can I Draw?, so it passes under the glass.
  var stripes = $('.stripes'), callSec = $('#call');
  function aim() {
    var w = stripes.offsetWidth, x0 = innerWidth * (innerWidth > 860 ? .86 : .84), y0 = -innerHeight * .3;
    // phones: the copy sits right under the fan, so the run ends beside the fan instead
    var x1 = -w, y1 = innerWidth > 860 ? callSec.offsetTop + callSec.offsetHeight * .55 : $('.fan__cap').getBoundingClientRect().top + scrollY;
    var s = stripes.style;
    s.setProperty('--sx', x0 + 'px'); s.setProperty('--sy', y0 + 'px');
    s.setProperty('--sl', Math.hypot(x0 - x1, y1 - y0) + 'px');
    s.setProperty('--sa', (Math.atan2(x0 - x1, y1 - y0) * 180 / Math.PI).toFixed(2) + 'deg');
  }
  aim();
  addEventListener('resize', aim);
  addEventListener('load', aim);
  tilt(fan, fan, 16);
  fan.addEventListener('pointermove', function () { cards.forEach(function (c) { c.style.setProperty('--rx', fan.style.getPropertyValue('--rx')); c.style.setProperty('--ry', fan.style.getPropertyValue('--ry')); }); });
  fan.addEventListener('pointerleave', function () { cards.forEach(function (c) { c.style.setProperty('--rx', 0); c.style.setProperty('--ry', 0); }); });

  // ---- 1 Sideboard: drag notes into a sheet; play/draw toggle.
  var wipe = $('.wipe'), range = $('#wipe');
  function wipeTo(x) { range.value = x; wipe.style.setProperty('--x', x); wipe.classList.add('used'); }
  range.addEventListener('input', function () { wipeTo(range.value); });
  // Tabbing into the sheet while the notes still cover it: wipe the notes away first.
  $('.wipe__sheet').addEventListener('focusin', function () { wipeTo(100); });
  $$('.seg button').forEach(function (b) {
    b.addEventListener('click', function () {
      var side = b.getAttribute('data-side');
      $$('.seg button').forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      $$('[data-play]').forEach(function (dd) {
        dd.innerHTML = dd.getAttribute('data-' + side);
        dd.classList.remove('flash'); void dd.offsetWidth; dd.classList.add('flash');
      });
    });
  });

  // ---- 2 Can I Draw?: the standings re-sort with FLIP when the points change.
  var call = $('#call'), body = $('[data-standings]'), stamp = $('.order a[data-stop=call]');
  var COLOURS = { green: '#35c27a', yellow: '#f7c61b', red: '#ff6b5e' };
  var points = 16;
  function render(animate) {
    var first = {};
    $$('tr', body).forEach(function (tr) { first[tr.dataset.k] = tr.getBoundingClientRect().top; });
    var t = points + 1;
    var rows = FIELD.map(function (f) { return { name: f[0], pts: f[1], kind: '' }; });
    rows.push({ name: 'You', pts: points, kind: 'me' }, { name: 'Opponent, table 4', pts: points, kind: 'opp' });
    rows.sort(function (a, b) { return b.pts - a.pts || (a.kind === 'me' ? -1 : b.kind === 'me' ? 1 : 0); });
    body.innerHTML = rows.map(function (r, i) {
      var proj = r.kind ? r.pts + 1 : r.pts + 3;
      var cls = [r.kind, i === 7 ? 'cut' : '', !r.kind && proj >= t ? 'can' : ''].join(' ').trim();
      return '<tr data-k="' + r.name + '" class="' + cls + '"><td class="num">' + (i + 1) + '</td><td>' + r.name +
        '</td><td class="num">' + r.pts + '</td><td class="num proj">' + proj + (r.kind ? ' (draw)' : '') + '</td></tr>';
    }).join('');
    if (animate && !reduce) {
      $$('tr', body).forEach(function (tr) {
        var d = first[tr.dataset.k] - tr.getBoundingClientRect().top;
        if (!d) return;
        tr.style.transition = 'none'; tr.style.translate = '0 ' + d + 'px';
        requestAnimationFrame(function () { requestAnimationFrame(function () { tr.style.transition = ''; tr.style.translate = '0 0'; }); });
      });
    }
    var v = verdict(points), box = $('.verdict', call);
    call.style.setProperty('--f', COLOURS[v.flag]);
    $('[data-v=call]', call).textContent = v.call;
    $('[data-v=sub]', call).textContent = v.sub;
    $('[data-v=why]', call).textContent = v.why;
    if (animate) { box.classList.remove('swap'); void box.offsetWidth; box.classList.add('swap'); }
    stamp.style.setProperty('--f', COLOURS[v.flag]);
    // Colour the bar's CD only once the visitor has picked points.
    if (animate) stamp.classList.add('is-called');
  }
  $$('[data-p]', call).forEach(function (b) {
    b.addEventListener('click', function () {
      points = +b.getAttribute('data-p');
      $$('[data-p]', call).forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      render(true);
    });
  });
  render(false);

  // ---- 3 Scout: log table 6.
  var open = $('[data-open]');
  // The chips stay, so a wrong pick can be changed.
  $$('.chips button', open).forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.chips button', open).forEach(function (o) { o.setAttribute('aria-pressed', String(o === b)); });
      $('[data-pick]', open).textContent = b.textContent;
      $('[data-by]', open).textContent = 'logged by you, just now. Tap another to change it.';
      open.classList.remove('done'); void open.offsetWidth; open.classList.add('done');
      var n = $('[data-logged]'); n.textContent = '6'; n.classList.add('bump');
    });
  });

  // ---- 4 Sealed: three builds, one curve. Demo numbers.
  var BUILDS = [
    { curve: [1, 4, 5, 3, 2, 1], cr: 16, rm: 4, ld: 17, who: 'Tim', say: 'A beats their fliers. B does not.' },
    { curve: [2, 5, 4, 2, 1, 0], cr: 14, rm: 7, ld: 17, who: 'Noor', say: 'B curves out by turn four.' },
    { curve: [0, 3, 4, 4, 3, 1], cr: 15, rm: 3, ld: 18, who: 'Sam', say: 'C has the top end, if the splash shows up.' }
  ];
  $$('.tabs button').forEach(function (b) {
    b.addEventListener('click', function () {
      var d = BUILDS[+b.getAttribute('data-b')];
      $$('.tabs button').forEach(function (o) { o.setAttribute('aria-selected', String(o === b)); });
      $$('.curve span').forEach(function (s, i) { s.style.setProperty('--n', d.curve[i]); });
      ['cr', 'rm', 'ld', 'who', 'say'].forEach(function (k) { $('[data-s=' + k + ']').textContent = d[k]; });
    });
  });

  // ---- 5 RCQ Locator: how far will you drive.
  var km = $('#km'), kmOut = $('#km-out');
  function reach() {
    var n = 0;
    kmOut.textContent = km.value;
    $$('.rcqs li').forEach(function (li) { var far = +li.getAttribute('data-km') > +km.value; li.classList.toggle('far', far); if (!far) n++; });
    $('[data-n]').textContent = n;
  }
  km.addEventListener('input', reach); reach();

  // ---- 6 Fantasy Draft: pick three, see what they scored. Demo points.
  var pros = $$('.pros button'), left = $('[data-left]'), score = $('[data-score]'), again = $('.draft__again');
  function draft() {
    var picked = pros.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; });
    var done = picked.length === 3;
    pros.forEach(function (b) {
      b.disabled = done;
      if (done && b.getAttribute('aria-pressed') === 'true') b.setAttribute('data-show', '+' + b.getAttribute('data-pts')); else b.removeAttribute('data-show');
    });
    left.textContent = done ? 'Your team' : 'Pick ' + ['three', 'two more', 'one more'][picked.length];
    score.textContent = done ? picked.reduce(function (s, b) { return s + +b.getAttribute('data-pts'); }, 0) + ' points this weekend.' : '';
    again.hidden = !done;
  }
  pros.forEach(function (b) {
    b.addEventListener('click', function () { b.setAttribute('aria-pressed', String(b.getAttribute('aria-pressed') !== 'true')); draft(); });
  });
  again.addEventListener('click', function () { pros.forEach(function (b) { b.setAttribute('aria-pressed', 'false'); }); draft(); pros[0].focus(); });

  // ---- Reveal once on arrival.
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } });
  }, { rootMargin: '0px 0px -12% 0px' });
  $$('[data-in]').forEach(function (el) { io.observe(el); });

  // ---- Progress line and the current tool in the bar.
  var links = {};
  $$('.order a').forEach(function (a) { links[a.getAttribute('data-stop')] = a; });
  var stops = $$('[data-stop-section]'), root = document.documentElement, ticking = false;
  function current() {
    ticking = false;
    root.style.setProperty('--page-p', (scrollY / Math.max(1, root.scrollHeight - innerHeight)).toFixed(4));
    var on = null;
    stops.forEach(function (s) { if (s.getBoundingClientRect().top <= innerHeight * .5) on = s.getAttribute('data-stop-section'); });
    Object.keys(links).forEach(function (k) { if (k === on) links[k].setAttribute('aria-current', 'step'); else links[k].removeAttribute('aria-current'); });
  }
  addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(current); } }, { passive: true });
  current();
})();
