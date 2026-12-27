// Движение на странице. Без этого файла сайт остаётся обычной страницей с записью.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Переход к разделу. Мгновенный: страница длинная, плавная прокрутка через неё утомляет. */
function jump(target, from) {
  const go = () => target.scrollIntoView({ behavior: 'instant' });
  if (calm || !document.startViewTransition) return go();
  const root = document.documentElement;
  const r = from?.getBoundingClientRect();
  root.style.setProperty('--x', (r ? r.x + r.width / 2 : innerWidth / 2) + 'px');
  root.style.setProperty('--y', (r ? r.y + r.height / 2 : innerHeight / 2) + 'px');
  root.classList.add('jumping');
  document.startViewTransition(go).finished.finally(() => root.classList.remove('jumping'));
}

/** Фото вырастает в окно с того места, где на него нажали. */
function openFrom(img, dialog) {
  if (calm || !document.startViewTransition) return dialog.showModal();
  const big = dialog.querySelector('img');
  img.style.viewTransitionName = 'photo';
  document.startViewTransition(() => {
    img.style.viewTransitionName = '';
    big.style.viewTransitionName = 'photo';
    dialog.showModal();
  }).finished.finally(() => { big.style.viewTransitionName = ''; });
}

{
  const $$ = (s, root = document) => [...root.querySelectorAll(s)];
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const stage = document.querySelector('.stage');
  const canvas = document.getElementById('scene');
  const tryon = document.getElementById('tryon');
  const pause = document.getElementById('pause');
  let scene = null;

  document.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]');
    const to = a && !a.classList.contains('skip') && document.getElementById(a.hash.slice(1));
    if (!to || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    history.replaceState(null, '', a.hash);
    if (a.hash === '#top') return scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' });
    jump(to, a);
  });

  // Фон страницы меняется вместе с разделом
  const tone = new IntersectionObserver((list) => {
    for (const e of list) if (e.isIntersecting) document.body.dataset.tone = e.target.dataset.tone;
  }, { rootMargin: '-50% 0px -50% 0px' });
  for (const s of $$('[data-tone]')) if (s !== document.body) tone.observe(s);

  // Кнопка записи прячется, когда форма уже на экране
  const cta = document.querySelector('.cta');
  new IntersectionObserver(([e]) => cta.classList.toggle('away', e.isIntersecting || e.boundingClientRect.top < 0), { rootMargin: '0px 0px -20% 0px' }).observe(document.getElementById('zapis'));

  // Слова первого экрана собираются по буквам
  if (!calm) {
    document.documentElement.classList.add('live');
    for (const w of $$('.word')) {
      w.setAttribute('aria-label', w.textContent.trim().replace(/\s+/g, ' '));
      let i = 0;
      for (const part of w.children) {
        const text = part.textContent;
        part.ariaHidden = 'true';
        part.replaceChildren(...[...text].map((ch) => {
          const l = document.createElement('i');
          l.textContent = ch === ' ' ? '\u00a0' : ch;
          l.style.setProperty('--i', i++);
          return l;
        }));
      }
    }
  }

  const words = $$('.word'), photos = $$('.photos img'), tiles = $$('.tiles button');
  let frame = 0;
  function setFrame(n) {
    if (n === frame) return;
    frame = n;
    stage.dataset.frame = n;
    stage.classList.toggle('trying', n === 3);
    for (const set of [words, photos, tiles]) set.forEach((x, i) => x.classList.toggle('on', i === Math.min(n, 2)));
    words.forEach((x, i) => { x.ariaHidden = i === n ? null : 'true'; });
  }
  words.forEach((x, i) => { if (i) x.ariaHidden = 'true'; });

  // Пролёт сквозь фотографии
  const works = document.querySelector('.works');
  const cards = works ? $$('.fly li', works) : [];
  const deep = !calm && cards.length >= 3;
  const STEP = 1250;
  if (deep) {
    works.style.setProperty('--len', `${100 + (cards.length - 1) * 58 + 40}svh`);
    works.classList.add('deep');
    cards.forEach((li, i) => li.addEventListener('focusin', () => {
      if (!li.classList.contains('near')) scrollTo({ top: works.offsetTop + innerHeight * 0.58 * i + innerHeight * 0.25, behavior: 'instant' });
    }));
  }
  let cam = null, moving = false;

  function placeCards(now) {
    const tall = innerWidth < innerHeight * 0.95;
    cards.forEach((li, i) => {
      const z = now - i * STEP;
      const seen = z > -3600 && z < 640;
      li.classList.toggle('seen', seen);
      if (!seen) return;
      const side = i % 2 ? 1 : -1;
      const x = side * (tall ? 6 : 17 + (i % 3) * 3);
      const y = [-3, 4, -6, 2][i % 4];
      const away = clamp(z / 640);
      li.classList.toggle('near', z > -560 && z < 380);
      li.style.transform = `translate(-50%, -50%) translate3d(${x + side * away ** 1.5 * (tall ? 90 : 40)}vw, ${y}vh, ${z}px) rotateY(${clamp(-side * z / 55, -16, 16)}deg)`;
      li.style.opacity = z > 420 ? clamp((640 - z) / 200) : clamp((z + 3600) / 1700);
      li.style.pointerEvents = z > 420 || z < -1500 ? 'none' : '';
    });
  }

  function tick() {
    moving = false;
    const vh = innerHeight;
    if (!calm) {
      const y = scrollY - stage.offsetTop;
      const p = y / (vh * 0.75);
      const last = scene ? 3 : 2;
      const now = p <= 2 ? Math.max(0, p) : Math.min(last, 2 + (y - vh * 1.5) / (vh * 0.9));
      scene?.progress(now);
      setFrame(now > 2.35 ? 3 : Math.round(Math.min(2, now)));
      // На вертикальном экране ногти поднимаются сквозь место панели, поэтому она ждёт их
      const ready = now > (innerWidth < innerHeight * 0.95 ? 2.62 : 2.35);
      stage.classList.toggle('ready', ready);
      if (!ready) for (const w of windows) if (w.matches('[popover]:popover-open')) w.hidePopover();
    }
    if (deep) {
      // У каждого фото камера притормаживает
      const k = (scrollY - works.offsetTop - vh * 0.25) / (vh * 0.58);
      const want = (k - Math.sin(k * Math.PI * 2) * 0.13) * STEP;
      if (want > -5000 && want < (cards.length + 1) * STEP) {
        // Камера догоняет прокрутку: колесо мыши шагает рывками
        cam = cam === null || Math.abs(want - cam) > 2500 ? want : cam + (want - cam) * 0.16;
        if (Math.abs(want - cam) > 0.5) ask(); else cam = want;
        placeCards(cam);
      }
    }
  }
  function ask() { if (!moving) { moving = true; requestAnimationFrame(tick); } }
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', ask);
  ask();
  // Высота разделов меняется скриптом, поэтому место по ссылке ищем заново
  if (location.hash.length > 1) addEventListener('load', () => document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' }), { once: true });

  // Наклон арок за курсором
  if (!calm && matchMedia('(hover: hover)').matches) {
    for (const a of $$('.arch')) {
      a.addEventListener('pointermove', (e) => {
        const r = a.getBoundingClientRect();
        a.style.setProperty('--ry', ((e.clientX - r.x) / r.width - 0.5) * 22 + 'deg');
        a.style.setProperty('--rx', (0.5 - (e.clientY - r.y) / r.height) * 16 + 'deg');
      });
      a.addEventListener('pointerleave', () => { a.style.removeProperty('--ry'); a.style.removeProperty('--rx'); });
    }
  }

  function flat() {
    stage.classList.add('short');
    canvas.remove();
    tryon.remove();
    pause.hidden = true;
    const img = Object.assign(new Image(), { src: canvas.dataset.poster, alt: '', className: 'poster' });
    stage.querySelector('.photos').after(img);
  }

  // ---------- Цвета примерки ----------
  const palette = document.getElementById('palette');
  const windows = $$('.palette', tryon);
  const own = document.getElementById('own');
  const tones = $$('.tones input', palette);
  const panels = $$('.shades > :not(.tones)', palette);
  const [hue, sat, lit] = ['hue', 'sat', 'lit'].map((id) => document.getElementById(id));
  const swatches = $$('[name=color]', tryon).filter((i) => i !== own);
  const named = (i) => i.closest('label').textContent.trim();
  const rgb = (hex) => [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16));
  for (const i of swatches) i.nextElementSibling.style.background = i.value;
  for (const [k, t] of tones.slice(0, -1).entries()) t.nextElementSibling.style.background = mix.trio($$('input', panels[k]).map((i) => i.value));

  function showColor() {
    const on = tryon.querySelector('[name=color]:checked');
    document.getElementById('color-name').textContent = on === own ? 'свой оттенок' : named(on);
    tryon.querySelector('.all i').style.background = palette.contains(on) ? on.value : '';
  }
  function showKind(field) {
    const on = tryon.querySelector(`[name=${field}]:checked`);
    document.getElementById(field + '-name').textContent = named(on);
    for (const tile of $$(`#all-${field} [data-kind]`)) tile.classList.toggle('on', tile.dataset.kind === on.value);
  }
  const show = { color: showColor, shape: () => showKind('shape'), finish: () => showKind('finish') };
  // Для своего оттенка мастер увидит код и ближайший цвет из палитры
  function mixOwn() {
    const now = [hue, sat, lit].map((i) => +i.value), hex = mix.code(...now), c = rgb(hex);
    const far = (i) => rgb(i.value).reduce((sum, v, k) => sum + (v - c[k]) ** 2, 0);
    const near = swatches.reduce((a, b) => (far(b) < far(a) ? b : a));
    mix.paint(panels.at(-1), now);
    document.getElementById('own-tip').style.background = hex;
    document.getElementById('own-near').textContent = `Близко к «${named(near)}»`;
    for (const i of [hue, sat, lit]) i.setAttribute('aria-valuetext', named(near));
    own.value = hex;
    own.nextElementSibling.textContent = `${hex}, близко к «${named(near)}»`;
  }
  function takeOwn() {
    mixOwn();
    own.checked = true;
    scene?.color(own.value, false);
    showColor();
  }
  function openTone(n) {
    tones[n].checked = true;
    panels.forEach((p, k) => p.classList.toggle('on', k === n));
    // Свой оттенок начинается с цвета, который уже на ногтях
    if (panels[n].contains(own) && !own.checked) {
      mix.hsl(tryon.querySelector('[name=color]:checked').value).forEach((v, k) => { [hue, sat, lit][k].value = v; });
      mixOwn();
    }
  }
  tones.forEach((t, n) => t.addEventListener('change', () => openTone(n)));
  palette.addEventListener('beforetoggle', (e) => {
    if (e.newState !== 'open') return;
    const n = panels.findIndex((p) => p.querySelector('[name=color]:checked'));
    if (n >= 0) openTone(n);
  });
  openTone(0);
  for (const i of [hue, sat, lit]) i.addEventListener('input', takeOwn);
  tryon.addEventListener('change', ({ target: t }) => {
    if (!show[t.name]) return;
    scene?.[t.name](t.value);
    show[t.name]();
  });
  if (!palette.showPopover) {
    for (const w of windows) w.hidden = true;
    for (const b of $$('[popovertarget]', tryon)) b.addEventListener('click', () => {
      for (const w of windows) w.hidden = w.id !== b.getAttribute('popovertarget') || !w.hidden;
    });
  }

  async function start3d() {
    if (calm) return flat();
    try {
      const [{ createScene }] = await Promise.all([import(new URL(canvas.dataset.src, document.baseURI)), document.fonts.load('40px Tenor', canvas.dataset.name)]);
      scene = createScene(canvas, { name: canvas.dataset.name, lacquers: ['#ecc8c4', '#bcc8a9', '#f4ebdc'].map((color) => ({ color })), centered: false });
    } catch (e) {
      console.warn('3D недоступно, показана картинка:', e.message);
      return flat();
    }
    // Панель могла сохранить выбор после обновления страницы
    for (const [k, v] of new FormData(tryon)) scene[k](v);
    for (const k in show) show[k]();
    canvas.classList.add('on');
    canvas.addEventListener('webglcontextlost', () => { scene = null; setFrame(Math.min(frame, 2)); flat(); ask(); }, { once: true });
    tryon.hidden = pause.hidden = false;
    ask();
    addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') scene?.pointer((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); }, { passive: true });
    let idle = true;
    pause.addEventListener('click', () => {
      idle = !idle;
      scene?.idle(idle);
      pause.classList.toggle('off', !idle);
      pause.firstElementChild.textContent = idle ? 'Остановить движение' : 'Включить движение';
    });
  }
  // Сначала показываем страницу, потом грузим 3D
  if (document.readyState === 'complete') start3d(); else addEventListener('load', start3d, { once: true });
}
