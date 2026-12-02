import { query, transaction } from '../db/pool.js';
import { fail } from '../utils/errors.js';
export async function records(client,userId) {
  await client.query('DELETE FROM personal_records WHERE user_id=$1',[userId]);
  await client.query(`INSERT INTO personal_records(user_id,exercise_id,best_weight,best_1rm,achieved_at)
    SELECT $1,exercise_id,max(weight_kg),max(one_rm),(array_agg(performed_at ORDER BY one_rm DESC,performed_at DESC))[1]::timestamptz
    FROM (SELECT we.exercise_id,s.weight_kg,s.weight_kg*(1+s.reps/30.0) one_rm,w.performed_at
    FROM workouts w JOIN workout_exercises we ON we.workout_id=w.id JOIN sets s ON s.workout_exercise_id=we.id
    WHERE w.user_id=$1 AND NOT s.is_warmup) t GROUP BY exercise_id`,[userId]);
}
export async function getWorkout(id,userId,client={query}) {
  const row=(await client.query('SELECT * FROM workouts WHERE id=$1 AND user_id=$2',[id,userId])).rows[0];
  if(!row) fail(404,'Тренировка не найдена');
  row.performed_at=typeof row.performed_at === 'string' ? row.performed_at : new Date(row.performed_at).toLocaleDateString('en-CA');
  row.exercises=(await client.query(`SELECT we.*,e.title,e.slug,COALESCE((SELECT json_agg(s ORDER BY s.set_number) FROM sets s WHERE s.workout_exercise_id=we.id),'[]') sets FROM workout_exercises we JOIN exercises e ON e.id=we.exercise_id WHERE we.workout_id=$1 ORDER BY we.position`,[id])).rows;
  return row;
}
export async function listWorkouts(userId,from,to) {
  return (await query(`SELECT w.*,count(DISTINCT we.id)::int exercise_count,COALESCE(sum(s.weight_kg*s.reps) FILTER(WHERE NOT s.is_warmup),0) volume,
   COALESCE((SELECT json_agg(e.title ORDER BY x.position) FROM workout_exercises x JOIN exercises e ON e.id=x.exercise_id WHERE x.workout_id=w.id),'[]') exercise_titles
   FROM workouts w LEFT JOIN workout_exercises we ON we.workout_id=w.id LEFT JOIN sets s ON s.workout_exercise_id=we.id
   WHERE w.user_id=$1 AND ($2::date IS NULL OR w.performed_at >= $2) AND ($3::date IS NULL OR w.performed_at <= $3)
   GROUP BY w.id ORDER BY w.performed_at DESC,w.id DESC`,[userId,from||null,to||null])).rows;
}
export async function writeWorkout(userId,b,id) {
  return transaction(async client=>{
    await client.query('SELECT id FROM users WHERE id=$1 FOR UPDATE',[userId]);
    let row;
    if(id) row=(await client.query('UPDATE workouts SET title=$1,performed_at=$2,duration_min=$3,notes=$4 WHERE id=$5 AND user_id=$6 RETURNING *',[b.title.trim(),b.performed_at,b.duration_min || null,b.notes||null,id,userId])).rows[0];
    else row=(await client.query('INSERT INTO workouts(user_id,title,performed_at,duration_min,notes) VALUES($1,$2,$3,$4,$5) RETURNING *',[userId,b.title.trim(),b.performed_at,b.duration_min||null,b.notes||null])).rows[0];
    if(!row) fail(404,'Тренировка не найдена');
    await client.query('DELETE FROM workout_exercises WHERE workout_id=$1',[row.id]);
    for (const [i,ex] of b.exercises.entries()) {
      const allowed=await client.query('SELECT id FROM exercises WHERE id=$1 AND (is_published OR EXISTS(SELECT 1 FROM users WHERE id=$2 AND role=$3))',[ex.exercise_id,userId,'admin']);
      if(!allowed.rowCount) fail(422,'Упражнение недоступно',{exercises:'Обновите список упражнений'});
      const we=(await client.query('INSERT INTO workout_exercises(workout_id,exercise_id,position,notes) VALUES($1,$2,$3,$4) RETURNING id',[row.id,ex.exercise_id,i,ex.notes||null])).rows[0];
      for(const [j,s] of ex.sets.entries()) await client.query('INSERT INTO sets(workout_exercise_id,set_number,weight_kg,reps,rpe,is_warmup) VALUES($1,$2,$3,$4,$5,$6)',[we.id,j+1,s.weight_kg,s.reps,s.rpe||null,!!s.is_warmup]);
    }
    await records(client,userId); return getWorkout(row.id,userId,client);
  });
}
export async function deleteWorkout(id,userId) {
  return transaction(async client=>{
    await client.query('SELECT id FROM users WHERE id=$1 FOR UPDATE',[userId]);
    const result=await client.query('DELETE FROM workouts WHERE id=$1 AND user_id=$2',[id,userId]);
    if(!result.rowCount) fail(404,'Тренировка не найдена');
    await records(client,userId);
  });
}
