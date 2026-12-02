// Скачивает фотографии для упражнений с Wikimedia Commons в public/assets/exercises/.
// Используется для локализации картинок: файлы лежат в проекте и отображаются
// на любом ПК без доступа к внешним CDN (например, когда images.unsplash.com недоступен).
// Запуск: node scripts/fetch-exercise-images.js
import fs from 'node:fs/promises';
import path from 'node:path';

const OUT_DIR = 'public/assets/exercises';
const API = 'https://commons.wikimedia.org/w/api.php';
const UA = 'HappyFitBot/1.0 (local fitness catalog; image localization)';

// slug упражнения -> поисковые запросы на Commons (первый удачный побеждает) + необязательные слова в названии файла
const exercises = {
 'barbell-squat': { queries: ['barbell squat exercise', 'squat weightlifting'], words: ['squat'] },
 'bench-press': { queries: ['bench press barbell', 'bench press exercise'], words: ['bench'] },
 'deadlift': { queries: ['deadlift barbell', 'deadlift weightlifting'], words: ['deadlift'] },
 'pull-ups': { queries: ['pull-ups exercise', 'pullup bar training'], words: ['pull'] },
 'push-ups': { queries: ['push-up exercise', 'pushup fitness'], words: ['push'] },
 'plank': { queries: ['plank exercise fitness', 'plank position training'], words: ['plank'] },
 'dumbbell-press': { queries: ['dumbbell shoulder press', 'overhead press dumbbell standing', 'military press dumbbell'], words: ['dumbbell', 'shoulder'] },
 'lunges': { queries: ['lunges exercise dumbbell', 'lunge exercise fitness'], words: ['lung'] },
 'biceps-curl': { queries: ['biceps curl dumbbell', 'dumbbell curl exercise'], words: ['curl'] },
 'triceps-extension': { queries: ['tricep pushdown', 'cable pushdown triceps', 'triceps kickback', 'tricep extension exercise'], words: ['tricep'] },
 'leg-press': { queries: ['leg press machine', 'leg press exercise'], words: ['leg'] },
 'romanian-deadlift': { queries: ['romanian deadlift', 'stiff leg deadlift', 'barbell hip hinge'], words: [] },
 'lateral-raise': { queries: ['lateral raise dumbbell', 'dumbbell lateral raise', 'side raise dumbbell'], words: [] },
 'bent-over-row': { queries: ['bent over row barbell', 'barbell row exercise'], words: ['row'] },
 'dips': { queries: ['dips parallel bars exercise', 'dip exercise bars', 'chest dips gym'], words: ['dip'] },
 'crunch': { queries: ['crunch exercise abs', 'sit-up exercise mat', 'abdominal exercise mat'], words: [] },
 'kettlebell-swing': { queries: ['kettlebell swing', 'kettlebell exercise swing'], words: ['kettlebell'] },
 'band-row': { queries: [], words: [], direct: 'File:Woman using a seated cable row machine at the gym.jpg' },
 'glute-bridge': { queries: [], words: [], direct: 'File:Setu Bandhasana, Heinz Grill 1992.jpg' },
 'goblet-squat': { queries: ['goblet squat kettlebell', 'goblet squat dumbbell', 'kettlebell squat'], words: [] },
 'hammer-curl': { queries: ['hammer curl dumbbell', 'neutral grip curl dumbbell', 'dumbbell curl biceps'], words: [] },
 'lat-pulldown': { queries: ['lat pulldown machine', 'pulldown exercise cable', 'pulldown gym machine'], words: ['pull'] },
 'face-pull': { queries: ['cable face pull', 'face pull rope cable', 'rear delt cable', 'cable crossover exercise'], words: ['cable'] },
 'calf-raise': { queries: [], words: [], direct: 'File:DumbbellStandingCalfRaise.JPG' },
 'hanging-leg-raise': { queries: ['leg raise exercise', 'hanging knee raise', 'leg raise bar fitness', 'knee raise gym'], words: ['leg', 'raise'] },
 'band-walk': { queries: [], words: [], direct: 'File:Strength band.png' },
 'incline-press': { queries: ['incline dumbbell press', 'incline bench press', 'incline press bench'], words: ['press'] },
 'bulgarian-squat': { queries: ['bulgarian split squat', 'split squat dumbbell', 'single leg squat bench'], words: [] }
};

// Фотографии для главной страницы (index.html)
const heroes = {
 'hero-1': { queries: ['woman fitness training gym', 'woman workout gym', 'fitness training gym'], words: [] },
 'hero-2': { queries: ['barbell gym strength training', 'weightlifting gym training', 'barbell gym'], words: [] }
};

// Название файла на Commons не должно быть схемой, книгой, церковью и т.п.
const banned = ['diagram', 'logo', 'chart', 'map', 'coat of arms', 'flag of', 'poster', 'cartoon', 'illustration', 'clipart', 'scan', 'crested', 'emblem', 'anatomy', 'skeleton', 'muscle chart', 'church', 'geograph', 'misericord', 'anuak', 'bird', 'bush thick', 'species', 'textbook', 'homes of', 'welcomes', 'vol. ', 'page ', 'jpg page'];

const headers = { 'User-Agent': UA };
const usedTitles = new Set();
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function apiQuery(params) {
 const url = new URL(API);
 for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
 for (let attempt = 0; attempt < 4; attempt++) {
  await sleep(1500); // вежливый темп: Commons отдаёт 429 при частых запросах
  const res = await fetch(url, { headers });
  if (res.status === 429) { console.log('    … 429, жду 8 с'); await sleep(8000); continue; }
  if (!res.ok) throw new Error(`Commons API ${res.status}`);
  const data = await res.json();
  return Object.values(data?.query?.pages || {}).sort((a, b) => a.index - b.index);
 }
 throw new Error('Commons API: слишком много ограничений');
}

