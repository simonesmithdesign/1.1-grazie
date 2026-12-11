/* GRAZIE — coming soon interactions */
{
  document.documentElement.classList.add('js');

  // Size everything from the page width *without* the scrollbar, so nothing is
  // ever a few pixels too wide (which caused sideways scrolling in Safari/Chrome)
  const setUnit = () => document.documentElement.style.setProperty('--u', (document.documentElement.clientWidth / 1440) + 'px');
  setUnit();
  addEventListener('resize', setUnit);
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

  /* ---------- Newsletter sign-up ----------
     Not connected yet. When the client picks a provider (Mailchimp, Klaviyo, Kit…),
     put its form endpoint in NEWSLETTER_URL and the form will post to it. */
  const NEWSLETTER_URL = '';
  const form = document.getElementById('signup');
  const input = document.getElementById('email');
  const msg = document.getElementById('signupMsg');

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const email = input.value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      msg.textContent = 'PLEASE ENTER A VALID EMAIL ADDRESS.';
      input.focus();
      return;
    }
    if (NEWSLETTER_URL) {
      try {
        await fetch(NEWSLETTER_URL, { method: 'POST', mode: 'no-cors', body: new FormData(form) });
      } catch (err) {
        msg.textContent = 'SOMETHING WENT WRONG. PLEASE TRY AGAIN.';
        return;
      }
    }
    form.classList.add('is-done');
    msg.textContent = 'GRAZIE. YOU’RE ON THE LIST.';
  });
  input.addEventListener('input', () => { if (!form.classList.contains('is-done')) msg.textContent = ''; });
}
