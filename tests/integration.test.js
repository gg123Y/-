import 'dotenv/config';
import { test,after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import fs from 'node:fs/promises';
import path from 'node:path';
import { app } from '../server/app.js';
import { pool } from '../server/db/pool.js';
const suffix=Date.now(),email=`test-${suffix}@happyfit.local`,email2=`test-other-${suffix}@happyfit.local`;
const agent=request.agent(app),other=request.agent(app),admin=request.agent(app);
let userId,otherId,csrf,adminCsrf,exercise,workoutId,adminExerciseId;
const tokenFrom=res=>res.headers['set-cookie']?.find(x=>x.startsWith('csrf_token='))?.split(';')[0].slice(11);
after(async()=>{
 const avatars=await pool.query('SELECT avatar_url FROM users WHERE email=ANY($1::text[])',[[email,email2]]);
 for(const row of avatars.rows)if(row.avatar_url && /^\/uploads\/[a-f0-9-]+\.(png|jpg|webp)$/.test(row.avatar_url))await fs.unlink(path.resolve('public'+row.avatar_url)).catch(()=>{});
 await pool.query('DELETE FROM users WHERE email=ANY($1::text[])',[[email,email2]]);
 if(adminExerciseId)await pool.query('DELETE FROM exercises WHERE id=$1',[adminExerciseId]);
 await pool.end();
});
test('Реальные API-сценарии PostgreSQL',async t=>{
 await t.test('HTTP, CSP и 404: корректные типы и статусы',async()=>{
  const res=await agent.get('/api/health').expect(200);csrf=tokenFrom(res);assert.ok(csrf);assert.ok(res.headers['content-security-policy'].includes('frame-src https://vk.com'));assert.ok(!res.headers['content-security-policy'].includes('unsafe-inline'));
  await agent.get('/unknown-page').expect(404).expect('Content-Type',/html/);await agent.get('/api/unknown').expect(404).expect('Content-Type',/json/);
 });
 await t.test('Регистрация и пароли: bcrypt, только хеш refresh в БД',async()=>{
  const res=await agent.post('/api/auth/register').send({email,username:'Тестовый атлет',password:'Testpass123'}).expect(201);userId=res.body.id;assert.equal(res.body.password_hash,undefined);
  const db=(await pool.query('SELECT password_hash FROM users WHERE id=$1',[userId])).rows[0];assert.ok(db.password_hash.startsWith('$2b$12$'));
  const session=(await pool.query('SELECT token_hash FROM sessions WHERE user_id=$1',[userId])).rows[0];assert.equal(session.token_hash.length,64);assert.ok(res.headers['set-cookie'].every(c=>c.includes('HttpOnly')&&c.includes('SameSite=Strict')));
  await other.get('/api/health');const second=await other.post('/api/auth/register').send({email:email2,username:'Другой атлет',password:'Testpass123'}).expect(201);otherId=second.body.id;
 });
 await t.test('Каталог: фильтры M2M, поиск, страницы и защита SQL',async()=>{
  const all=await agent.get('/api/exercises?limit=500').expect(200);assert.equal(all.body.pagination.limit,12);assert.ok(all.body.pagination.total>=28);exercise=all.body.items[0];
  const f=await agent.get('/api/exercises?muscles=chest&equipment=barbell&difficulty=intermediate').expect(200);assert.ok(f.body.items.length);assert.ok(f.body.items.every(x=>x.muscles.some(m=>m.slug==='chest')&&x.equipment.some(e=>e.slug==='barbell')));
  const injection=await agent.get('/api/exercises').query({q:"' OR 1=1; DROP TABLE users;--"}).expect(200);assert.equal(injection.body.pagination.total,0);
  const detail=await agent.get('/api/exercises/'+exercise.slug).expect(200);assert.equal(detail.body.id,exercise.id);
 });
 await t.test('Избранное: идемпотентность и изоляция пользователей',async()=>{
  await agent.post('/api/exercises/'+exercise.id+'/favorite').expect(200);await agent.post('/api/exercises/'+exercise.id+'/favorite').expect(200);
  const fav=await agent.get('/api/exercises?favorites=true').expect(200);assert.ok(fav.body.items.some(x=>x.id===exercise.id));
  const others=await other.get('/api/exercises?favorites=true').expect(200);assert.equal(others.body.items.length,0);
  await agent.delete('/api/exercises/'+exercise.id+'/favorite').expect(200);
 });
 const payload=()=>({title:'Проверка силы',performed_at:new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Yekaterinburg'}),duration_min:45,exercises:[{exercise_id:exercise.id,sets:[{weight_kg:50,reps:10,rpe:8,is_warmup:false},{weight_kg:90,reps:10,rpe:5,is_warmup:true}]}]});
 await t.test('Тренировки: создание, владение и расчёт Эпли без разминки',async()=>{
  const res=await agent.post('/api/workouts').send(payload()).expect(201);workoutId=res.body.id;assert.equal(res.body.exercises[0].sets.length,2);
  await other.get('/api/workouts/'+workoutId).expect(404);await other.put('/api/workouts/'+workoutId).send(payload()).expect(404);await other.delete('/api/workouts/'+workoutId).expect(404);
  const records=await agent.get('/api/progress/records').expect(200);assert.equal(Number(records.body[0].best_weight),50);assert.equal(Number(records.body[0].best_1rm),66.67);
  const summary=await agent.get('/api/progress/summary').expect(200);assert.equal(Number(summary.body.month_volume),500);assert.equal(summary.body.total_workouts,1);assert.equal(summary.body.streak,1);
 });
 await t.test('Редактирование и удаление пересчитывают рекорды, копия независима',async()=>{
  const b=payload();b.exercises[0].sets[0].weight_kg=30;await agent.put('/api/workouts/'+workoutId).send(b).expect(200);
  const r=await agent.get('/api/progress/records').expect(200);assert.equal(Number(r.body[0].best_weight),30);
  const copy=await agent.post('/api/workouts/'+workoutId+'/duplicate').expect(201);assert.notEqual(copy.body.id,workoutId);
  await agent.delete('/api/workouts/'+workoutId).expect(200);await agent.delete('/api/workouts/'+copy.body.id).expect(200);
  const noRecords=await agent.get('/api/progress/records').expect(200);assert.equal(noRecords.body.length,0);
 });
 await t.test('Карта прокачки: периоды, роли, история весов и изоляция дневника',async()=>{
  const endpoint='/api/progress/muscle-map';
  const shoulders=result=>result.body.groups.find(group=>group.slug==='shoulders');
  await request(app).get(endpoint).expect(401);
  await agent.get(endpoint+'?days=14').expect(422);
  const empty=await agent.get(endpoint).expect(200);
  assert.equal(empty.body.has_workouts,false);
  assert.equal(shoulders(empty).sets,0);

  const lookup=async slug=>(await agent.get('/api/exercises/'+slug).expect(200)).body.id;
  const [press,bench,pushups]=await Promise.all(['dumbbell-press','bench-press','push-ups'].map(lookup));
  const links=await pool.query(`SELECT em.is_primary FROM exercise_muscles em
    JOIN muscle_groups m ON m.id=em.muscle_group_id WHERE em.exercise_id=$1 AND m.slug='shoulders'`,[bench]);
  assert.equal(links.rowCount,0);
  await pool.query(`INSERT INTO exercise_muscles(exercise_id,muscle_group_id,is_primary)
    SELECT $1,id,false FROM muscle_groups WHERE slug='shoulders'`,[bench]);
  const day=offset=>{
   const value=new Date(empty.body.today+'T12:00:00Z');
   value.setUTCDate(value.getUTCDate()-offset);
   return value.toISOString().slice(0,10);
  };
  const entry=(id,...sets)=>({exercise_id:id,sets:sets.map(([weight_kg,is_warmup=false])=>({weight_kg,is_warmup,reps:8}))});
  const first={...payload(),performed_at:day(10),exercises:[entry(press,[40],[45]),entry(press,[41]),entry(bench,[25]),entry(pushups,[0])]};
  const last={...payload(),performed_at:day(8),exercises:[entry(press,[50],[80,true]),entry(pushups,[0])]};
  let firstId,lastId;
  try {
   firstId=(await agent.post('/api/workouts').send(first).expect(201)).body.id;
   lastId=(await agent.post('/api/workouts').send(last).expect(201)).body.id;
   const result=await agent.get(endpoint).expect(200);
   const group=shoulders(result);
   assert.equal(group.sets,4);
   assert.equal(group.workouts,2);
   assert.equal(group.last_date,day(8));
   assert.deepEqual(group.exercises.map(ex=>[ex.slug,ex.is_primary,ex.sets]),[
    ['dumbbell-press',true,4],['bench-press',false,1]
   ]);
   assert.deepEqual(group.exercises[0].history,[{performed_at:day(10),weight:45},{performed_at:day(8),weight:50}]);
   assert.deepEqual(result.body.groups.find(g=>g.slug==='chest').exercises.find(ex=>ex.slug==='push-ups').history.map(point=>point.weight),[0,0]);

   const week=await agent.get(endpoint+'?days=7').expect(200);
   assert.equal(shoulders(week).sets,0);
   assert.equal(shoulders(week).last_date,day(8));
   assert.deepEqual(shoulders(week).exercises,[]);
   assert.equal(shoulders(await agent.get(endpoint+'?days=90').expect(200)).sets,4);
   const isolated=await other.get(endpoint+'?user_id='+userId).expect(200);
   assert.equal(isolated.body.has_workouts,false);
   assert.equal(shoulders(isolated).last_date,null);

   last.exercises[0]=entry(press,[80,true]);
   await agent.put('/api/workouts/'+lastId).send(last).expect(200);
   const edited=shoulders(await agent.get(endpoint).expect(200));
   assert.equal(edited.sets,3);
   assert.equal(edited.workouts,1);
   assert.equal(edited.last_date,day(10));

   first.exercises=first.exercises.filter(ex=>ex.exercise_id!==press);
   await agent.put('/api/workouts/'+firstId).send(first).expect(200);
   const secondaryOnly=shoulders(await agent.get(endpoint).expect(200));
   assert.equal(secondaryOnly.sets,0);
   assert.equal(secondaryOnly.last_date,day(10));
   assert.deepEqual(secondaryOnly.exercises.map(ex=>ex.is_primary),[false]);
   await agent.delete('/api/workouts/'+firstId).expect(200);
   firstId=null;
   assert.equal(shoulders(await agent.get(endpoint).expect(200)).last_date,null);
  } finally {
   for(const id of [firstId,lastId].filter(Boolean)) await agent.delete('/api/workouts/'+id).expect(200);
   await pool.query(`DELETE FROM exercise_muscles em USING muscle_groups m
     WHERE em.exercise_id=$1 AND m.id=em.muscle_group_id AND m.slug='shoulders'`,[bench]);
  }
 });
 await t.test('Refresh вращается, старый refresh отклоняется',async()=>{
  const login=await agent.post('/api/auth/login').send({email,password:'Testpass123'}).expect(200);const old=login.headers['set-cookie'].find(x=>x.startsWith('refresh_token=')).split(';')[0];
  await agent.post('/api/auth/refresh').expect(200);await request(app).post('/api/auth/refresh').set('Cookie',old).expect(401);await agent.get('/api/auth/me').expect(200);
 });
 await t.test('Профиль: валидация, загрузка и пароль требуют CSRF',async()=>{
  await agent.put('/api/profile').send({username:'Обновлённое имя',body_weight:75,goal:'strength'}).expect(200);
  await agent.put('/api/profile').send({username:'X',body_weight:-5}).expect(422);
  await agent.post('/api/profile/avatar').attach('avatar',Buffer.from('<script>evil</script>'),{filename:'evil.png',contentType:'image/png'}).expect(422);
  const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII=','base64');
  const avatar=await agent.post('/api/profile/avatar').attach('avatar',png,{filename:'test.png',contentType:'image/png'}).expect(200);assert.match(avatar.body.avatar_url,/^\/uploads\/[a-f0-9-]+\.png$/);
  await agent.put('/api/profile/password').send({current_password:'Testpass123',new_password:'Newpass123'}).expect(403);
 });
 await t.test('Админ: серверная защита, CRUD, справочники и роли',async()=>{
  await agent.get('/api/admin/stats').expect(403);await request(app).get('/api/admin/stats').expect(401);await request(app).get('/admin/').expect(302);
  adminCsrf=tokenFrom(await admin.get('/api/health'));
  const a=await admin.post('/api/auth/login').send({email:'admin@happyfit.local',password:'admin12345'}).expect(200);
  const stats=await admin.get('/api/admin/stats').expect(200);assert.ok(stats.body.exercises>=28);
  const eq=(await admin.get('/api/meta/equipment')).body[0],m=(await admin.get('/api/meta/muscles')).body[0];
  const b={title:'Тестовое упражнение',slug:'test-'+suffix,description:'Описание тестового упражнения',technique:'Первый шаг.\nВторой шаг.',vk_video_url:'https://vk.com/video_ext.php?oid=-1&id=0000',difficulty:'beginner',duration_sec:60,is_published:false,muscles:[{id:m.id,is_primary:true}],equipment:[eq.id]};
  await admin.post('/api/admin/exercises').send(b).expect(403);
  const created=await admin.post('/api/admin/exercises').set('X-CSRF-Token',adminCsrf).send(b).expect(201);adminExerciseId=created.body.id;
  await agent.get('/api/exercises/'+b.slug).expect(404);b.is_published=true;
  await admin.put('/api/admin/exercises/'+adminExerciseId).set('X-CSRF-Token',adminCsrf).send(b).expect(200);await agent.get('/api/exercises/'+b.slug).expect(200);
  await admin.delete('/api/admin/muscles/'+m.id).set('X-CSRF-Token',adminCsrf).expect(409);
  const dictionary=await admin.post('/api/admin/equipment').set('X-CSRF-Token',adminCsrf).send({name:'Тестовый снаряд',slug:'test-'+suffix}).expect(201);
  await admin.put('/api/admin/equipment/'+dictionary.body.id).set('X-CSRF-Token',adminCsrf).send({name:'Новый снаряд',slug:'test-'+suffix}).expect(200);
  await admin.delete('/api/admin/equipment/'+dictionary.body.id).set('X-CSRF-Token',adminCsrf).expect(200);
  await admin.patch('/api/admin/users/'+a.body.id+'/role').set('X-CSRF-Token',adminCsrf).send({role:'user'}).expect(409);
  await admin.patch('/api/admin/users/'+otherId+'/role').set('X-CSRF-Token',adminCsrf).send({role:'admin'}).expect(200);await other.get('/api/admin/stats').expect(200);
  await admin.patch('/api/admin/users/'+otherId+'/role').set('X-CSRF-Token',adminCsrf).send({role:'user'}).expect(200);await other.get('/api/admin/stats').expect(403);
  await admin.delete('/api/admin/exercises/'+adminExerciseId).set('X-CSRF-Token',adminCsrf).expect(200);adminExerciseId=null;
 });
 await t.test('Смена пароля и logout отзывают access и refresh',async()=>{
  await agent.put('/api/profile/password').set('X-CSRF-Token',csrf).send({current_password:'Testpass123',new_password:'Newpass123'}).expect(200);await agent.get('/api/auth/me').expect(401);await agent.post('/api/auth/refresh').expect(401);
  await agent.post('/api/auth/login').send({email,password:'Newpass123'}).expect(200);const before=await agent.get('/api/auth/me').expect(200);assert.equal(before.body.id,userId);
  await agent.post('/api/auth/logout').expect(200);await agent.get('/api/auth/me').expect(401);
 });
 await t.test('Rate limiting и отклонение cross-origin запросов',async()=>{
  await request(app).post('/api/auth/logout').set('Origin','https://untrusted.example').expect(403);
  for(let i=0;i<5;i++)await request(app).post('/api/auth/login').send({email:`missing-${suffix}@happyfit.local`,password:'Invalid123'}).expect(401);
  const limited=await request(app).post('/api/auth/login').send({email:`missing-${suffix}@happyfit.local`,password:'Invalid123'}).expect(429);assert.ok(limited.headers['retry-after']);
 });
});
