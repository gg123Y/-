import { fail } from '../utils/errors.js';
export const validPassword = value => typeof value === 'string' && value.length >= 8 && Buffer.byteLength(value) <= 72 && /[a-zа-яё]/i.test(value) && /\d/.test(value);
export function validate(fields) { if (Object.keys(fields).length) fail(422, 'Проверьте поля формы', fields); }
export const integer = (value, min, max) => value !== '' && Number.isInteger(Number(value)) && Number(value) >= min && Number(value) <= max;
export const text = (value, min, max) => typeof value === 'string' && value.trim().length >= min && value.length <= max;
export function validateAuth(body, register = false) {
  const errors = {};
  if (!text(body.email, 3, 255) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email)) errors.email = 'Введите корректный email';
  if (!text(body.password, 1, 72)) errors.password = 'Введите пароль (до 72 байт)';
  if (register && !validPassword(body.password)) errors.password = 'От 8 символов, буква и цифра; максимум 72 байта';
  if (register && !text(body.username, 3, 60)) errors.username = 'Имя должно содержать 3–60 символов';
  validate(errors);
}
export function validateWorkout(body) {
  const e = {};
  if (!text(body.title, 3, 120)) e.title = 'От 3 до 120 символов';
  const today = new Date().toLocaleDateString('en-CA', {timeZone:'Asia/Yekaterinburg'});
  const date = String(body.performed_at || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || Number.isNaN(Date.parse(date)) || new Date(`${date}T00:00:00Z`).toISOString().slice(0,10) !== date || date > today) e.performed_at = 'Укажите существующую дату не позднее сегодня';
  if (body.duration_min != null && body.duration_min !== '' && !integer(body.duration_min, 0, 1440)) e.duration_min = 'От 0 до 1440 минут';
  if (body.notes != null && !text(body.notes, 0, 4000)) e.notes = 'До 4000 символов';
  if (!Array.isArray(body.exercises) || body.exercises.length < 1 || body.exercises.length > 40) e.exercises = 'Добавьте от 1 до 40 упражнений';
  else body.exercises.forEach((ex, i) => {
    if (!ex || !integer(ex.exercise_id, 1, 2147483647)) e[`exercises.${i}.exercise_id`] = 'Выберите упражнение';
    if (!Array.isArray(ex?.sets) || !ex.sets.length || ex.sets.length > 30) e[`exercises.${i}.sets`] = 'Добавьте от 1 до 30 подходов';
    else ex.sets.forEach((s, j) => {
      const key = `exercises.${i}.sets.${j}`;
      if (!s || s.weight_kg === '' || !Number.isFinite(Number(s.weight_kg)) || Number(s.weight_kg) < 0 || Number(s.weight_kg) > 9999) e[`${key}.weight_kg`] = 'Вес от 0 до 9999 кг';
      if (!integer(s?.reps, 1, 1000)) e[`${key}.reps`] = 'От 1 до 1000 повторов';
      if (s?.rpe != null && s.rpe !== '' && !integer(s.rpe, 1, 10)) e[`${key}.rpe`] = 'RPE от 1 до 10';
      if (s?.is_warmup != null && typeof s.is_warmup !== 'boolean') e[`${key}.is_warmup`] = 'Ожидается логическое значение';
    });
  });
  validate(e);
}
export function safeVideo(value) {
  try { const u = new URL(value); return u.protocol === 'https:' && ['vk.com','vkvideo.ru'].includes(u.hostname) && u.pathname === '/video_ext.php' && /^-?\d+$/.test(u.searchParams.get('oid')) && /^\d+$/.test(u.searchParams.get('id')); } catch { return false; }
}
export function safeImage(value) {
  if (!value) return true;
  try { const u = new URL(value, 'http://local'); return value.startsWith('/assets/') || (u.protocol === 'https:' && u.hostname === 'images.unsplash.com'); } catch { return false; }
}
export function validateExercise(b) {
  const e = {};
  for (const [key,min,max] of [['title',3,150],['description',10,10000],['technique',10,10000]]) if (!text(b[key],min,max)) e[key] = `От ${min} до ${max} символов`;
  if (!/^[a-z0-9-]{3,120}$/.test(b.slug || '')) e.slug = 'Латинские буквы, цифры и дефис (3–120)';
  if (!['beginner','intermediate','advanced'].includes(b.difficulty)) e.difficulty = 'Выберите сложность';
  if (!safeVideo(b.vk_video_url)) e.vk_video_url = 'Нужен HTTPS embed URL VK с oid и id';
  if (!safeImage(b.thumbnail_url)) e.thumbnail_url = 'Изображение из /assets/ или images.unsplash.com';
  if (b.duration_sec != null && b.duration_sec !== '' && !integer(b.duration_sec,1,3600)) e.duration_sec = 'От 1 до 3600 секунд';
  if (typeof b.is_published !== 'boolean') e.is_published = 'Выберите статус';
  for (const key of ['muscles','equipment']) if (!Array.isArray(b[key]) || !b[key].length || b[key].length > 16 || b[key].some(x=>!integer(typeof x === 'object' ? x?.id : x,1,2147483647))) e[key] = 'Выберите элементы справочника';
  validate(e);
}
