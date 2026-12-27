// Подбор цвета ползунками, общий для примерки и кабинета
const mix = {
  hsl(hex) {
    const [r, g, b] = [1, 3, 5].map((k) => parseInt(hex.slice(k, k + 2), 16) / 255), max = Math.max(r, g, b), d = max - Math.min(r, g, b), l = max - d / 2;
    const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) * 100 : 0, l * 100];
  },
  code: (h, s, l) => '#' + [0, 8, 4].map((n) => {
    const k = (n + h / 30) % 12, v = l / 100 - s / 100 * Math.min(l / 100, 1 - l / 100) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(v * 255).toString(16).padStart(2, '0');
  }).join(''),
  paint(box, [h, s, l]) {
    const vars = { h, s: s + '%', l: l + '%', tl: Math.min(80, Math.max(40, l)) + '%', ts: Math.min(90, Math.max(35, s)) + '%' };
    for (const k in vars) box.style.setProperty('--' + k, vars[k]);
  },
  // Кружок гаммы сложен из трёх её оттенков
  trio(list) {
    const [a, b, c] = [1, 3, 6].map((k) => list[Math.min(k, list.length - 1)]);
    return `linear-gradient(135deg, ${a} 36%, ${b} 36% 64%, ${c} 64%)`;
  },
};
