/* GRAZIE — coming soon interactions */
{
  document.documentElement.classList.add('js');

  // Size everything from the page width *without* the scrollbar, so nothing is
  // ever a few pixels too wide (which caused sideways scrolling in Safari/Chrome)
  const setUnit = () => document.documentElement.style.setProperty('--u', (document.documentElement.clientWidth / 1440) + 'px');
  setUnit();
  addEventListener('resize', setUnit);

  /* Hero photo: keep the man on the bench (head to feet) centred on every screen.
     In the 2000×1334 photo his body runs from about x=530 to x=1230, centre at 44%. */
  const heroPhoto = document.querySelector('.hero-photo');
  const placeHero = () => {
    const W = heroPhoto.clientWidth, H = heroPhoto.clientHeight;
    const k = Math.max(W / 2000, H / 1334, W / 1760), iw = 2000 * k, ih = 1334 * k;
    const x = Math.min(0, Math.max(W - iw, W / 2 - 0.44 * iw));
    heroPhoto.style.backgroundSize = iw.toFixed(1) + 'px ' + ih.toFixed(1) + 'px';
    heroPhoto.style.backgroundPosition = x.toFixed(1) + 'px ' + ((H - ih) / 2).toFixed(1) + 'px';
  };
  placeHero();
  addEventListener('resize', placeHero);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Menu ticker ----------
     One word moves up into the highlight slot at a time, like the motion reference.
     It never stops; clicking a word jumps it into the slot. */
  // One entry per line, exactly as the lines break on the Figma board
  const ITEMS = [
    'COFFEE', 'BREAKFAST', 'FOCACCIA', 'SANDWICHES', 'LOADED SANDOS',
    'MORTADELLA', 'STRACCIATELLA', 'PESTO', 'FOCACCIA', 'CIABATTA, PIZZA',
    'ROTISSERIE', 'CHICKEN', 'SCHNITZEL, MILK', 'EGGS, EXTRA', 'VIRGIN OLIVE OIL',
    'WINE, JUICES', 'SMOOTHIES', 'FLOWERS'
  ];
  const STEP_MS = 650;       // time per word (move + hold)
  const MOVE_MS = 300;       // must match .is-moving transition in CSS
  const START = ITEMS.indexOf('LOADED SANDOS'); // matches the Figma frame

  const menu = document.querySelector('.menu');
  const track = document.getElementById('menuTrack');
  const N = ITEMS.length;
  const COPIES = 3;          // three copies so the loop never shows a gap

  track.innerHTML = Array.from({ length: COPIES }, () =>
    ITEMS.map((w, i) => `<li data-i="${i}" aria-hidden="true">${w}</li>`).join('')
  ).join('');
  const lis = track.children;

  let active = N + START;    // index in the middle copy
  let timer = null;

  const lineHeight = () => lis[0].getBoundingClientRect().height;

  function place(animate) {
    track.classList.toggle('is-moving', animate);
    track.style.transform = `translateY(${-active * lineHeight()}px)`;
    for (const li of track.querySelectorAll('.is-active')) li.classList.remove('is-active');
    lis[active].classList.add('is-active');
  }

  function goTo(next) {
    active = next;
    place(true);
    // Once we drift into the last copy, jump back one copy invisibly
    if (active >= N * 2) {
      setTimeout(() => { active -= N; place(false); }, MOVE_MS + 20);
    }
  }

  function tick() { goTo(active + 1); }
  function start() { if (!reduceMotion && !timer) timer = setInterval(tick, STEP_MS); }
  function stop() { clearInterval(timer); timer = null; }

  track.addEventListener('click', e => {
    const li = e.target.closest('li');
    if (!li) return;
    const i = Number(li.dataset.i);
    goTo(N + i < active - N / 2 ? N * 2 + i : N + i);
  });

  // The words run all the time, from the moment the page opens,
  // so they're already moving when the red section scrolls into view.
  start();
  function updateTicker() {
    const r = menu.getBoundingClientRect();
    // Fade the shadow under the red section away as the footer finishes revealing
    const footerH = document.querySelector('.footer').offsetHeight;
    const revealed = (innerHeight - r.bottom) / footerH;
    menu.style.setProperty('--lift', Math.min(1, Math.max(0, 1 - revealed)).toFixed(3));
  }

  /* Fit the type so the longest line never overflows on small screens */
  function fitType() {
    const ctx = document.createElement('canvas').getContext('2d');
    const family = getComputedStyle(track).fontFamily;
    ctx.font = `700 100px ${family}`;
    const longest = Math.max(...ITEMS.map(w => ctx.measureText(w).width));
    const design = 46.586 * document.documentElement.clientWidth / 1440;
    const fits = (menu.clientWidth * 0.92) / longest * 100;
    const isPhone = innerWidth <= 700;
    const isTablet = matchMedia('(min-width: 701px) and (max-width: 1199px) and (orientation: portrait)').matches;
    const cw = document.documentElement.clientWidth;
    const fs = isPhone ? Math.min(fits, 0.08328 * cw)    // 32.728px on a 393px phone
             : isTablet ? Math.min(fits, 0.068616 * cw)  // 57.226px on an 834px iPad
             : Math.min(design, fits);   // 32.728px on a 393px phone
    menu.style.setProperty('--fs', fs + 'px');
    place(false);
  }

  let resizeTimer;
  addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(fitType, 120);
  });
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(fitType);
  place(false);

  /* ---------- Scroll effects ----------
     The wax seal turns slowly as you scroll. */
  const stamp = document.getElementById('stamp');
  const SPIN_PER_PX = 0.2;   // degrees of spin per pixel scrolled
  let ticking = false;

  function onScroll() {
    if (!reduceMotion) stamp.style.setProperty('--spin', (scrollY * SPIN_PER_PX) + 'deg');
    updateTicker();
    ticking = false;
  }
  addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  onScroll();

  /* ---------- Footer reveal ---------- */
  const revealObserver = new IntersectionObserver(entries => {
    for (const e of entries) {
      if (e.isIntersecting) { e.target.classList.add('is-in'); revealObserver.unobserve(e.target); }
    }
  }, { threshold: 0.2 });
  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  /* ---------- Newsletter sign-up → Mailchimp ----------
     Audience form "Grazie – Coming Soon Page". Uses Mailchimp's JSONP endpoint so the
     visitor stays on the page and we get Mailchimp's real answer back. */
  const MC = {
    url: 'https://nonamehg.us20.list-manage.com/subscribe/post-json',
    u: '28a80163cf4d725391c1ba1c0',
    id: '846aa0480d',
    f_id: '00870ae0f0',
    honeypot: 'b_28a80163cf4d725391c1ba1c0_846aa0480d'
  };
  const form = document.getElementById('signup');
  const input = document.getElementById('email');
  const msg = document.getElementById('signupMsg');
  let sending = false;

  function mailchimp(email) {
    return new Promise((resolve, reject) => {
      const cb = 'grazieMC' + Date.now();
      const q = new URLSearchParams({ u: MC.u, id: MC.id, f_id: MC.f_id, EMAIL: email, [MC.honeypot]: '', c: cb });
      const s = document.createElement('script');
      const done = () => { delete window[cb]; s.remove(); clearTimeout(t); };
      const t = setTimeout(() => { done(); reject(new Error('timeout')); }, 12000);
      window[cb] = data => { done(); resolve(data); };
      s.onerror = () => { done(); reject(new Error('blocked')); };
      s.src = MC.url + '?' + q.toString();
      document.body.appendChild(s);
    });
  }

  function finish(text) {
    form.classList.add('is-done');
    msg.textContent = text;
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending || form.classList.contains('is-done')) return;
    const email = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      msg.textContent = 'PLEASE ENTER A VALID EMAIL ADDRESS.';
      input.focus();
      return;
    }
    sending = true;
    msg.textContent = 'ONE MOMENT…';
    try {
      const res = await mailchimp(email);
      const text = String(res && res.msg || '').toLowerCase();
      if (res && res.result === 'success') {
        // With double opt-in switched on, Mailchimp asks the subscriber to confirm by email.
        finish(text.includes('confirm') ? 'GRAZIE. CHECK YOUR INBOX TO CONFIRM.' : 'GRAZIE. YOU’RE ON THE LIST.');
      } else if (text.includes('already subscribed')) {
        finish('GRAZIE. YOU’RE ALREADY ON THE LIST.');
      } else if (text.includes('too many')) {
        msg.textContent = 'TOO MANY ATTEMPTS. PLEASE TRY AGAIN LATER.';
      } else {
        msg.textContent = 'PLEASE ENTER A VALID EMAIL ADDRESS.';
        input.focus();
      }
    } catch (err) {
      msg.textContent = 'SOMETHING WENT WRONG. PLEASE TRY AGAIN.';
    }
    sending = false;
  });
  input.addEventListener('input', () => { if (!form.classList.contains('is-done')) msg.textContent = ''; });
}
