{
  const OWNER = 'MagloByte', REPO = 'missing-you', BRANCH = 'main', FILE = 'messages.json';
  const API = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${FILE}`;
  const $ = (id) => document.getElementById(id);
  const enc = new TextEncoder(), dec = new TextDecoder();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const wait = (ms) => new Promise((r) => setTimeout(r, calm ? 0 : ms));

  let letters = [];
  let token = sessionStorage.getItem('mv-token');
  let justAdded = null;
  const seenUntil = localStorage.getItem('mv-seen') || '';
  const opened = new Set(JSON.parse(localStorage.getItem('mv-opened') || '[]'));
  const saveOpened = () => localStorage.setItem('mv-opened', JSON.stringify([...opened]));

  /* ---------------- quiet counting (abacus.jasoncameron.dev: counts only, no names) ---------------- */
  const COUNTER = 'https://abacus.jasoncameron.dev', NS = 'mv6fb893a9b813';
  if (token) localStorage.setItem('mv-writer', '1');
  const isWriter = () => !!token || localStorage.getItem('mv-writer') === '1';
  const keyFor = (id) => 'read-' + String(id).replace(/[^A-Za-z0-9_-]/g, '').slice(0, 40);
  const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  function hit(key) {
    if (isWriter() || local) return;
    fetch(`${COUNTER}/hit/${NS}/${key}`, { keepalive: true }).catch(() => {});
  }
  async function count(key) {
    try {
      const r = await fetch(`${COUNTER}/get/${NS}/${key}?t=${Date.now()}`, { cache: 'no-store' });
      return r.ok ? (await r.json()).value || 0 : 0;
    } catch { return null; }
  }
  hit('visits');
  if (!localStorage.getItem('mv-visitor')) { localStorage.setItem('mv-visitor', '1'); hit('visitors'); }

  const TILES = [
    { key: 'visits', label: 'Times the page was opened' },
    { key: 'visitors', label: 'Different browsers' },
    { key: 'opens', label: 'Envelopes opened' },
    { key: 'wrong', label: 'Wrong password tries' },
    { key: 'unlocks', label: 'Unlocks on a new device' },
  ];
  async function showStats() {
    const box = $('tiles');
    box.innerHTML = TILES.map((t) => `<div class="tile"><b data-k="${t.key}">…</b><span>${t.label}</span></div>`).join('');
    const vals = await Promise.all(TILES.map((t) => count(t.key)));
    TILES.forEach((t, i) => { box.querySelector(`[data-k="${t.key}"]`).textContent = vals[i] == null ? '–' : vals[i]; });
    $('statsNote').textContent = vals.includes(null)
      ? 'The counter could not be reached just now. Try Refresh in a moment.'
      : 'Only you see this, after unlocking. Visits from a device you have unlocked on are not counted.';
    if (vals[4] > 1) $('statsNote').textContent += ' More than one device has unlocked the desk: if that was not you, change the password.';
  }

  /* ---------------- hero: words, petals, film ---------------- */
  {
    const h1 = document.querySelector('.words');
    const words = h1.textContent.trim().split(/\s+/);
    h1.setAttribute('aria-label', h1.textContent.trim());
    h1.textContent = '';
    words.forEach((w, i) => {
      const s = document.createElement('span');
      s.className = 'w';
      s.style.setProperty('--i', i);
      s.setAttribute('aria-hidden', 'true');
      s.textContent = w;
      h1.append(s, ' ');
    });

    if (!calm) {
      const box = $('petals');
      for (let i = 0; i < 16; i++) {
        const p = document.createElement('span');
        p.className = 'petal';
        const left = Math.random() < 0.6 ? Math.random() * 22 : 10 + Math.random() * 80;
        p.style.left = left + '%';
        p.style.setProperty('--t', 11 + Math.random() * 10 + 's');
        p.style.setProperty('--d', -Math.random() * 20 + 's');
        p.style.setProperty('--dx', 80 + Math.random() * 260 + 'px');
        p.style.setProperty('--sw', 20 + Math.random() * 40 + 'px');
        p.style.setProperty('--r', (Math.random() < 0.5 ? -1 : 1) * (200 + Math.random() * 400) + 'deg');
        const sc = 0.6 + Math.random() * 0.8;
        p.style.width = 14 * sc + 'px';
        p.style.height = 12 * sc + 'px';
        p.style.opacity = 0.65 + Math.random() * 0.35;
        box.append(p);
      }

      const v = $('heroVideo');
      const slow = navigator.connection && (navigator.connection.saveData || /2g/.test(navigator.connection.effectiveType || ''));
      if (!slow) {
        v.src = 'assets/hero.mp4';
        v.addEventListener('canplay', () => v.play().catch(() => {}), { once: true });
        v.addEventListener('error', () => v.remove(), { once: true });
      }
    }
  }

  /* ---------------- starry skies ---------------- */
  function sky(canvas, { band = 0.45, density = 1, wishes = false } = {}) {
    const ctx = canvas.getContext('2d');
    let w = 0, h = 0, stars = [], shooting = [], running = false, last = 0, nextShot = 4000;
    const dpr = Math.min(devicePixelRatio || 1, 2);
    function size() {
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round((w * h * band) / 9000 * density);
      stars = Array.from({ length: n }, () => ({
        x: Math.random() * w,
        y: Math.pow(Math.random(), 1.6) * h * band,
        r: Math.random() * 1.1 + 0.3,
        a: Math.random() * 0.5 + 0.25,
        s: Math.random() * 1.5 + 0.4,
        p: Math.random() * 6.28,
      }));
      if (calm || !running) draw(0);
    }
    function shoot(x, y) {
      const ang = (Math.PI / 180) * (150 + Math.random() * 25);
      const sp = 0.9 + Math.random() * 0.5;
      shooting.push({ x, y, vx: Math.cos(ang) * sp, vy: -Math.sin(ang) * sp * -1, life: 0, max: 900 + Math.random() * 500 });
    }
    function draw(t) {
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const a = calm ? s.a : s.a + Math.sin(t / 1000 * s.s + s.p) * 0.25;
        ctx.globalAlpha = Math.max(0, a);
        ctx.fillStyle = '#fff6e8';
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, 6.283);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      for (const m of shooting) {
        const k = m.life / m.max;
        const hx = m.x + m.vx * m.life, hy = m.y + m.vy * m.life;
        const len = 120 * (1 - Math.abs(k - 0.4));
        const tx = hx - m.vx * len, ty = hy - m.vy * len;
        const g = ctx.createLinearGradient(hx, hy, tx, ty);
        g.addColorStop(0, `rgba(255,240,215,${1 - k})`);
        g.addColorStop(1, 'rgba(255,240,215,0)');
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(tx, ty); ctx.stroke();
      }
    }
    function frame(t) {
      if (!running) return;
      const dt = last ? t - last : 16; last = t;
      for (const m of shooting) m.life += dt;
      shooting = shooting.filter((m) => m.life < m.max);
      nextShot -= dt;
      if (nextShot < 0) { shoot(w * (0.35 + Math.random() * 0.6), h * band * Math.random() * 0.6); nextShot = 7000 + Math.random() * 9000; }
      draw(t);
      requestAnimationFrame(frame);
    }
    const start = () => { if (!running && !calm) { running = true; last = 0; requestAnimationFrame(frame); } };
    const stop = () => { running = false; };
    const watcher = new IntersectionObserver(([e]) => (e.isIntersecting && !document.hidden ? start() : stop()));
    watcher.observe(canvas);
    document.addEventListener('visibilitychange', () => (document.hidden ? stop() : canvas.getBoundingClientRect().bottom > 0 && start()));
    const sizer = new ResizeObserver(size);
    sizer.observe(canvas);
    if (wishes && !calm) {
      canvas.parentElement.addEventListener('click', (e) => {
        if (e.target.closest('a,button,input,textarea')) return;
        const r = canvas.getBoundingClientRect();
        shoot(e.clientX - r.left + 60, e.clientY - r.top - 40);
        const wish = $('wish');
        if (wish) wish.textContent = 'Wish sent ✦';
      });
    }
  }
  sky($('heroSky'), { band: 0.42, wishes: true });
  sky($('bandSky'), { band: 0.55, density: 1.4 });

  /* ---------------- tatreez (cross-stitch) borders ---------------- */
  const MOTIF = [
    '....x....',
    '...xxx...',
    '..xx.xx..',
    '.xx.o.xx.',
    'xx.ooo.xx',
    '.xx.o.xx.',
    '..xx.xx..',
    '...xxx...',
    '....x....',
  ];
  function stitchStrip(el) {
    const W = el.clientWidth - parseFloat(getComputedStyle(el).paddingLeft) - parseFloat(getComputedStyle(el).paddingRight);
    const H = el.clientHeight;
    const c = Math.floor(H / 9);
    const unit = 12;
    const count = Math.max(1, Math.floor(W / (unit * c)));
    const off = (W - count * unit * c) / 2;
    let out = '';
    for (let m = 0; m < count; m++) {
      const ox = off + m * unit * c + 1.5 * c;
      const main = m % 2 ? '#f5c56a' : '#e0457b';
      const mid = m % 2 ? '#e0457b' : '#f5c56a';
      MOTIF.forEach((row, y) => [...row].forEach((ch, x) => {
        if (ch === '.') return;
        const X = ox + x * c, Y = y * c, p = c * 0.18, col = ch === 'o' ? mid : main;
        const d = ((m * 9 + x) * 0.012).toFixed(3) + 's';
        out += `<path class="st" style="--d:${d}" stroke="${col}" stroke-width="${(c * 0.22).toFixed(1)}" d="M${X + p} ${Y + p}L${X + c - p} ${Y + c - p}M${X + c - p} ${Y + p}L${X + p} ${Y + c - p}"/>`;
      }));
      if (m < count - 1) {
        const X = ox + 10 * c, Y = 4 * c, p = c * 0.18;
        out += `<path class="st" style="--d:${((m * 9 + 10) * 0.012).toFixed(3)}s" stroke="#c9bedc" stroke-width="${(c * 0.2).toFixed(1)}" d="M${X + p} ${Y + p}L${X + c - p} ${Y + c - p}M${X + c - p} ${Y + p}L${X + p} ${Y + c - p}"/>`;
      }
    }
    el.innerHTML = `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${out}</svg>`;
  }
  const stitchSeen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); stitchSeen.unobserve(e.target); } }), { threshold: 0.4 });
  const stitchSizer = new ResizeObserver((es) => es.forEach((e) => stitchStrip(e.target)));
  document.querySelectorAll('.tatreez').forEach((el) => { stitchSizer.observe(el); stitchSeen.observe(el); });

  /* ---------------- reading ---------------- */
  const b64ToText = (b64) => {
    const bin = atob(b64.replace(/\n/g, ''));
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return dec.decode(bytes);
  };
  const textToB64 = (s) => {
    const bytes = enc.encode(s);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return btoa(bin);
  };
  const fromB64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

  async function load() {
    try {
      if (local) throw new Error('local preview');
      const r = await fetch(`${API}?ref=${BRANCH}`, { headers: { Accept: 'application/vnd.github.raw+json' }, cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      letters = await r.json();
    } catch {
      try { letters = await (await fetch(`${FILE}?t=${Date.now()}`, { cache: 'no-store' })).json(); }
      catch { letters = []; }
    }
    render();
    const newest = letters.map((l) => l.at).sort().pop();
    if (newest) localStorage.setItem('mv-seen', newest);
  }

  /* ---------------- rendering ---------------- */
  const dateFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
  const shortFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
  const sealFmt = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true });
  const rel = new Intl.RelativeTimeFormat('en', { numeric: 'auto' });
  function ago(iso) {
    const mins = Math.round((Date.now() - new Date(iso)) / 60000);
    if (mins < 1) return 'just now';
    if (mins < 60) return rel.format(-mins, 'minute');
    const hrs = Math.round(mins / 60);
    if (hrs < 24) return rel.format(-hrs, 'hour');
    const days = Math.round(hrs / 24);
    if (days < 31) return rel.format(-days, 'day');
    const months = Math.round(days / 30.4);
    if (months < 12) return rel.format(-months, 'month');
    return rel.format(-Math.round(months / 12), 'year');
  }
  const isArabic = (s) => /[؀-ۿ]/.test(s.slice(0, 40));
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const sealSvg = (cls) => `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true"><use href="#seal"/></svg>`;

  function envelope(l, i) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'env sealed';
    b.style.animationDelay = (i * 0.4) + 's';
    b.setAttribute('aria-label', `Sealed letter from ${dateFmt.format(new Date(l.at))}. Open it.`);
    const pm = `pm${i}`;
    const stampDate = shortFmt.format(new Date(l.at)).toUpperCase();
    b.innerHTML = `
      <div class="peek"></div>
      <svg class="folds" viewBox="0 0 200 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 0L100 56L0 100Z" fill="#e6d8bd"/><path d="M200 0L100 56L200 100Z" fill="#e6d8bd"/>
        <path d="M0 100L100 46L200 100Z" fill="#efe4cd"/>
      </svg>
      <div class="flap"><svg viewBox="0 0 200 58" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0H200L100 58Z" fill="#f3e9d4"/></svg></div>
      ${sealSvg('seal')}
      <div class="to" aria-hidden="true">For you<small>Sealed ${esc(sealFmt.format(new Date(l.at)))}</small></div>
      <svg class="postmark" viewBox="0 0 100 100" aria-hidden="true">
        <defs><path id="${pm}" d="M50 50m-36 0a36 36 0 1 1 72 0a36 36 0 1 1 -72 0"/></defs>
        <circle cx="50" cy="50" r="44" fill="none" stroke="#5a4a72" stroke-width="2"/>
        <circle cx="50" cy="50" r="27" fill="none" stroke="#5a4a72" stroke-width="1.4"/>
        <text font-family="Figtree,sans-serif" font-size="9.5" letter-spacing="1.5" fill="#5a4a72"><textPath href="#${pm}">AMMAN ✦ ${esc(stampDate)} ✦</textPath></text>
        <text x="50" y="56" text-anchor="middle" font-family="Amiri,serif" font-size="16" fill="#5a4a72">عمّان</text>
        <path d="M-60 38q10-6 20 0t20 0t20 0M-60 50q10-6 20 0t20 0t20 0M-60 62q10-6 20 0t20 0t20 0" fill="none" stroke="#5a4a72" stroke-width="1.6"/>
      </svg>
      <svg class="stamp" viewBox="0 0 60 72" aria-hidden="true"><use href="#stamp"/></svg>
      ${seenUntil && l.at > seenUntil ? '<span class="ribbon">New</span>' : ''}`;
    b.addEventListener('click', () => openEnvelope(b, l));
    return b;
  }

  async function openEnvelope(b, l) {
    if (b.classList.contains('opening')) return;
    b.classList.remove('sealed');
    b.classList.add('opening');
    await wait(1250);
    opened.add(l.id);
    saveOpened();
    hit('opens');
    hit(keyFor(l.id));
    const card = letterCard(l);
    card.classList.add('unfold');
    card.tabIndex = -1;
    b.replaceWith(card);
    card.focus({ preventScroll: true });
    updateHint();
  }

  function letterCard(l) {
    const art = document.createElement('article');
    art.className = 'letter' + (l.id === justAdded ? ' just' : '');
    art.dataset.id = l.id;
    art.insertAdjacentHTML('beforeend', sealSvg('mini'));
    const meta = document.createElement('div');
    meta.className = 'meta';
    const d = document.createElement('time');
    d.dateTime = l.at;
    d.textContent = dateFmt.format(new Date(l.at));
    const a = document.createElement('span');
    a.className = 'ago';
    a.dataset.at = l.at;
    a.textContent = ago(l.at);
    meta.append(d, a);
    const body = document.createElement('p');
    body.className = 'body';
    body.dir = 'auto';
    if (isArabic(l.text)) body.lang = 'ar';
    body.textContent = l.text;
    art.append(meta, body);
    if (token) {
      const seen = document.createElement('p');
      seen.className = 'seen';
      seen.textContent = 'Checking whether she opened it…';
      count(keyFor(l.id)).then((n) => {
        seen.textContent = n == null ? 'Could not check opens right now' : n ? `Opened ${n === 1 ? 'once' : n + ' times'}` : 'Not opened yet';
        seen.classList.toggle('yes', !!n);
      });
      art.append(seen);
      const del = document.createElement('button');
      del.type = 'button';
      del.className = 'del';
      del.textContent = 'Remove this letter';
      del.addEventListener('click', () => {
        if (!del.classList.contains('armed')) {
          del.classList.add('armed');
          del.textContent = 'Tap again to remove it for good';
          setTimeout(() => { del.classList.remove('armed'); del.textContent = 'Remove this letter'; }, 4000);
          return;
        }
        del.disabled = true;
        del.textContent = 'Removing…';
        commit((list) => list.filter((x) => x.id !== l.id), 'Remove a letter')
          .then(render)
          .catch((err) => { del.disabled = false; del.textContent = 'Could not remove: ' + err.message; });
      });
      art.append(del);
    }
    return art;
  }

  function updateHint() {
    const sealed = document.querySelectorAll('.env').length;
    $('openAll').hidden = sealed < 2;
    $('hint').textContent = token
      ? 'You are writing, so every letter shows open.'
      : sealed
        ? `${sealed} sealed letter${sealed === 1 ? '' : 's'} waiting. Tap one to break the seal.`
        : letters.length ? 'All opened. They stay here for you to read again.' : '';
  }

  function render() {
    const box = $('list');
    box.textContent = '';
    const sorted = [...letters].sort((a, b) => (a.at < b.at ? 1 : -1));
    const n = sorted.length;
    $('count').textContent = n === 0
      ? 'No letters yet, but soon.'
      : `${n} letter${n === 1 ? '' : 's'} so far · the last one ${ago(sorted[0].at)}`;

    if (!n) {
      box.innerHTML = `<div class="empty">
        <svg viewBox="0 0 120 70" aria-hidden="true"><rect x="2" y="2" width="116" height="66" rx="4" fill="#ece0c8"/><path d="M2 4l58 36L118 4" fill="none" stroke="#c9a77c" stroke-width="2"/><g transform="translate(46 26) scale(.28)"><use href="#seal" width="100" height="100"/></g></svg>
        <h3>The first letter is on its way.</h3>
        <p>Come back soon, or watch this page on GitHub to know the moment it arrives.</p></div>`;
      updateHint();
      return;
    }
    sorted.forEach((l, i) => box.append(token || opened.has(l.id) ? letterCard(l) : envelope(l, i)));
    updateHint();
  }

  $('openAll').addEventListener('click', async () => {
    const all = [...document.querySelectorAll('.env')];
    for (const b of all) { b.click(); await wait(280); }
  });

  /* ---------------- writing ---------------- */
  async function unseal(password) {
    const sealed = await (await fetch(`sealed.json?t=${Date.now()}`, { cache: 'no-store' })).json();
    const base = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: fromB64(sealed.salt), iterations: sealed.iterations, hash: 'SHA-256' },
      base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: fromB64(sealed.iv) }, key, fromB64(sealed.ct));
    return dec.decode(plain);
  }

  async function commit(change, message, tries = 2) {
    const auth = { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' };
    const cur = await fetch(`${API}?ref=${BRANCH}&t=${Date.now()}`, { headers: auth, cache: 'no-store' });
    if (cur.status === 401) { lockUp(); throw new Error('the key has expired, unlock again'); }
    if (!cur.ok) throw new Error(`GitHub said ${cur.status}`);
    const file = await cur.json();
    const next = change(JSON.parse(b64ToText(file.content)));
    const put = await fetch(API, {
      method: 'PUT',
      headers: { ...auth, 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, branch: BRANCH, sha: file.sha, content: textToB64(JSON.stringify(next, null, 2) + '\n') }),
    });
    if ((put.status === 409 || put.status === 422) && tries > 1) return commit(change, message, tries - 1);
    if (!put.ok) throw new Error(`GitHub said ${put.status}`);
    letters = next;
  }

  function showWriter() {
    $('lockForm').hidden = true;
    $('writeForm').hidden = false;
    $('jumpLabel').textContent = 'Writing';
    document.body.classList.add('open');
    showStats();
  }
  function lockUp() {
    token = null;
    sessionStorage.removeItem('mv-token');
    $('lockForm').hidden = false;
    $('lockForm').classList.remove('ok');
    $('writeForm').hidden = true;
    $('jumpLabel').textContent = 'Write a letter';
    document.body.classList.remove('open');
    render();
  }

  $('lockForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('unlockBtn'), form = $('lockForm');
    btn.disabled = true;
    btn.textContent = 'Listening for the word…';
    $('pwErr').textContent = '';
    try {
      const key = await unseal($('pw').value.trim().toLowerCase());
      hit('unlocks');
      token = key;
      sessionStorage.setItem('mv-token', token);
      localStorage.setItem('mv-writer', '1');
      $('pw').value = '';
      form.classList.add('ok');
      await wait(650);
      showWriter();
      render();
      $('msg').focus();
    } catch {
      $('pwErr').textContent = "That's not the word.";
      hit('wrong');
      form.classList.remove('shake');
      void form.offsetWidth;
      form.classList.add('shake');
    } finally {
      btn.disabled = false;
      btn.textContent = 'Unlock';
    }
  });

  $('lockBtn').addEventListener('click', lockUp);
  $('refreshStats').addEventListener('click', () => { showStats(); render(); });

  $('writeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = $('msg').value.trim();
    if (!text) return;
    const btn = $('sendBtn'), wrap = $('paperWrap');
    btn.disabled = true;
    btn.textContent = 'Sealing…';
    $('sendErr').textContent = '';
    const letter = { id: crypto.randomUUID(), at: new Date().toISOString(), text };
    const saving = commit((list) => [...list, letter], 'A new letter');
    const show = (async () => {
      wrap.classList.add('folding');
      await wait(750);
      wrap.classList.add('sealed');
      await wait(600);
    })();
    try {
      await Promise.all([saving, show]);
      btn.textContent = 'On its way…';
      wrap.classList.add('flying');
      await wait(1300);
      $('msg').value = '';
      justAdded = letter.id;
      opened.add(letter.id);
      saveOpened();
      render();
      $('letters').scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
      btn.textContent = 'Sent ♥';
      await wait(1600);
    } catch (err) {
      $('sendErr').textContent = 'It did not send: ' + err.message;
    } finally {
      wrap.classList.remove('folding', 'sealed', 'flying');
      btn.disabled = false;
      btn.textContent = 'Seal it & send to her';
    }
  });

  if (token) showWriter();
  load();
  setInterval(() => document.querySelectorAll('.ago').forEach((s) => { s.textContent = ago(s.dataset.at); }), 60000);
}
