{
  const OWNER = 'MagloByte', REPO = 'missing-you', BRANCH = 'main', FILE = 'messages.json';
  const API = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${FILE}`;
  const $ = (id) => document.getElementById(id);
  const enc = new TextEncoder(), dec = new TextDecoder();

  let letters = [];
  let token = sessionStorage.getItem('mv-token');
  let justAdded = null;
  const seenUntil = localStorage.getItem('mv-seen') || '';

  // ---------- reading ----------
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

  // ---------- rendering ----------
  const dateFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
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

  function render() {
    const box = $('letters');
    box.textContent = '';
    const sorted = [...letters].sort((a, b) => (a.at < b.at ? 1 : -1));
    const n = sorted.length;
    $('count').textContent = n === 0 ? 'No letters yet' : `${n} letter${n === 1 ? '' : 's'} so far · the newest on top`;

    if (!n) {
      const e = document.createElement('div');
      e.className = 'empty';
      const h = document.createElement('h2');
      h.textContent = 'The first letter is on its way.';
      const p = document.createElement('p');
      p.textContent = 'Come back soon — or watch this page on GitHub to know the moment it arrives.';
      e.append(h, p);
      box.append(e);
      return;
    }

    for (const l of sorted) {
      const art = document.createElement('article');
      art.className = 'letter' + (l.id === justAdded ? ' just' : '');
      const meta = document.createElement('div');
      meta.className = 'meta';
      const d = document.createElement('time');
      d.dateTime = l.at;
      d.textContent = dateFmt.format(new Date(l.at));
      const a = document.createElement('span');
      a.textContent = ago(l.at);
      meta.append(d, a);
      const body = document.createElement('p');
      body.className = 'body';
      body.dir = 'auto';
      if (isArabic(l.text)) body.lang = 'ar';
      body.textContent = l.text;
      art.append(meta, body);
      if (!token && seenUntil && l.at > seenUntil) {
        const nw = document.createElement('span');
        nw.className = 'new';
        nw.textContent = 'New';
        art.append(nw);
      }
      if (token) {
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
            .catch((err) => { del.disabled = false; del.textContent = 'Could not remove: ' + err.message; });
        });
        art.append(del);
      }
      box.append(art);
    }
  }

  // ---------- writing ----------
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
    if (cur.status === 401) { lockUp(); throw new Error('the key has expired — unlock again'); }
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
    render();
  }

  function showWriter() {
    $('lockForm').hidden = true;
    $('writeForm').hidden = false;
    $('jumpLabel').textContent = 'Writing';
  }
  function lockUp() {
    token = null;
    sessionStorage.removeItem('mv-token');
    $('lockForm').hidden = false;
    $('writeForm').hidden = true;
    $('jumpLabel').textContent = 'Write a letter';
    render();
  }

  $('lockForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = $('unlockBtn');
    btn.disabled = true;
    btn.textContent = 'Checking…';
    $('pwErr').textContent = '';
    try {
      token = await unseal($('pw').value.trim().toLowerCase());
      sessionStorage.setItem('mv-token', token);
      $('pw').value = '';
      showWriter();
      render();
      $('msg').focus();
    } catch {
      $('pwErr').textContent = "That's not the word.";
    } finally {
      btn.disabled = false;
      btn.textContent = 'Unlock';
    }
  });

  $('lockBtn').addEventListener('click', lockUp);

  $('writeForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const text = $('msg').value.trim();
    if (!text) return;
    const btn = $('sendBtn');
    btn.disabled = true;
    btn.textContent = 'Sending…';
    $('sendErr').textContent = '';
    const letter = { id: crypto.randomUUID(), at: new Date().toISOString(), text };
    try {
      justAdded = letter.id;
      await commit((list) => [...list, letter], 'A new letter');
      $('msg').value = '';
      btn.textContent = 'Sent ♥';
      document.getElementById('letters').scrollIntoView({ behavior: 'smooth' });
      setTimeout(() => { btn.textContent = 'Send to her'; }, 2500);
    } catch (err) {
      $('sendErr').textContent = 'It did not send: ' + err.message;
      btn.textContent = 'Send to her';
    } finally {
      btn.disabled = false;
    }
  });

  if (token) showWriter();
  load();
  setInterval(() => render(), 60000);
}
