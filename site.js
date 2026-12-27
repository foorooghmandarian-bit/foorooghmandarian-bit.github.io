(() => {
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- the people move a little ----------
   Each drawing is the file art/<name>.svg, painted on a canvas. The lines stay as they are; soft fields shift the points on them a little (RIG),
   so nothing tears and nobody changes: a breath, a head, a hand that talks. Units are those of the file, two are one pixel on a phone.
   For people who switched motion off, and until a file is there, the drawing stands still. */
const FOLK = (() => {
  const calm = matchMedia('(prefers-reduced-motion: reduce)'), TAU = Math.PI * 2;
  const clamp = x => x < 0 ? 0 : x > 1 ? 1 : x, soft = x => (x = clamp(x), x * x * (3 - 2 * x)), out = x => 1 - Math.pow(1 - clamp(x), 3);
  // when: one way and back in s seconds; the same, never twice alike; in and a little slower out; on for a while, then off for a while
  const slow = (t, s, p) => Math.sin(TAU * t / s + (p || 0)), air = (t, s, p) => slow(t, s, p) * .68 + slow(t, s * 1.63, (p || 0) + 1) * .32;
  const breath = (t, s, p) => { const u = (t / s + (p || 0)) % 1; return u < .42 ? soft(u / .42) : 1 - soft((u - .42) / .58); };
  const spell = (t, s, on) => { const u = t % s; return soft(u / .7) * soft((on - u) / .7); };
  // where: how far a point goes (dx, dy) when the field is at its strongest
  const oval = (cx, cy, rx, ry) => (x, y) => soft((1.35 - Math.hypot((x - cx) / rx, (y - cy) / ry)) / .5);
  const turn = (px, py, deg, where) => (x, y) => { const r = deg * Math.PI / 180 * where(x, y); return [-(y - py) * r, (x - px) * r]; };
  const lift = (low, high, a, cx, where) => (x, y) => { const u = clamp((low - y) / (low - high)), k = where ? where(x, y) : 1; return [(x - cx) * .014 * Math.sin(Math.PI * Math.min(1, u * 1.1)) * k, -a * soft(u) * k]; };

  const from = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

  const RIG = {
    // he tells something and his hand helps him, then he is quiet; she listens and nods
    talk: { still: [0, ...from(3, 12), ...from(47, 53)], sun: { i: 1, x: 386, y: 316, r: 34, ground: 316 }, f: [
      [lift(200, 60, 2.8, 132, (x, y) => soft((236 - x) / 40)), t => breath(t, 5.2)],
      [lift(200, 60, 2.8, 668, (x, y) => soft((x - 560) / 40)), t => breath(t, 4.7, .3)],
      [turn(138, 96, 2.4, oval(140, 58, 52, 44)), t => .35 * slow(t, 8.7) + spell(t + 2, 8, 2.6) * Math.sin(TAU * t / 1.3)],
      [turn(676, 104, 1.8, oval(658, 72, 46, 44)), t => .5 * slow(t, 7.3, 2) + .6 * spell(t, 8, 5.6) * slow(t, 1.9)],
      [turn(606, 166, 4.6, (x, y) => soft((600 - x) / 26) * soft((176 - y) / 12) * soft((x - 500) / 10)), t => spell(t, 8, 5.6) * air(t, 1.9)] ] },
  };

  const art = {}, asked = {};
  function read(name, text) { // the paths of the file as points, and for each point what every field does to it
    const svg = new DOMParser().parseFromString(text, 'image/svg+xml').documentElement, [, , w, h] = svg.getAttribute('viewBox').split(' ').map(Number), rig = RIG[name];
    const items = [...svg.children].map((e, i) => {
      const it = { c: e.getAttribute('fill'), op: [], p: null, f: [] }, p = []; let x = 0, y = 0;
      if (e.tagName === 'circle') { it.o = ['cx', 'cy', 'r'].map(a => +e.getAttribute(a)); return it; }
      const d = e.getAttribute('d').match(/[a-z]|-?(?:\d+\.?\d*|\.\d+)/gi); if (d.includes('a')) return it; // a disc that is cut off: painted from the rig
      for (let k = 0, cmd = ''; k < d.length;) {
        if (/[a-z]/i.test(d[k])) { cmd = d[k++]; if (cmd === 'z') continue; }
        const n = cmd === 'c' ? 3 : 1, rel = cmd !== 'M', ox = x, oy = y; it.op.push(cmd === 'M' ? 0 : n);
        for (let j = 0; j < n; j++) { x = +d[k++] + (rel ? ox : 0); y = +d[k++] + (rel ? oy : 0); p.push(x, y); }
      }
      it.p = Float32Array.from(p); it.q = new Float32Array(p.length);
      if (!rig.still.includes(i)) for (const [where, when, lag] of rig.f) {
        const v = new Float32Array(p.length), l = lag && new Float32Array(p.length / 2); let any = false;
        for (let k = 0; k < p.length; k += 2) { const m = where(p[k], p[k + 1], i); if (m && (Math.abs(m[0]) > .01 || Math.abs(m[1]) > .01)) { v[k] = m[0]; v[k + 1] = m[1]; any = true; } if (l) l[k / 2] = lag(p[k], p[k + 1]); }
        if (any) it.f.push([v, when, l]);
      }
      return it;
    });
    return (art[name] = { w, h, items, rig, n: name });
  }
  const file = name => fetch('art/' + name + '.svg').then(r => r.ok ? r.text() : Promise.reject(r.status)).then(s => read(name, s));
  const load = name => asked[name] || (asked[name] = file(name).catch(() => { asked[name] = null; }));

  function trace(g, it, q) {
    g.beginPath(); let k = 0;
    for (const n of it.op) { if (n === 0) g.moveTo(q[k], q[k + 1]); else if (n === 1) g.lineTo(q[k], q[k + 1]); else g.bezierCurveTo(q[k], q[k + 1], q[k + 2], q[k + 3], q[k + 4], q[k + 5]); k += (n || 1) * 2; }
    g.closePath();
  }
  function disc(g, a, s, c, t, live, hill) { // it comes up when the page opens; later it breathes as well
    const up = live ? out((t - .15) / 2.1) : 1, y = s.y + (1 - up) * (s.r + 14) - (live ? 5 * soft((t - 2.2) / 3) * (.5 - .5 * Math.cos(TAU * t / 11)) : 0);
    g.save(); g.beginPath(); g.moveTo(s.x - 60, -60); for (let x = s.x - 60; x <= s.x + 60; x += 8) g.lineTo(x, hill(x)); g.lineTo(s.x + 60, -60); g.closePath(); g.clip();
    g.beginPath(); g.arc(s.x, y, s.r, 0, TAU); g.fillStyle = c; g.fill(); g.restore();
  }
  function bend(it, t, amp) { // the points of one stroke after breath, wind and the rest
    if (!amp || !it.f.length) return it.p; const q = it.q; q.set(it.p);
    for (const [v, when, l] of it.f) { const s = l ? 0 : when(t) * amp; for (let k = 0; k < q.length; k += 2) if (v[k] || v[k + 1]) { const m = l ? when(t - l[k / 2]) * amp : s; q[k] += v[k] * m; q[k + 1] += v[k + 1] * m; } }
    return q;
  }
  const fill = (g, it, q) => { g.fillStyle = it.c; trace(g, it, q); g.fill(); };
  function paint(g, a, scale, t, live) { // t: seconds since the page opened
    const amp = live ? soft(t / 1.6) : 0, s = a.rig.sun; g.setTransform(scale, 0, 0, scale, 0, 0); g.clearRect(0, 0, a.w, a.h);
    a.items.forEach((it, i) => {
      if (s && s.i === i) { if (it.p) fill(g, it, it.p); else disc(g, a, s, it.c, t, live, () => s.ground); return; }
      if (it.o) { g.fillStyle = it.c; g.beginPath(); g.arc(it.o[0], it.o[1], it.o[2], 0, TAU); g.fill(); } else if (it.p) fill(g, it, bend(it, t, amp));
    });
  }

  let on = null, raf = 0, last = 0; // on = the drawing on the page that is to be seen now: its name, its canvas, when it came up
  const wake = () => { if (!raf && on) raf = requestAnimationFrame(tick); };
  function draw(now) {
    const a = art[on.name], el = on.el, w = Math.round(el.clientWidth * Math.min(3, devicePixelRatio || 1)); if (!a || !w) return;
    if (on.t0 == null) on.t0 = now;
    if (el.width !== w) { el.width = w; el.height = Math.round(w * a.h / a.w); }
    paint(el.getContext('2d'), a, w / a.w, (now - on.t0) / 1000, !calm.matches); el.classList.add('on'); last = now;
  }
  function tick(now) { // thirty pictures a second are enough for something so slow; none while nobody can see it
    raf = 0; if (!on || document.hidden) return;
    if (now - last > 30) { const b = on.el.getBoundingClientRect(); if (b.bottom > 0 && b.top < innerHeight) draw(now); }
    if (!calm.matches) wake();
  }
  document.addEventListener('visibilitychange', wake); addEventListener('resize', wake); addEventListener('online', () => { if (on) load(on.name).then(wake); });
  return {
    show(el) {
      if (!el) { on = null; return; }
      const name = el.dataset.art; if (on && on.name === name) on.el = el; else on = { name, el, t0: null };
      if (art[name]) draw(performance.now()); load(name).then(wake);
    },
    fetch: names => names.forEach(load),
  };
})();

/* ---------- the two halves of the slogan light up in turn; a tap picks one ---------- */
{
  const halves = $$('.display span'); let timer = 0;
  const light = i => halves.forEach((e, k) => e.classList.toggle('on', k === i));
  const turn = i => { clearInterval(timer); light(i); if (!still) timer = setInterval(() => { if (!document.hidden) light(halves[0].classList.contains('on') ? 1 : 0); }, 4200); };
  halves.forEach((e, i) => { e.onclick = () => turn(i); }); light(-1); setTimeout(() => turn(0), 500);
}

/* ---------- four pages; the address says which one is open ---------- */
{
  const pages = $$('.view'), tabs = $$('.tab'), name = document.title; let open = null;
  const show = first => {
    const id = decodeURIComponent(location.hash.slice(1)), page = pages.find(p => p.id === id) || pages[0];
    if (page === open) return;
    for (const p of pages) { p.hidden = p !== page; p.classList.toggle('come', p === page && !first); }
    open = page; document.body.dataset.view = page.id;
    for (const t of tabs) { const on = t.hash === '#' + page.id; t.classList.toggle('on', on); on ? t.setAttribute('aria-current', 'page') : t.removeAttribute('aria-current'); }
    document.title = page === pages[0] ? name : $('h1', page).textContent.trim() + ' | از نو';
    FOLK.show($('.folk', page)); scrollTo(0, 0);
    if (!first) $('h1', page).focus({ preventScroll: true });
  };
  addEventListener('hashchange', () => show(false)); show(true);
}

/* ---------- the request form: checked here, sent by the visitor's own WhatsApp ---------- */
{
  const TO = '989023507918', form = $('#form'), done = $('#done'), field = id => $('#' + id), desc = field('desc');
  const latin = s => s.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));
  // the closed list shows the code first, then the country; a number typed with + or 00 picks its own country,
  // and for a country that is not in the list the code is written with the number
  const cc = field('cc'), CODES = [...cc.options].map(o => o.value.slice(1)).filter(Boolean).sort((a, b) => b.length - a.length);
  const label = () => {
    const o = cc.selectedOptions[0], other = o.value === '+';
    $('#ccs').innerHTML = (other ? '' : '<b>' + o.value + '</b>') + '<i>' + o.textContent.split('\u200e')[0].trim() + '</i>';
    field('phone').placeholder = other ? '+216 20 123 456' : o.value === '+98' ? '912 345 6789' : '';
  };
  const phone = () => {
    const raw = latin(field('phone').value).trim(), whole = /^(\+|00)/.test(raw); let d = raw.replace(/\D/g, ''), code = cc.value.slice(1);
    if (whole) d = d.replace(/^00/, '');
    if (d && (whole || !code)) {
      if (!code || !d.startsWith(code)) code = CODES.find(c => d.startsWith(c)) || '';
      d = d.slice(code.length);
      if (cc.value !== '+' + code) { cc.value = '+' + code; label(); }
    }
    return code && code !== '39' ? d.replace(/^0+/, '') : d;      // Italian numbers keep their 0
  };
  cc.addEventListener('change', label); field('phone').addEventListener('change', phone); label();
  const checks = {
    name: v => v.length < 3 && 'اسم و فامیلیت رو کامل بنویس.',
    phone: () => { const d = phone(); return cc.value === '+' ? !/^[1-9]\d{7,14}$/.test(d) && 'کدِ کشورت رو هم اولِ شماره بنویس.' : !/^\d{6,15}$/.test(d) && 'شماره‌ت رو کامل و فقط با رقم بنویس.'; },
    desc: v => v.length < 30 && 'یه کم بیشتر توضیح بده؛ حداقل ۳۰ حرف.',
    email: v => v && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) && 'ایمیلت انگار کامل نیست؛ یه بارِ دیگه نگاهش کن.',
    age: v => !/^\d{1,2}$/.test(latin(v)) ? 'سنت رو با رقم بنویس.' : (+latin(v) < 12 || +latin(v) > 99) && 'سن باید بینِ ۱۲ تا ۹۹ باشه.',
    ref: v => !v && 'یکی از گزینه‌ها رو انتخاب کن.',
  };
  const check = id => {
    const el = field(id), msg = checks[id](el.value.trim()) || '';
    $('#e-' + id).textContent = msg; el.closest('.f').classList.toggle('bad', !!msg);
    msg ? el.setAttribute('aria-invalid', 'true') : el.removeAttribute('aria-invalid');
    return !msg;
  };
  for (const id in checks) for (const ev of ['input', 'change']) field(id).addEventListener(ev, () => { if (field(id).closest('.f').classList.contains('bad')) check(id); });
  const grow = () => { desc.style.height = 'auto'; desc.style.height = desc.scrollHeight + 2 + 'px'; };
  desc.addEventListener('input', grow);
  // while someone types, the bar at the bottom steps aside: inside Instagram the keyboard would push it over the words
  form.addEventListener('focusin', e => document.body.classList.toggle('typing', e.target.matches('input:not([type=checkbox]),textarea')));
  form.addEventListener('focusout', () => document.body.classList.remove('typing'));
  if (window.visualViewport) { // on Android a closed keyboard leaves the field active: the bar comes back all the same
    let tall = visualViewport.height;
    visualViewport.addEventListener('resize', () => { tall = Math.max(tall, visualViewport.height); if (visualViewport.height > tall - 120) document.body.classList.remove('typing'); });
  }

  let text = '';
  form.addEventListener('submit', e => {
    e.preventDefault();
    const wrong = Object.keys(checks).filter(id => !check(id));
    if (wrong.length) { done.hidden = true; field(wrong[0]).focus(); return; }
    const v = id => field(id).value.trim(), mail = v('email'), rest = phone(), number = cc.value === '+' ? '+' + rest : `${cc.value} ${rest}`;
    text = ['درخواست بررسی جدید', `نام: ${v('name')}`, `تلفن (واتس‌اپ): ${number}`, `سن: ${latin(v('age'))}`, mail && `ایمیل: ${mail}`,
      `تجربه درمان قبلی: ${field('had').checked ? 'دارم' : 'ندارم'}`, `نحوه آشنایی: ${v('ref')}`, 'توضیح موضوع:', v('desc')].filter(Boolean).join('\n');
    const url = `https://wa.me/${TO}?text=${encodeURIComponent(text)}`;
    $('#wa').href = url; done.hidden = false;
    try { window.open(url, '_blank', 'noopener'); } catch { /* the button below opens it */ }
    done.focus({ preventScroll: true }); done.scrollIntoView({ block: 'center', behavior: still ? 'auto' : 'smooth' });
  });
  form.addEventListener('input', () => { done.hidden = true; });
  $('#copy').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(text); b.textContent = 'کپی شد'; } catch { b.textContent = 'کپی نشد؛ از واتساپ بفرست'; }
    setTimeout(() => { b.textContent = 'کپیِ متنِ پیام'; }, 2500);
  });
}
})();
