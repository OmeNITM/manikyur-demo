const form = document.getElementById('book');
const $ = (id) => document.getElementById(id);
const nb = '\u00a0';
const rub = (a, b) => (a === b ? a : `${a}–${b}`) + nb + '₽';
const dur = (m) => [Math.floor(m / 60) && Math.floor(m / 60) + nb + 'ч', m % 60 && (m % 60) + nb + 'мин'].filter(Boolean).join(' ');
const day = (iso) => new Date(iso + 'T12:00:00');
const longDay = new Intl.DateTimeFormat('ru', { weekday: 'long', day: 'numeric', month: 'long' });
const shortDay = new Intl.DateTimeFormat('ru', { day: 'numeric', month: 'long' });
const weekday = new Intl.DateTimeFormat('ru', { weekday: 'short' });
const month = new Intl.DateTimeFormat('ru', { month: 'long' });

let data = null;      // последний ответ сервера: состав визита и свободное время
let request = null;
let step = 1;
let picked = { date: '', time: '' };
let work = null;      // фото, с которого пришёл клиент
let wish = '';        // форма и цвет из примерки

const el = (tag, props = {}, ...kids) => {
  const n = Object.assign(document.createElement(tag), props);
  n.append(...kids);
  return n;
};
const kind = () => form.elements.kind.value;
const uses = (what) => kind() === what || kind() === 'both';
const slotsOf = (date) => data?.days.find((d) => d.date === date)?.slots ?? [];

function selection() {
  const extras = {};
  if (uses('manicure')) {
    for (const f of form.querySelectorAll('[data-extra]')) {
      const n = f.type === 'checkbox' ? +f.checked : +f.value;
      if (n) extras[f.dataset.extra] = n;
    }
  }
  return {
    manicure: uses('manicure') ? form.elements.manicure?.value || null : null,
    pedicure: uses('pedicure') ? form.elements.pedicure?.value || null : null,
    extras,
  };
}
const ready = (s) => (!uses('manicure') || s.manicure) && (!uses('pedicure') || s.pedicure);

async function post(action, body) {
  return demo[action](body);
}

function message(text) {
  $('msg').textContent = text;
  $('msg').hidden = !text;
}

/** Запрашивает у сервера цену и свободное время. Возвращает true, если ответ пришёл. */
async function refresh() {
  request?.abort();
  const sel = selection();
  if (!ready(sel)) {
    data = null;
    render();
    return false;
  }
  request = new AbortController();
  form.setAttribute('aria-busy', 'true');
  try {
    data = await post('slots', sel, request.signal);
    message('');
  } catch (e) {
    if (e.name === 'AbortError') return false;
    data = null;
    message(e.fromServer ? e.message : 'Не удалось загрузить свободное время. Проверьте интернет и выберите услугу ещё раз.');
  }
  form.removeAttribute('aria-busy');
  render();
  return !!data;
}

function render() {
  for (const g of form.querySelectorAll('[data-for]')) g.hidden = !uses(g.dataset.for);
  if (data) {
    if (picked.time && !slotsOf(picked.date).includes(picked.time)) {
      picked.time = '';
      $('live').textContent = 'Выбранное время больше не подходит. Выберите другое.';
    }
    if (!slotsOf(picked.date).length) picked = { date: data.days.find((d) => d.slots.length)?.date ?? '', time: '' };
  }
  renderDays();
  renderTimes();
  renderState();
}

function renderDays() {
  const box = $('days');
  const left = box.scrollLeft;
  if (!data) return box.replaceChildren();
  if (!picked.date) return box.replaceChildren(el('p', { className: 'hint', textContent: 'На ближайший месяц для такой длительности свободного времени нет. Попробуйте убрать часть услуг.' }));
  let last = '';
  box.replaceChildren(...data.days.map((d) => {
    const m = month.format(day(d.date));
    const label = el('label', { className: 'day' },
      el('input', { type: 'radio', name: 'date', value: d.date, checked: d.date === picked.date, disabled: !d.slots.length }),
      el('span', { className: 'day-face', ariaHidden: 'true' }, el('small', { textContent: weekday.format(day(d.date)) }), el('b', { textContent: day(d.date).getDate() })),
      el('span', { className: 'vh', textContent: longDay.format(day(d.date)) + (d.slots.length ? '' : ', мест нет') }));
    if (m !== last) label.prepend(el('span', { className: 'month', ariaHidden: 'true', textContent: m }));
    last = m;
    return label;
  }));
  box.scrollLeft = left;
}

