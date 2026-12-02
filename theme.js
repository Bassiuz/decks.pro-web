/* Day and night paint (livery-ui LiveryColors.day / .night). Loaded in <head> so the
   page never flashes the wrong paint; the switch is added to the bar once the DOM is in. */
(function () {
  var root = document.documentElement, KEY = 'decks-paint';
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  var dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  root.setAttribute('data-theme', dark ? 'dark' : 'light');

  function paint(night) {
    root.setAttribute('data-theme', night ? 'dark' : 'light');
    var meta = document.querySelector('meta[name=theme-color]');
    if (meta) meta.content = night ? '#0f2340' : '#ffffff';
    [].forEach.call(document.querySelectorAll('img[data-night]'), function (img) {
      if (!img.dataset.day) img.dataset.day = img.getAttribute('src');
      img.src = night ? img.dataset.night : img.dataset.day;
    });
    var btn = document.querySelector('.paint');
    if (btn) btn.setAttribute('aria-pressed', String(night));
  }

  // Two rings ride out from the switch with the edge of the new paint.
  function pulse(x, y, r) {
    [0, 110].forEach(function (delay, n) {
      var ring = document.createElement('div');
      ring.className = 'pulse';
      ring.style.cssText = 'left:' + (x - r) + 'px;top:' + (y - r) + 'px;width:' + 2 * r + 'px;height:' + 2 * r + 'px;view-transition-name:pulse' + n;
      document.body.appendChild(ring);
      ring.animate([{ transform: 'scale(0)', opacity: 1 }, { opacity: 1, offset: .75 }, { transform: 'scale(1)', opacity: 0 }],
        { duration: 820, delay: delay, easing: 'cubic-bezier(.65,0,.35,1)', fill: 'backwards' })
        .finished.then(function () { ring.remove(); });
    });
  }

  function flip(btn) {
    var night = root.getAttribute('data-theme') !== 'dark';
    try { localStorage.setItem(KEY, night ? 'dark' : 'light'); } catch (e) {}
    var b = btn.getBoundingClientRect(), x = b.left + b.width / 2, y = b.top + b.height / 2;
    var r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) { paint(night); return; }
    var t = document.startViewTransition(function () { paint(night); pulse(x, y, r); });
    t.ready.then(function () {
      root.animate({ clipPath: ['circle(0 at ' + x + 'px ' + y + 'px)', 'circle(' + r + 'px at ' + x + 'px ' + y + 'px)'] },
        { duration: 820, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
    });
  }

  document.addEventListener('DOMContentLoaded', function () {
    var bar = document.querySelector('.bar');
    if (!bar) return;
    var btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'paint'; btn.setAttribute('aria-label', 'Night paint');
    btn.innerHTML = '<svg class="sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/></svg>' +
      '<svg class="moon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M20.5 14.6A8.5 8.5 0 0 1 9.4 3.5a8.5 8.5 0 1 0 11.1 11.1Z"/></svg>';
    btn.addEventListener('click', function () { flip(btn); });
    bar.appendChild(btn);
    paint(root.getAttribute('data-theme') === 'dark');
  });
})();
