const nb = '\u00a0';
const money = (n) => (n >= 10000 ? String(n).replace(/\B(?=(\d{3})+$)/g, nb) : String(n));
const price = (a, b) => (a === b ? money(a) : `${money(a)}–${money(b)}`) + nb + '₽';
const id = new URLSearchParams(location.search).get('t');
const booking = demo.load().find((b) => b.id === id);
const $ = (s) => document.querySelector(s);
const el = (tag, text) => Object.assign(document.createElement(tag), { textContent: text });

function show() {
  const b = booking;
  const past = b && demo.starts(b) < Date.now();
  const cancelled = b?.status === 'cancelled';
  const title = !b ? 'Запись не найдена' : cancelled ? 'Запись отменена' : past ? 'Визит уже прошёл' : 'Время за вами';
  document.title = $('h1').textContent = title;
  $('#lead').textContent = b ? 'Так страницу визита увидит клиент. Это демо-версия, мастеру запись не ушла.' : 'В демо-версии запись видна только в том браузере, где её сделали.';
  $('#again').hidden = b && !cancelled && !past;
  $('#again').textContent = b ? 'Записаться снова' : 'Записаться';
  $('.sum').hidden = !b;
  $('details').hidden = $('#late').hidden = true;
  if (!b) return;
  const img = $('.sum img');
  img.hidden = !b.photo;
  if (b.photo) img.src = b.photo;
  $('.sum-when').textContent = `${demo.dateText(b.date, true)}, ${demo.hm(b.start)}–${demo.hm(b.end)}`;
  $('.sum ul').replaceChildren(...b.items.map((i) => {
    const li = document.createElement('li');
    li.append(el('span', i.name + (i.qty > 1 ? ` ×${i.qty}` : '')), el('span', price(i.price_min, i.price_max)));
    return li;
  }));
  $('.sum-total b').textContent = price(b.price_min, b.price_max);
  if (cancelled || past) return;
  const free = demo.starts(b) >= Date.now() + demo.cancelHours * 3600000;
  $('details').hidden = !free;
  $('#late').hidden = free;
}

$('.cancel').addEventListener('submit', (e) => {
  e.preventDefault();
  booking.status = 'cancelled';
  demo.save(demo.load().map((b) => (b.id === id ? booking : b)));
  show();
  scrollTo({ top: 0 });
});
show();