function renderTimes() {
  const slots = slotsOf(picked.date);
  const parts = [['Утро', (h) => h < 12], ['День', (h) => h >= 12 && h < 17], ['Вечер', (h) => h >= 17]];
  $('times').replaceChildren(...parts.flatMap(([name, fits]) => {
    const list = slots.filter((t) => fits(parseInt(t, 10)));
    return list.length ? [el('fieldset', {}, el('legend', { textContent: name }), el('div', { className: 'times' },
      ...list.map((t) => el('label', { className: 'time' }, el('input', { type: 'radio', name: 'time', value: t, checked: t === picked.time }), el('span', { textContent: t })))))] : [];
  }));
}

function renderState() {
  const v = data?.visit;
  $('val1').textContent = v ? v.items.map((i) => i.name + (i.qty > 1 ? ` ×${i.qty}` : '')).join(', ') : '';
  $('val2').textContent = picked.time ? `${shortDay.format(day(picked.date))}, ${picked.time}` : '';
  $('total').replaceChildren(...(v ? [el('b', { textContent: rub(v.price_min, v.price_max) }), ...(step === 1 ? [el('span', { textContent: v.items[0].name })] : []), el('span', { textContent: dur(v.duration) })] : []));
  $('next').textContent = ['', 'Выбрать время', 'Указать контакты', 'Записаться'][step];
  for (const s of form.querySelectorAll('.step')) {
    const n = +s.dataset.step;
    s.classList.toggle('open', n === step);
    s.querySelector('.step-body').hidden = n !== step;
    s.querySelector('.step-head').setAttribute('aria-expanded', n === step);
  }
}

function go(n, focus = true) {
  step = n;
  message('');
  renderState();
  const head = form.querySelector(`[data-step="${n}"] .step-head`);
  if (focus) head.focus({ preventScroll: true });
  const top = head.getBoundingClientRect().top;
  if (top < 80 || top > innerHeight * 0.6) window.scrollBy({ top: top - 96, behavior: 'instant' });
}

/** Можно ли перейти на шаг n; если нет, показывает, чего не хватает. */
function allowed(n) {
  if (n > 1 && !data) {
    if (step !== 1) go(1);
    message(kind() === 'both' ? 'Выберите маникюр и педикюр.' : 'Выберите услугу.');
    return false;
  }
  if (n > 2 && !picked.time) {
    if (step !== 2) go(2);
    message('Выберите время.');
    return false;
  }
  return true;
}

function fieldError(id, text) {
  $(id + '-err').textContent = text;
  if (text) $(id).setAttribute('aria-invalid', 'true');
  else $(id).removeAttribute('aria-invalid');
}
const checks = {
  name: () => ($('name').value.trim().length < 2 ? 'Напишите имя.' : ''),
  phone: () => (/^([78]\d{10}|\d{10})$/.test($('phone').value.replace(/\D/g, '')) ? '' : 'Нужен российский номер из 11 цифр, например +7\u00a0900\u00a0000\u201100\u201100.'),
  consent: () => ($('consent').checked ? '' : 'Поставьте галочку, иначе записать не получится.'),
};
for (const id of ['name', 'phone']) {
  $(id).addEventListener('blur', () => $(id).value && fieldError(id, checks[id]()));
  $(id).addEventListener('input', () => fieldError(id, ''));
}
$('consent').addEventListener('change', () => fieldError('consent', ''));

