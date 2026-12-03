import { api } from './api.js';
import { lineChart } from './charts.js';
import { muscleFigure } from './muscle-figures.js';
import { button, date, h, link, pluralize, skeleton } from './ui.js';

const levels = ['0', '1–3', '4–9', '10+'];
const sides = [['front', 'Спереди'], ['back', 'Сзади']];
const weightFormat = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const dayLabel = value => date(value + 'T12:00:00');
const setLabel = n => pluralize(n, ['подход', 'подхода', 'подходов']);
const workoutLabel = n => pluralize(n, ['тренировка', 'тренировки', 'тренировок']);

function activityLevel(sets) {
  if (sets >= 10) return 3;
  if (sets >= 4) return 2;
  return sets > 0 ? 1 : 0;
}

function weightChange(history) {
  if (history.every(point => point.weight === 0)) return 'С собственным весом';
  const first = history[0].weight;
  const last = history.at(-1).weight;
  if (history.length < 2 || first === null || last === null) return 'Пока мало данных';
  const delta = Math.round((last - first) * 100) / 100;
  return `${weightFormat.format(first)} → ${weightFormat.format(last)} кг · ${delta > 0 ? '+' : ''}${weightFormat.format(delta)} кг`;
}

function exerciseDetails(exercise) {
  const technique = h('a', {
    class: 'muscle-technique',
    href: '/exercise.html?slug=' + encodeURIComponent(exercise.slug)
  }, exercise.title);
  const knownWeights = exercise.history.filter(point => point.weight !== null);
  const history = h('details', {},
    h('summary', {}, 'История рабочих весов'),
    knownWeights.length ? lineChart(knownWeights) : h('p', { class: 'muted' }, 'Пока мало данных'));
  return h('li', { class: 'muscle-exercise' },
    technique,
    h('div', { class: 'muted' },
      `${exercise.is_primary ? 'Основная' : 'Вспомогательная'} · ${setLabel(exercise.sets)} · ${dayLabel(exercise.last_date)}`),
    h('strong', {}, weightChange(exercise.history)),
    history);
}