function pickCandidate(pages, words) {
 for (const page of pages) {
  if (usedTitles.has(page.title)) continue; // не повторять фотографии между упражнениями
  const info = page.imageinfo?.[0];
  if (!info || !['image/jpeg', 'image/png'].includes(info.mime)) continue;
  if (info.width < 700 || info.height < 450) continue;
  const title = page.title.toLowerCase();
  if (banned.some(word => title.includes(word))) continue;
  if (words.length && !words.every(w => title.includes(w))) continue; // все ключевые слова должны быть в названии
  usedTitles.add(page.title);
  return { title: page.title, url: info.thumburl || info.url, mime: info.mime };
 }
 return null;
}

async function download(name, config) {
 const words = (config.words || []).map(w => w.toLowerCase());
 for (const ext of ['.jpg', '.png']) { // пропускаем уже скачанные
  try {
   const stat = await fs.stat(path.join(OUT_DIR, name + ext));
   if (stat.size > 15000) { console.log(`  = ${name}${ext} уже скачан`); return { file: name + ext, source: prevReport[name]?.source || 'уже скачан' }; }
  } catch {}
 }
 // прямое скачивание по названию файла на Commons (для упражнений, где поиск не дал результата)
 if (config.direct) {
  console.log(`  ~ ${name}: прямой поиск файла "${config.direct.slice(0, 60)}..."`);
  const url = new URL(API);
  url.searchParams.set('action', 'query');
  url.searchParams.set('format', 'json');
  url.searchParams.set('titles', config.direct);
  url.searchParams.set('prop', 'imageinfo');
  url.searchParams.set('iiprop', 'url|mime|size');
  url.searchParams.set('iiurlwidth', '900');
  for (let attempt = 0; attempt < 3; attempt++) {
   await sleep(1500);
   const res = await fetch(url, { headers });
   if (res.status === 429) { await sleep(8000); continue; }
   if (!res.ok) { console.log(`  ! ${name}: HTTP ${res.status}`); continue; }
   const data = await res.json();
   const page = Object.values(data?.query?.pages || {})[0];
   if (!page || page.missing) { console.log(`  ! ${name}: файл не найден`); continue; }
   const info = page.imageinfo?.[0];
   if (!info || !['image/jpeg', 'image/png'].includes(info.mime)) { console.log(`  ! ${name}: неверный MIME`); continue; }
   usedTitles.add(page.title);
   const ext = info.mime === 'image/png' ? '.png' : '.jpg';
   const file = path.join(OUT_DIR, name + ext);
   const res2 = await fetch(info.thumburl || info.url, { headers });
   if (!res2.ok) { console.log(`  ! ${name}: скачивание ${res2.status}`); continue; }
   const buf = Buffer.from(await res2.arrayBuffer());
   if (buf.length < 5000) { console.log(`  ~ ${name}: файл слишком маленький`); continue; }
   await fs.writeFile(file, buf);
   console.log(`  + ${name}${ext} ← ${page.title} (${(buf.length / 1024).toFixed(0)} КБ)`);
   return { file: name + ext, source: page.title };
  }
  console.log(`  ✗ ${name}: не удалось скачать`);
  return null;
 }
 for (const query of config.queries) {
  let pages;
  try {
   pages = await apiQuery({ action: 'query', format: 'json', generator: 'search', gsrsearch: query, gsrnamespace: 6, gsrlimit: 12, prop: 'imageinfo', iiprop: 'url|mime|size', iiurlwidth: 900 });
  } catch (error) { console.log(`  ! ${name}: API ошибка "${query}" — ${error.message}`); continue; }
  const found = pickCandidate(pages, words);
  if (!found) { console.log(`  ~ ${name}: нет подходящего по запросу "${query}"`); continue; }
  const ext = found.mime === 'image/png' ? '.png' : '.jpg';
  const file = path.join(OUT_DIR, name + ext);
  const res = await fetch(found.url, { headers });
  if (!res.ok) { console.log(`  ! ${name}: скачивание ${res.status}`); continue; }
  const buf = Buffer.from(await res.arrayBuffer());
  if (buf.length < 15000) { console.log(`  ~ ${name}: файл слишком маленький (${buf.length} б), пропускаю`); continue; }
  await fs.writeFile(file, buf);
  console.log(`  + ${name}${ext} ← ${found.title} (${(buf.length / 1024).toFixed(0)} КБ)`);
  return { file: name + ext, source: found.title };
 }
 console.log(`  ✗ ${name}: ничего не найдено`);
 return null;
}

await fs.mkdir(OUT_DIR, { recursive: true });
const report = {};
let prevReport = {};
try { // продолжаем прошлый запуск: уже использованные файлы не берём повторно
 prevReport = JSON.parse(await fs.readFile(path.join(OUT_DIR, 'report.json'), 'utf8'));
 for (const value of Object.values(prevReport)) if (value?.source && value.source !== 'уже скачан') usedTitles.add(value.source);
} catch {}
console.log('Упражнения:');
for (const [slug, config] of Object.entries(exercises)) report[slug] = await download(slug, config);
console.log('Главная страница:');
for (const [name, config] of Object.entries(heroes)) report[name] = await download(name, config);
const missing = Object.entries(report).filter(([, v]) => !v).map(([k]) => k);
console.log(missing.length ? `Не найдено (${missing.length}): ${missing.join(', ')}` : 'Все изображения скачаны.');
await fs.writeFile(path.join(OUT_DIR, 'report.json'), JSON.stringify(report, null, 1));
