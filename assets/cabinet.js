// Показ кабинета: всё можно открыть и попробовать, сохранять некуда
const note = Object.assign(document.createElement('p'), { className: 'ok demo-note' });
note.setAttribute('role', 'status');
addEventListener('submit', (e) => {
  e.preventDefault();
  e.stopImmediatePropagation();
  const own = e.target.closest('[data-own]');
  if (own) {
    const change = e.submitter.dataset.ok ? { ok: true } : { status: 'cancelled' };
    demo.save(demo.load().map((b) => (b.id === own.dataset.own ? { ...b, ...change } : b)));
    showOwn();
    return;
  }
  note.textContent = 'Это показ, поэтому ничего не сохранилось. В рабочем кабинете изменение сразу появится на сайте.';
  document.body.append(note);
  clearTimeout(note.timer);
  note.timer = setTimeout(() => note.remove(), 5000);
}, true);
for (const a of document.querySelectorAll('.tips a')) a.addEventListener('click', (e) => {
  e.preventDefault();
  const color = a.querySelector('.tip').dataset.color;
  document.querySelector('.tips [aria-current]')?.removeAttribute('aria-current');
  a.setAttribute('aria-current', 'true');
  document.getElementById('name').value = color ? a.textContent.trim() : '';
  if (color) {
    const hex = document.getElementById('hex');
    hex.value = color;
    hex.dispatchEvent(new Event('input'));
  }
  document.querySelector('.mine .btn').textContent = color ? 'Сохранить оттенок' : 'Добавить оттенок';
  document.getElementById('tone').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
});

// Записи, сделанные на главной в этом же браузере, встают в общий список
const visits = document.getElementById('list');
let known = null;
function showOwn() {
  if (!visits || visits.querySelector('[data-own] details[open]') && !document.activeElement?.closest('[data-own]')) return;
  for (const n of visits.querySelectorAll('[data-own], h2.own')) n.remove();
  const mine = demo.load().filter((b) => b.status === 'new' && demo.starts(b) > Date.now()).sort((a, b) => demo.starts(a) - demo.starts(b));
  for (const b of mine) {
    let head = visits.querySelector(`h2[data-date="${b.date}"]`);
    if (!head) {
      head = Object.assign(document.createElement('h2'), { className: 'own', textContent: demo.dateText(b.date, true) });
      head.dataset.date = b.date;
      visits.insertBefore(head, [...visits.querySelectorAll('h2')].find((h) => h.dataset.date > b.date) ?? null);
    }
    const card = document.createElement('article');
    card.className = 'visit ' + (b.ok ? 'confirmed' : 'new') + (known && !known.has(b.id) ? ' fresh' : '');
    card.dataset.own = b.id;
    card.innerHTML = `<div class="visit-time"><b>${demo.hm(b.start)}</b><span>до ${demo.hm(b.end)}</span></div>
      <div class="visit-body"><p><strong>Ваша пробная запись</strong></p><p class="what"></p><p class="status">${b.ok ? 'Подтверждена' : 'Ждёт подтверждения'}</p></div>
      <div class="visit-act">${b.ok ? '' : '<form><button class="btn small" data-ok="1">Подтвердить</button></form>'}<details><summary>Отменить</summary><form><button class="btn ghost small">Да, отменить визит</button></form></details></div>`;
    card.querySelector('.what').textContent = b.items.map((i) => i.name + (i.qty > 1 ? ` ×${i.qty}` : '')).join(', ');
    let next = head.nextElementSibling;
    while (next?.matches('article') && next.querySelector('.visit-time b').textContent < demo.hm(b.start)) next = next.nextElementSibling;
    visits.insertBefore(card, next);
  }
  if (known && mine.some((b) => !known.has(b.id))) document.querySelector('.news').textContent = 'Новая запись';
  known = new Set(mine.map((b) => b.id));
}
showOwn();
addEventListener('storage', showOwn);
addEventListener('pageshow', showOwn);
