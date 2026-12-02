import { Router } from 'express';
import { auth,requireAdmin,csrf } from '../middleware/auth.js';
import { validateExercise,validate,text,integer } from '../middleware/validator.js';
import { query,transaction } from '../db/pool.js';
import { wrap,fail } from '../utils/errors.js';
import { listExercises,exerciseSelect,writeExercise } from '../services/exercises.js';
const router=Router();router.use(auth,requireAdmin);router.use((req,res,next)=>['GET','HEAD'].includes(req.method)?next():csrf(req,res,next));
router.get('/stats',wrap(async(req,res)=>{
 const [totals,registrations,top,recent]=await Promise.all([
  query('SELECT (SELECT count(*) FROM users)::int users,(SELECT count(*) FROM exercises)::int exercises,count(*)::int workouts,round(avg(duration_min)) average_duration FROM workouts'),
  query("SELECT d::date AS day,count(u.id)::int count FROM generate_series(CURRENT_DATE-29,CURRENT_DATE,'1 day') d LEFT JOIN users u ON u.created_at::date=d::date GROUP BY d ORDER BY d"),
  query('SELECT e.id,e.title,count(we.id)::int count FROM exercises e JOIN workout_exercises we ON we.exercise_id=e.id GROUP BY e.id ORDER BY count DESC LIMIT 5'),
  query('SELECT w.id,w.title,w.performed_at,u.username FROM workouts w JOIN users u ON u.id=w.user_id ORDER BY w.created_at DESC,w.id DESC LIMIT 8')
 ]);res.json({...totals.rows[0],registrations:registrations.rows,top:top.rows,recent:recent.rows});
}));
router.get('/exercises',wrap(async(req,res)=>res.json(await listExercises(req.query,true))));
router.get('/exercises/:id',wrap(async(req,res)=>{const row=(await query(`${exerciseSelect} FROM exercises e WHERE e.id=$1`,[req.params.id])).rows[0];if(!row) fail(404,'Не найдено');res.json(row);}));
router.post('/exercises',wrap(async(req,res)=>{validateExercise(req.body);res.status(201).json(await transaction(c=>writeExercise(c,req.body,req.user.id)));}));
router.put('/exercises/:id',wrap(async(req,res)=>{validateExercise(req.body);res.json(await transaction(c=>writeExercise(c,req.body,req.user.id,req.params.id)));}));
router.delete('/exercises/:id',wrap(async(req,res)=>{const result=await query('DELETE FROM exercises WHERE id=$1',[req.params.id]);if(!result.rowCount) fail(404,'Не найдено');res.json({ok:true});}));
for(const [name,table,relation,key] of [['muscles','muscle_groups','exercise_muscles','muscle_group_id'],['equipment','equipment','exercise_equipment','equipment_id']]) {
 router.get('/'+name,wrap(async(req,res)=>res.json((await query(`SELECT * FROM ${table} ORDER BY id`)).rows)));
 const write=wrap(async(req,res)=>{
  const b=req.body,e={};if(!text(b.name,2,60)) e.name='От 2 до 60 символов';if(!/^[a-z0-9-]{2,40}$/.test(b.slug||'')) e.slug='Латиница, цифры и дефисы (2–40)';validate(e);
  const row=req.params.id?(await query(`UPDATE ${table} SET name=$1,slug=$2 WHERE id=$3 RETURNING *`,[b.name.trim(),b.slug,req.params.id])).rows[0]:(await query(`INSERT INTO ${table}(name,slug) VALUES($1,$2) RETURNING *`,[b.name.trim(),b.slug])).rows[0];
  if(!row) fail(404,'Не найдено');res.status(req.params.id?200:201).json(row);
 });
 router.post('/'+name,write);router.put('/'+name+'/:id',write);
 router.delete('/'+name+'/:id',wrap(async(req,res)=>{
  await transaction(async c=>{const row=await c.query(`SELECT id FROM ${table} WHERE id=$1 FOR UPDATE`,[req.params.id]);if(!row.rowCount) fail(404,'Не найдено');const count=Number((await c.query(`SELECT count(*) FROM ${relation} WHERE ${key}=$1`,[req.params.id])).rows[0].count);if(count) fail(409,`Нельзя удалить: используется в ${count} упражнениях`);await c.query(`DELETE FROM ${table} WHERE id=$1`,[req.params.id]);});res.json({ok:true});
 }));
}
router.get('/users',wrap(async(req,res)=>{
 const page=integer(req.query.page,1,100000)?Number(req.query.page):1,limit=12;
 const params=['%'+String(req.query.q||'').slice(0,255)+'%',req.query.role||null];
 const where='WHERE (u.email ILIKE $1 OR u.username ILIKE $1) AND ($2::text IS NULL OR u.role=$2)';
 const total=Number((await query(`SELECT count(*) FROM users u ${where}`,params)).rows[0].count);
 const items=(await query(`SELECT u.id,u.username,u.email,u.role,u.created_at,(SELECT count(*)::int FROM workouts w WHERE w.user_id=u.id) workout_count FROM users u ${where} ORDER BY u.id LIMIT $3 OFFSET $4`,[...params,limit,(page-1)*limit])).rows;
 res.json({items,pagination:{page,pages:Math.ceil(total/limit),total,limit}});
}));
router.patch('/users/:id/role',wrap(async(req,res)=>{
 if(Number(req.params.id)===req.user.id) fail(409,'Нельзя изменить собственную роль');
 if(!['user','admin'].includes(req.body.role)) fail(422,'Неизвестная роль');
 const row=(await query('UPDATE users SET role=$1,updated_at=NOW() WHERE id=$2 RETURNING id,role',[req.body.role,req.params.id])).rows[0];if(!row) fail(404,'Пользователь не найден');res.json(row);
}));
router.delete('/users/:id',wrap(async(req,res)=>{
 if(Number(req.params.id)===req.user.id) fail(409,'Нельзя удалить себя');
 const result=await query('DELETE FROM users WHERE id=$1',[req.params.id]);if(!result.rowCount) fail(404,'Пользователь не найден');res.json({ok:true});
}));
router.get('/workouts',wrap(async(req,res)=>res.json((await query('SELECT w.*,u.username FROM workouts w JOIN users u ON u.id=w.user_id ORDER BY w.performed_at DESC LIMIT 50')).rows)));
export default router;
