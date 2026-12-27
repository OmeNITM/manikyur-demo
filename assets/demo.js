// Показ без сервера: свободное время считается здесь, записи лежат в этом браузере.
const demo = (() => {
  const D = {"week": {"1": [600, 1200], "2": [600, 1200], "3": [600, 1200], "4": [600, 1200], "5": [600, 1200], "6": [600, 1080], "7": null}, "step": 30, "buffer": 15, "lead_hours": 3, "horizon_days": 30, "cancel_hours": 24, "services": [{"id": 11, "category": "extra", "name": "Снятие чужого покрытия", "price_min": 200, "price_max": 200, "duration": 20, "max_qty": 1}, {"id": 12, "category": "extra", "name": "Дизайн", "price_min": 50, "price_max": 200, "duration": 20, "max_qty": 1}, {"id": 13, "category": "extra", "name": "Френч", "price_min": 200, "price_max": 200, "duration": 20, "max_qty": 1}, {"id": 14, "category": "extra", "name": "Наращивание ногтя", "price_min": 100, "price_max": 100, "duration": 10, "max_qty": 10}, {"id": 15, "category": "extra", "name": "SPA-уход", "price_min": 300, "price_max": 300, "duration": 20, "max_qty": 1}, {"id": 1, "category": "manicure", "name": "Комбинированный маникюр", "price_min": 1000, "price_max": 1000, "duration": 60, "max_qty": 1}, {"id": 2, "category": "manicure", "name": "Комплекс 1", "price_min": 1700, "price_max": 1700, "duration": 120, "max_qty": 1}, {"id": 3, "category": "manicure", "name": "Комплекс 2", "price_min": 2000, "price_max": 2000, "duration": 150, "max_qty": 1}, {"id": 4, "category": "manicure", "name": "Комплекс 3", "price_min": 2500, "price_max": 2500, "duration": 180, "max_qty": 1}, {"id": 5, "category": "pedicure", "name": "Педикюр без покрытия", "price_min": 1700, "price_max": 1700, "duration": 90, "max_qty": 1}, {"id": 6, "category": "pedicure", "name": "Педикюр с покрытием", "price_min": 2000, "price_max": 2000, "duration": 120, "max_qty": 1}, {"id": 7, "category": "pedicure", "name": "Сложный педикюр без покрытия", "price_min": 2000, "price_max": 2000, "duration": 120, "max_qty": 1}, {"id": 8, "category": "pedicure", "name": "Сложный педикюр с покрытием", "price_min": 2300, "price_max": 2300, "duration": 150, "max_qty": 1}, {"id": 9, "category": "pedicure", "name": "Только пальчики", "price_min": 800, "price_max": 800, "duration": 45, "max_qty": 1}, {"id": 10, "category": "pedicure", "name": "Только пальчики с покрытием", "price_min": 1300, "price_max": 1300, "duration": 75, "max_qty": 1}], "shortest": 45, "photos": {"1": "photos/54c36552fc9b1c244da39e81.webp", "2": "photos/f3dd228f334e487b738467cd.webp", "3": "photos/82f1d89b4ba2c1226ecc058d.webp", "4": "photos/44979b8e4a8891d3197c27e7.webp", "5": "photos/cd94e134f120ec622c7706d8.webp", "6": "photos/f7a556eb8a7bc1d56814ddae.webp", "7": "photos/ae025ae7dead865f88d03fe2.webp", "8": "photos/a22955c7664ce8dc1885f8cb.webp", "9": "photos/993f8762375ceedf943286b3.webp", "10": "photos/8d3ec01cadaade8e2033c0c2.webp", "11": "photos/1b88b398e619def8cded5d19.webp", "12": "photos/d569380d1f69f1ed1de1bd10.webp", "13": "photos/3f21a4e5e777795a8025ff8b.webp", "14": "photos/8a3be9e2d0c5008a26f32c7c.webp"}};
  const MIN = 60000, HOUR = 60 * MIN, DAY = 24 * HOUR, MSK = 3 * HOUR;
  const KEY = 'manikyur-demo';
  const hm = (m) => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  const at = (date, min) => Date.parse(date + 'T00:00:00Z') - MSK + min * MIN;
  const fail = (text, field = '') => { throw Object.assign(new Error(text), { field, fromServer: true }); };
  const dateText = (date, weekday) => new Intl.DateTimeFormat('ru', { timeZone: 'UTC', day: 'numeric', month: 'long', ...(weekday && { weekday: 'long' }) }).format(new Date(date + 'T00:00:00Z')).replace(/(\d) /, '$1\u00a0');

  function load() {
    try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; }
  }
  function save(list) {
    try { localStorage.setItem(KEY, JSON.stringify(list)); } catch { fail('Браузер не даёт сохранить запись. Откройте ссылку в обычной вкладке.'); }
  }

  function visit(sel) {
    const items = [];
    const add = (id, category, qty = 1) => {
      const s = D.services.find((x) => x.id === +id && x.category === category);
      if (!s) fail('Эта услуга сейчас недоступна. Обновите страницу и выберите другую.', 'service');
      const n = Math.max(1, Math.min(qty, s.max_qty));
      items.push({ id: s.id, name: s.name, qty: n, price_min: s.price_min * n, price_max: s.price_max * n, duration: s.duration * n });
    };
    if (sel.manicure) {
      add(sel.manicure, 'manicure');
      for (const [id, qty] of Object.entries(sel.extras)) add(id, 'extra', qty);
    }
    if (sel.pedicure) add(sel.pedicure, 'pedicure');
    const sum = (k) => items.reduce((a, i) => a + i[k], 0);
    return { items, price_min: sum('price_min'), price_max: sum('price_max'), duration: sum('duration') };
  }

  function days(duration) {
    const now = Date.now();
    const today = Math.floor((now + MSK) / DAY) * DAY;
    const booked = load().filter((b) => b.status === 'new');
    return Array.from({ length: D.horizon_days + 1 }, (_, i) => {
      const d = new Date(today + i * DAY);
      const date = d.toISOString().slice(0, 10);
      const hours = D.week[d.getUTCDay() || 7];
      const busy = booked.filter((b) => b.date === date).map((b) => [b.start - D.buffer, b.end + D.buffer]);
      const slots = [];
      for (let t = hours?.[0]; hours && t + duration <= hours[1]; t += D.step) {
        if (at(date, t) >= now + D.lead_hours * HOUR && !busy.some(([s, e]) => t < e && s < t + duration)) slots.push(hm(t));
      }
      return { date, slots };
    });
  }

  return {
    dateText, hm, load, save,
    cancelHours: D.cancel_hours,
    starts: (b) => at(b.date, b.start),
    nearest: () => days(D.shortest).find((d) => d.slots.length),
    soon() {
      const d = this.nearest();
      return { soon: d ? `${dateText(d.date)}, ${d.slots[0]}` : null };
    },
    slots(sel) {
      const v = visit(sel);
      return { visit: v, days: days(v.duration) };
    },
    book(sel) {
      const v = visit(sel);
      if (!days(v.duration).find((d) => d.date === sel.date)?.slots.includes(sel.time)) fail('Это время уже заняли. Выберите другое.', 'time');
      const [h, m] = sel.time.split(':').map(Number);
      const id = Math.random().toString(36).slice(2, 12);
      save([...load(), { id, date: sel.date, start: h * 60 + m, end: h * 60 + m + v.duration, status: 'new', photo: D.photos[sel.work] || '', items: v.items, price_min: v.price_min, price_max: v.price_max }]);
      return { url: 'visit.html?t=' + id };
    },
  };
})();

const tag = document.querySelector('.soon');
const { soon } = tag ? demo.soon() : {};
if (soon) {
  tag.innerHTML = '<span>Ближайшее время</span> <b></b>';
  tag.querySelector('b').textContent = soon;
}
