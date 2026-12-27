// Показ кабинета: всё можно открыть и попробовать, сохранять некуда
const note = Object.assign(document.createElement('p'), { className: 'ok demo-note' });
note.setAttribute('role', 'status');
addEventListener('submit', (e) => {
  e.preventDefault();
  e.stopImmediatePropagation();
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
