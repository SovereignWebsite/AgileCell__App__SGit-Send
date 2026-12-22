// A small deck engine: fetches a markdown deck, one slide per "---" line, keyboard and swipe navigation, print to PDF.
// No libraries. Decks are listed in decks.json (newest first by date); ?deck=<file> picks one.
(function () {
  'use strict';
  var root = document.getElementById('slides'), sel = document.getElementById('deck'), count = document.getElementById('count');
  var slides = [], at = 0;
  function esc(s) { return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function inline(s) {
    return esc(s)
      .replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (_, t, u) { return '<a href="' + u.replace(/"/g, '%22') + '">' + t + '</a>'; });
  }
  // Markdown subset: #, ##, ###, "- " lists, paragraphs, and raw HTML blocks (a line starting with "<").
  function render(md) {
    var out = [], list = false, raw = false;
    md.split('\n').forEach(function (line) {
      if (raw) { out.push(line); if (/^<\/(svg|div|figure)>/.test(line.trim())) raw = false; return; }
      var t = line.trim();
      if (/^- /.test(t)) { if (!list) { out.push('<ul>'); list = true; } out.push('<li>' + inline(t.slice(2)) + '</li>'); return; }
      if (list) { out.push('</ul>'); list = false; }
      if (!t) return;
      if (/^<(svg|div|figure)/.test(t)) { out.push(line); raw = !/<\/(svg|div|figure)>\s*$/.test(t); return; }
      var h = t.match(/^(#{1,3}) (.*)$/);
      if (h) { out.push('<h' + h[1].length + '>' + inline(h[2]) + '</h' + h[1].length + '>'); return; }
      if (/^_.*_$/.test(t)) { out.push('<p class="src">' + inline(t.slice(1, -1)) + '</p>'); return; }
      out.push('<p>' + inline(t) + '</p>');
    });
    if (list) out.push('</ul>');
    return out.join('\n');
  }
  function show(n) {
    if (!slides.length) return;
    at = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach(function (s, i) { s.classList.toggle('on', i === at); s.setAttribute('aria-hidden', i === at ? 'false' : 'true'); });
    count.textContent = (at + 1) + ' / ' + slides.length;
    if (location.hash !== '#' + (at + 1)) history.replaceState(null, '', location.pathname + location.search + '#' + (at + 1));
  }
  function load(file) {
    fetch(file, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.text(); }).then(function (md) {
      root.innerHTML = md.split(/^---\s*$/m).map(function (s, i) {
        return '<section class="slide" aria-roledescription="slide" aria-label="Slide ' + (i + 1) + '">' + render(s) + '</section>';
      }).join('');
      slides = Array.prototype.slice.call(root.querySelectorAll('.slide'));
      var h = parseInt(location.hash.slice(1), 10); show(isNaN(h) ? 0 : h - 1);
    }).catch(function (e) { root.innerHTML = '<section class="slide on"><h2>Could not load ' + esc(file) + '</h2><p>' + esc(String(e)) + '</p></section>'; });
  }
  fetch('decks.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (list) {
    list.sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    var want = new URLSearchParams(location.search).get('deck');
    list.forEach(function (d) { var o = document.createElement('option'); o.value = d.file; o.textContent = d.date + ': ' + d.title; sel.appendChild(o); });
    var pick = list.filter(function (d) { return d.file === want; })[0] || list[0];
    if (pick) { sel.value = pick.file; load(pick.file); }
  });
  sel.addEventListener('change', function () { history.replaceState(null, '', '?deck=' + encodeURIComponent(sel.value)); load(sel.value); });
  document.getElementById('prev').addEventListener('click', function () { show(at - 1); });
  document.getElementById('next').addEventListener('click', function () { show(at + 1); });
  document.getElementById('pdf').addEventListener('click', function () { window.print(); });
  document.addEventListener('keydown', function (e) {
    if (e.target === sel) return;
    if (['ArrowRight', 'PageDown', ' '].indexOf(e.key) >= 0) { e.preventDefault(); show(at + 1); }
    else if (['ArrowLeft', 'PageUp'].indexOf(e.key) >= 0) { e.preventDefault(); show(at - 1); }
    else if (e.key === 'Home') show(0); else if (e.key === 'End') show(slides.length - 1);
  });
  var x0 = null;
  root.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  root.addEventListener('touchend', function (e) { if (x0 === null) return; var dx = e.changedTouches[0].clientX - x0; if (Math.abs(dx) > 50) show(at + (dx < 0 ? 1 : -1)); x0 = null; });
})();
