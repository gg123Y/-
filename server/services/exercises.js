import { query } from '../db/pool.js';
import { fail } from '../utils/errors.js';
import { integer } from '../middleware/validator.js';
export const exerciseSelect = `SELECT e.*,
 COALESCE((SELECT json_agg(json_build_object('id',m.id,'slug',m.slug,'name',m.name,'is_primary',em.is_primary) ORDER BY em.is_primary DESC,m.id) FROM exercise_muscles em JOIN muscle_groups m ON m.id=em.muscle_group_id WHERE em.exercise_id=e.id),'[]') AS muscles,
 COALESCE((SELECT json_agg(json_build_object('id',eq.id,'slug',eq.slug,'name',eq.name)) FROM exercise_equipment ee JOIN equipment eq ON eq.id=ee.equipment_id WHERE ee.exercise_id=e.id),'[]') AS equipment,
 (SELECT count(*)::int FROM workout_exercises we WHERE we.exercise_id=e.id) AS popularity`;
const arrayParam = value => Array.isArray(value) ? value.flatMap(x=>String(x).split(',')) : String(value || '').split(',').filter(Boolean);
export async function listExercises(filters, admin = false, userId = null) {
  const values = []; const clauses = admin ? [] : ['e.is_published=TRUE'];
  const param = value => {values.push(value);return `$${values.length}`;};
  if (filters.q) clauses.push(`e.title ILIKE ${param('%'+String(filters.q).slice(0,150)+'%')}`);
  for (const [key,table,ref] of [['muscles','exercise_muscles','muscle_group_id'],['equipment','exercise_equipment','equipment_id']]) {
    const arr = arrayParam(filters[key] || filters[key+'[]']);
    if (arr.length) clauses.push(`EXISTS(SELECT 1 FROM ${table} rel JOIN ${key === 'muscles' ? 'muscle_groups' : 'equipment'} d ON d.id=rel.${ref} WHERE rel.exercise_id=e.id AND d.slug=ANY(${param(arr)}::text[]))`);
  }
  const difficulty = arrayParam(filters.difficulty || filters['difficulty[]']);
  if (difficulty.length) clauses.push(`e.difficulty=ANY(${param(difficulty)}::text[])`);
  if (filters.favorites === 'true') {if (!userId) fail(401,'Войдите для просмотра избранного');clauses.push(`EXISTS(SELECT 1 FROM favorites f WHERE f.exercise_id=e.id AND f.user_id=${param(userId)})`);}
  const where = clauses.length ? 'WHERE '+clauses.join(' AND ') : '';
  const page = integer(filters.page,1,100000) ? Number(filters.page) : 1;
  const limit = integer(filters.limit,1,50) ? Number(filters.limit) : 12;
  const sort = {new:'e.created_at DESC,e.id DESC',popular:'popularity DESC,e.id',alpha:'e.title,e.id'}[filters.sort] || 'e.created_at DESC,e.id DESC';
  const total = Number((await query(`SELECT count(*) FROM exercises e ${where}`,values)).rows[0].count);
  const items = (await query(`${exerciseSelect} FROM exercises e ${where} ORDER BY ${sort} LIMIT ${param(limit)} OFFSET ${param((page-1)*limit)}`,values)).rows;
  return {items,pagination:{page,limit,total,pages:Math.ceil(total/limit)}};
}
export async function getExercise(slug, userId) {
  const field = /^\d+$/.test(slug) ? 'e.id' : 'e.slug';
  const item = (await query(`${exerciseSelect} FROM exercises e WHERE ${field}=$1 AND e.is_published=TRUE`,[slug])).rows[0];
  if (!item) fail(404,'Упражнение не найдено');
  item.is_favorite = userId ? (await query('SELECT 1 FROM favorites WHERE user_id=$1 AND exercise_id=$2',[userId,item.id])).rowCount > 0 : false;
  return item;
}
export async function writeExercise(client,b,userId,id) {
  const values=[b.slug,b.title.trim(),b.description,b.technique,b.vk_video_url,b.thumbnail_url || null,b.difficulty,b.duration_sec || null,b.is_published];
  let row;
  if (id) row=(await client.query('UPDATE exercises SET slug=$1,title=$2,description=$3,technique=$4,vk_video_url=$5,thumbnail_url=$6,difficulty=$7,duration_sec=$8,is_published=$9,updated_at=NOW() WHERE id=$10 RETURNING *',[...values,id])).rows[0];
  else row=(await client.query('INSERT INTO exercises(slug,title,description,technique,vk_video_url,thumbnail_url,difficulty,duration_sec,is_published,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *',[...values,userId])).rows[0];
  if (!row) fail(404,'Упражнение не найдено');
  await client.query('DELETE FROM exercise_muscles WHERE exercise_id=$1',[row.id]);
  await client.query('DELETE FROM exercise_equipment WHERE exercise_id=$1',[row.id]);
  for (const m of b.muscles) await client.query('INSERT INTO exercise_muscles VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[row.id,typeof m==='object'?m.id:m,typeof m==='object'?!!m.is_primary:false]);
  for (const eq of b.equipment) await client.query('INSERT INTO exercise_equipment VALUES($1,$2) ON CONFLICT DO NOTHING',[row.id,eq]);
  return row;
}