export function createMuscleMap() {
  let days = 30;
  let selection = 'shoulders';
  let request = 0;
  let data;
  const panel = h('div', { class: 'muscle-panel' });
  const selectedStatus = h('p', { class: 'muscle-status', role: 'status' });
  const groupButtons = h('div', { class: 'muscle-controls', role: 'group', 'aria-label': 'Группы мышц' });
  const figures = h('div', { class: 'muscle-figures', 'data-side': 'front' }, sides.map(([id, label]) =>
    h('figure', { 'data-view': id }, muscleFigure(id, label), h('figcaption', {}, label))));
  const areas = [...figures.querySelectorAll('[data-muscle]')];
  const legend = h('div', { class: 'muscle-legend' }, h('span', {}, 'Основные рабочие подходы'),
    levels.map((label, index) => h('span', {}, h('i', { 'data-level': index, 'aria-hidden': 'true' }), label)));
  const mobileButtons = sides.map(([id, label]) => button(label, () => {
    figures.dataset.side = id;
    mobileButtons.forEach((control, index) => control.setAttribute('aria-pressed', String(sides[index][0] === id)));
  }, 'small'));
  mobileButtons.forEach((control, index) => control.setAttribute('aria-pressed', String(index === 0)));
  const map = h('div', {},
    h('div', { class: 'muscle-controls muscle-side', role: 'group', 'aria-label': 'Вид фигуры' }, mobileButtons),
    figures, legend, groupButtons);
  const body = h('div', { class: 'muscle-layout' }, map, panel);
  const periodButtons = [7, 30, 90].map(period => {
    const control = button(period + ' дней', () => {
      if (days === period) return;
      days = period;
      for (const item of periodButtons) item.setAttribute('aria-pressed', String(Number(item.dataset.days) === days));
      load();
    }, 'small');
    control.dataset.days = period;
    control.setAttribute('aria-pressed', String(days === period));
    return control;
  });
  const section = h('section', { class: 'chart-box muscle-map', 'aria-labelledby': 'muscle-map-title' },
    h('div', { class: 'muscle-header' }, h('h2', { id: 'muscle-map-title' }, 'Карта прокачки'),
      h('div', { class: 'muscle-controls', role: 'group', 'aria-label': 'Период карты' }, periodButtons)),
    selectedStatus, body);

  function choose(slug) {
    if (!data || !data.groups.some(group => group.slug === slug)) return;
    selection = slug;
    renderSelection();
  }

  for (const area of areas) {
    area.addEventListener('click', () => choose(area.dataset.muscle));
    area.addEventListener('keydown', event => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      choose(area.dataset.muscle);
    });
  }

  function renderSelection() {
    const group = data.groups.find(item => item.slug === selection);
    for (const control of [...areas.filter(area => area.hasAttribute('role')), ...groupButtons.children]) {
      control.setAttribute('aria-pressed', String(control.dataset.muscle === selection));
    }
    const contents = [];
    if (!data.has_workouts) {
      contents.push(h('p', {}, 'Добавь первую тренировку, чтобы увидеть активность на карте'),
        link('Открыть дневник', '/diary.html', 'sticker'));
    }
    if (group) {
      selectedStatus.textContent = `${group.name} · ${setLabel(group.sets)}`;
      const outside = group.last_date && (group.last_date < data.start_date || group.last_date > data.today);
      contents.unshift(h('h3', {}, group.name),
        h('p', { class: 'muted' }, group.last_date
          ? 'Последняя тренировка · ' + dayLabel(group.last_date) + (outside ? ' · вне выбранного периода' : '')
          : 'Пока нет записей с рабочими подходами для этой группы'),
        h('div', { class: 'muscle-totals' },
          h('strong', {}, setLabel(group.sets)), h('strong', {}, workoutLabel(group.workouts))),
        h('small', { class: 'muted' }, 'По основным рабочим подходам'));
      if (group.exercises.length) {
        if (!group.sets) contents.push(h('p', {}, 'Основных подходов за период не было.'));
        contents.push(h('p', { class: 'muted' }, 'Сравниваем максимальный рабочий вес в первой и последней тренировке за период.'),
          h('ul', { class: 'muscle-exercises' }, group.exercises.map(exerciseDetails)));
      } else if (data.has_workouts) {
        contents.push(h('p', {}, 'За этот период подходов нет. Выбери другой период или посмотри упражнения для этой группы.'),
          link('Упражнения для группы', '/exercises.html?muscles=' + encodeURIComponent(group.slug), 'small'));
      }
    }
    panel.replaceChildren(...contents);
  }

  function render() {
    if (!data.groups.some(group => group.slug === selection)) selection = data.groups[0]?.slug;
    const groups = new Map(data.groups.map(group => [group.slug, group]));
    for (const area of areas) {
      const group = groups.get(area.dataset.muscle);
      area.dataset.level = activityLevel(group?.sets ?? 0);
      if (!group) {
        for (const attr of ['role', 'tabindex', 'aria-label', 'aria-pressed']) area.removeAttribute(attr);
        area.setAttribute('aria-hidden', 'true');
        continue;
      }
      area.removeAttribute('aria-hidden');
      area.setAttribute('role', 'button');
      area.setAttribute('tabindex', '0');
      area.setAttribute('aria-label', `${group.name} · ${setLabel(group.sets)}`);
    }
    groupButtons.replaceChildren(...data.groups.map(group => {
      const control = button(`${group.name} · ${group.sets}`, () => choose(group.slug), 'small');
      control.dataset.muscle = group.slug;
      return control;
    }));
    renderSelection();
    body.replaceChildren(map, panel);
  }

  async function load() {
    const token = ++request;
    data = undefined;
    selectedStatus.textContent = 'Загружаем карту…';
    skeleton(body, 2);
    try {
      const result = await api('/progress/muscle-map?days=' + days);
      if (token !== request) return;
      data = result;
      render();
    } catch (error) {
      if (token !== request) return;
      selectedStatus.textContent = 'Не удалось загрузить карту.';
      body.replaceChildren(h('div', { class: 'muscle-panel' },
        h('p', {}, error.message), button('Повторить', load, 'sticker')));
    } finally {
      if (token === request) body.removeAttribute('aria-busy');
    }
  }

  load();
  return section;
}
