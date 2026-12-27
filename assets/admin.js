// Фото с телефона уменьшаются до загрузки: так они проходят лимит хостинга и теряют координаты съёмки.
// Каждое фото уходит отдельным запросом, иначе большая пачка не пролезает в лимит PHP.
for (const form of document.querySelectorAll('.upload')) form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const input = form.querySelector('[type=file]');
  const button = form.querySelector('.btn');
  const state = form.querySelector('.upload-state');
  const files = [...input.files];
  const failed = [];
  button.disabled = true;
  for (const [i, file] of files.entries()) {
    state.textContent = `Загружаем фото ${i + 1} из ${files.length}`;
    try {
      const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
      const k = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
      const c = Object.assign(document.createElement('canvas'), { width: Math.round(bmp.width * k), height: Math.round(bmp.height * k) });
      c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
      bmp.close();
      const body = new FormData(form);
      body.delete('photos[]');
      body.set('quiet', '1');
      body.set('photos[]', await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.84)), 'photo.jpg');
      const res = await fetch(location.href, { method: 'POST', body });
      if (res.status !== 204) failed.push(`${file.name}: ${res.status === 422 ? await res.text() : 'сервер не принял фото.'}`);
    } catch (err) {
      failed.push(`${file.name}: ${err instanceof TypeError ? 'нет связи, попробуйте ещё раз.' : 'файл не открылся, сохраните его как JPG.'}`);
    }
  }
  if (!failed.length) { location.href = `${location.pathname}?tab=works&t=${Date.now()}#w${form.elements.id?.value ?? ''}`; return; }
  state.textContent = `Загружено ${files.length - failed.length} из ${files.length}. ${failed.join(' ')}`;
  input.value = '';
  button.disabled = false;
});

for (const x of document.querySelectorAll('[data-color]')) {
  const list = x.dataset.color.split(' ').filter(Boolean);
  x.style.background = list.length > 1 ? mix.trio(list) : list[0] ?? '';
}
const tone = document.querySelector('.mine');
if (tone) {
  const hex = document.getElementById('hex');
  const sliders = ['hue', 'sat', 'lit'].map((id) => document.getElementById(id));
  const show = (v) => { document.getElementById('own-tip').style.background = hex.value; mix.paint(tone, v); };
  const typed = () => {
    if (!/^#[0-9a-f]{6}$/i.test(hex.value)) return;
    const v = mix.hsl(hex.value);
    sliders.forEach((s, k) => { s.value = v[k]; });
    show(v);
  };
  for (const s of sliders) s.addEventListener('input', () => {
    const v = sliders.map((i) => +i.value);
    hex.value = mix.code(...v);
    show(v);
  });
  hex.addEventListener('input', () => { if (/^[0-9a-f]{6}$/i.test(hex.value)) hex.value = '#' + hex.value; typed(); });
  typed();
}

// Новые записи и отмены появляются в списке сами
const list = document.querySelector('#list[data-live]');
if (list) {
  const ids = (box) => [...box.querySelectorAll('[data-id]')].map((v) => v.dataset.id);
  let seen = list.innerHTML;
  const update = async () => {
    if (document.hidden) return;
    let page;
    try {
      const res = await fetch('admin.php?tab=bookings', { cache: 'no-store' });
      if (!res.ok) return;
      page = new DOMParser().parseFromString(await res.text(), 'text/html');
    } catch {
      return;
    }
    const next = page.querySelector('#list');
    if (!next) { location.reload(); return; } // вход закончился
    // Пока мастер работает с кнопками в списке, его не трогаем: обновим в следующий раз
    if (next.innerHTML === seen || list.querySelector('details[open]') || list.contains(document.activeElement)) return;
    const old = new Set(ids(list));
    const fresh = ids(next).filter((id) => !old.has(id));
    seen = next.innerHTML;
    list.replaceChildren(...next.childNodes);
    for (const id of fresh) list.querySelector(`[data-id="${id}"]`).classList.add('fresh');
    document.querySelector('.news').textContent = fresh.length > 1 ? `Новых записей: ${fresh.length}` : fresh.length ? 'Новая запись' : 'Список обновился';
  };
  setInterval(update, 15000);
  document.addEventListener('visibilitychange', update);
}