form.addEventListener('change', (e) => {
  const t = e.target;
  if (['kind', 'manicure', 'pedicure'].includes(t.name) || t.dataset.extra) refresh();
  else if (t.name === 'date') { picked = { date: t.value, time: '' }; renderTimes(); renderState(); message(''); }
  else if (t.name === 'time') { picked.time = t.value; renderState(); message(''); }
});
for (const b of form.querySelectorAll('.step-head')) {
  b.addEventListener('click', () => {
    const n = +b.closest('.step').dataset.step;
    if (n !== step && allowed(n)) go(n);
  });
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  if (step < 3) {
    if (allowed(step + 1)) go(step + 1);
    return;
  }
  if (!allowed(3)) return;
  const bad = Object.keys(checks).filter((id) => { const err = checks[id](); fieldError(id, err); return err; });
  if (bad.length) { $(bad[0]).focus(); return; }

  $('next').disabled = true;
  message('');
  try {
    const v = data.visit;
    const { url } = await post('book', {
      ...selection(), ...picked, name: $('name').value, phone: $('phone').value, comment: [wish, $('comment').value.trim()].filter(Boolean).join('. '), work: work && +work,
      website: form.elements.website.value, consent: $('consent').checked, seen: [v.price_min, v.price_max, v.duration],
    });
    location.href = url;
  } catch (err) {
    $('next').disabled = false;
    if (['name', 'phone', 'consent'].includes(err.field)) {
      fieldError(err.field, err.message);
      $(err.field).focus();
      return;
    }
    if (err.field === 'time' || err.field === 'service') {
      await refresh();
      go(err.field === 'time' ? 2 : 1);
    }
    message(err.fromServer ? err.message : 'Нет связи с сайтом. Проверьте интернет и нажмите ещё раз.');
  }
});

// ---------- Выбор услуги из прайса и с фото ----------

async function choose(category, id) {
  form.querySelector(`[name=kind][value=${category}]`).checked = true;
  form.querySelector(`[name=${category}][value="${id}"]`).checked = true;
  go(1, false);
  await refresh();
}

for (const a of document.querySelectorAll('[data-pick]')) {
  a.addEventListener('click', () => choose(a.dataset.kind, a.dataset.pick));
}

function setWork(id, src) {
  work = id;
  $('like').hidden = !id;
  if (id) $('like').querySelector('img').src = src;
}
$('like').querySelector('button').addEventListener('click', () => setWork(null));

function setWish(text) {
  wish = text;
  $('wish').hidden = !text;
  $('wish').querySelector('p').textContent = text;
}
$('wish').querySelector('button').addEventListener('click', () => setWish(''));
$('tryon').addEventListener('submit', (e) => {
  e.preventDefault();
  const label = (name) => $('tryon').querySelector(`[name=${name}]:checked`).closest('label').textContent.trim();
  setWish(`Форма ${label('shape').toLowerCase()}, ${label('finish').toLowerCase()}, цвет ${label('color').replace(/^./, (c) => c.toLowerCase())}`);
  jump($('zapis'), e.submitter);
});

const view = $('view');
if (view) {
  const cards = new Map([...document.querySelectorAll('.grid [data-work]')].map((b) => [b.dataset.work, b.dataset]));
  let shown = null;
  for (const b of document.querySelectorAll('[data-work]')) {
    b.addEventListener('click', () => {
      shown = cards.get(b.dataset.work);
      Object.assign(view.querySelector('img'), { src: shown.src, width: shown.w, height: shown.h });
      $('view-name').textContent = shown.title || shown.name || 'Работа мастера';
      $('view-price').textContent = [shown.title && shown.name, shown.price].filter(Boolean).join(', ');
      $('view-sample').hidden = !shown.sample;
      openFrom(b.querySelector('img'), view);
    });
  }
  $('view-close').addEventListener('click', () => view.close());
  view.addEventListener('click', (e) => e.target === view && view.close());
  $('view-book').addEventListener('click', () => {
    view.close();
    setWork(shown.work, shown.src);
    if (shown.service) choose(shown.cat, shown.service);
    else go(1, false);
    jump($('zapis'));
  });
}

// pageshow срабатывает и при возврате кнопкой «Назад», когда страница берётся из кэша браузера.
addEventListener('pageshow', () => {
  $('next').disabled = false;
  refresh();
  updateSoon();
});

// ---------- Ближайшее время на первом экране ----------

async function updateSoon() {
  if (document.hidden) return;
  const tag = document.querySelector('.soon');
  let soon;
  try {
    ({ soon } = await post('soon', {}));
  } catch {
    return; // нет связи: остаётся прежняя дата, спросим в следующий раз
  }
  const text = soon ?? 'Онлайн-запись';
  if (tag.querySelector('b').textContent === text) return;
  tag.replaceChildren(...(soon ? [el('span', { textContent: 'Ближайшее время' }), ' '] : []), el('b', { textContent: text }));
  if (!form.contains(document.activeElement)) refresh();
}
setInterval(updateSoon, 30000);
document.addEventListener('visibilitychange', updateSoon);
