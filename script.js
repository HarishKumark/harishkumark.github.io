(() => {
  'use strict';
  const $ = (selector) => document.querySelector(selector);
  const all = (selector) => [...document.querySelectorAll(selector)];
  const root = document.documentElement;
  const nav = $('#navigation');
  const toggle = $('.mobile');
  const theme = $('.theme');
  const motion = $('#motion');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function menu(open) {
    nav.classList.toggle('open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  }
  toggle.addEventListener('click', () => menu(!nav.classList.contains('open')));
  document.addEventListener('click', (e) => {
    if (!toggle.contains(e.target)) menu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && nav.classList.contains('open')) {
      menu(false);
      toggle.focus();
    }
  });
  document.addEventListener('focusin', (e) => {
    if (!e.target.closest('header')) menu(false);
  });
  matchMedia('(max-width:760px)').addEventListener('change', () => menu(false));
  const anchors = all('nav a,.contact-link');
  const sections = anchors.map((a) => $(a.getAttribute('href')));
  let ticking = false;
  function showSection() {
    ticking = false;
    const atEnd = window.scrollY + innerHeight >= root.scrollHeight - 3;
    let current = 0;
    sections.forEach((s, i) => {
      if (s.getBoundingClientRect().top < 145) current = i;
    });
    if (atEnd) current = sections.length - 1;
    anchors.forEach((a, i) => {
      if (i === current) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    });
  }
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(showSection);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  // Keep the content in HTML, even if a visitor disables JavaScript.
  const filters = all('[data-category]');
  const projects = all('.project');
  const more = $('#more-work');
  let category = 'all',
    expanded = false;
  function filterProjects() {
    const matches = projects.filter(
      (p) => category === 'all' || p.dataset.groups.split(' ').includes(category)
    );
    const visible = expanded ? matches : matches.slice(0, 3);
    projects.forEach((p) => (p.hidden = !visible.includes(p)));
    filters.forEach((f) => f.setAttribute('aria-pressed', String(f.dataset.category === category)));
    more.hidden = matches.length <= 3;
    more.textContent = expanded ? 'Show fewer projects' : 'Show all ' + matches.length + ' projects';
    $('#count').textContent = 'Showing ' + visible.length + ' of ' + matches.length + ' projects';
    onScroll();
  }
  filters.forEach((f) =>
    f.addEventListener('click', () => {
      category = f.dataset.category;
      expanded = false;
      filterProjects();
    })
  );
  more.addEventListener('click', () => {
    expanded = !expanded;
    filterProjects();
    if (expanded) {
      const fourth = all('.project:not([hidden])')[3];
      fourth.querySelector('button').focus({ preventScroll: true });
      fourth.scrollIntoView({ block: 'nearest' });
    } else $('#work').scrollIntoView();
  });
  filterProjects();
  all('[data-open]').forEach((button) => {
    const dialog = document.getElementById(button.dataset.open);
    button.addEventListener('click', () => dialog.showModal());
    dialog.addEventListener('click', (e) => {
      const b = dialog.getBoundingClientRect();
      if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)
        dialog.close();
    });
  });
  let timeout;
  $('#copy').addEventListener('click', async () => {
    const link = $('.email a'),
      feedback = $('#copy-status');
    clearTimeout(timeout);
    try {
      await navigator.clipboard.writeText(link.textContent);
      feedback.textContent = 'Email address copied';
    } catch {
      const range = document.createRange();
      range.selectNodeContents(link);
      const selected = window.getSelection();
      selected.removeAllRanges();
      selected.addRange(range);
      feedback.textContent = 'Email selected. Copy it using your device’s copy command.';
    }
    timeout = setTimeout(() => (feedback.textContent = ''), 3800);
  });
  $('#year').textContent = new Date().getFullYear();

  // Draw the underlying geometry only on load and theme changes.
  const mesh = $('#mesh').getContext('2d'),
    lights = $('#lights').getContext('2d');
  let paths = [],
    paused = reduced.matches,
    active = false,
    frame = 0,
    last = 0,
    elapsed = 0;
  function repaint() {
    const light = root.dataset.theme === 'light';
    theme.setAttribute('aria-label', light ? 'Switch to dark mode' : 'Switch to light mode');
    $('meta[name="theme-color"]').content = light ? '#fcfcfd' : '#0c0d10';
    if (!mesh || !lights) return;
    mesh.setTransform(2, 0, 0, 2, 0, 0);
    lights.setTransform(2, 0, 0, 2, 0, 0);
    mesh.clearRect(0, 0, 660, 560);
    paths = drawKnot(mesh, light);
    lights.clearRect(0, 0, 660, 560);
    motion.hidden = false;
    animate();
  }
  function glow(now) {
    frame = requestAnimationFrame(glow);
    if (now - last < 40) return;
    elapsed += Math.min(now - last, 80);
    last = now;
    lights.clearRect(0, 0, 660, 560);
    const light = root.dataset.theme === 'light';
    lights.fillStyle = light ? '#bd6800' : '#ffe68c';
    for (let i = 0; i < paths.length; i++) {
      const track = paths[i],
        length = track.length - 1;
      const head = Math.floor(elapsed * (0.029 + (i % 5) * 0.005) + i * 111.4) % length;
      for (let j = 0; j < 12; j++) {
        const [x, y, z] = track[(head - j + length) % length];
        lights.globalAlpha = Math.max(0, Math.min(1, 0.6 + 0.24 * z)) * (1 - j / 12);
        lights.beginPath();
        lights.arc(x, y, j === 0 ? 1.65 : 1 - j * 0.054, 0, Math.PI * 2);
        lights.fill();
      }
    }
  }
  function animate() {
    cancelAnimationFrame(frame);
    motion.setAttribute('aria-label', paused ? 'Play animation' : 'Pause animation');
    motion.classList.toggle('still', paused);
    if (active && !paused && !document.hidden && paths.length) frame = requestAnimationFrame(glow);
  }
  theme.addEventListener('click', () => {
    root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
    try {
      localStorage.setItem('hk-theme', root.dataset.theme);
    } catch {}
    repaint();
  });
  motion.addEventListener('click', () => {
    paused = !paused;
    animate();
  });
  reduced.addEventListener('change', () => {
    paused = reduced.matches;
    animate();
  });
  document.addEventListener('visibilitychange', animate);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver((entries) => {
      active = entries[0].isIntersecting;
      animate();
    }).observe($('#mesh'));
  } else active = true;
  repaint();
})();
