import { Router } from 'express';
import { auth } from '../middleware/auth.js';
import { query } from '../db/pool.js';
import { muscleMap } from '../services/muscle-map.js';
import { fail, wrap } from '../utils/errors.js';
const router=Router();router.use(auth);
router.get('/muscle-map', wrap(async (req, res) => {
  const { days = '30' } = req.query;
  if (!['7', '30', '90'].includes(days)) fail(422, 'Выберите период: 7, 30 или 90 дней');
  res.set('Cache-Control', 'no-store').json(await muscleMap(req.user.id, Number(days)));
}));
router.get('/summary',wrap(async(req,res)=>{
  const id=req.user.id;
  const [weekly,totals,dates,favorite]=await Promise.all([
    query(`WITH weeks AS (SELECT generate_series(date_trunc('week',CURRENT_DATE)-INTERVAL '11 weeks',date_trunc('week',CURRENT_DATE),'1 week') week), volumes AS (
      SELECT date_trunc('week',w.performed_at) week,SUM(s.weight_kg*s.reps) volume FROM workouts w JOIN workout_exercises we ON we.workout_id=w.id JOIN sets s ON s.workout_exercise_id=we.id WHERE w.user_id=$1 AND NOT s.is_warmup GROUP BY 1)
      SELECT weeks.week::date,COALESCE(volumes.volume,0) volume FROM weeks LEFT JOIN volumes USING(week) ORDER BY week`,[id]),
    query(`SELECT (SELECT count(*)::int FROM workouts WHERE user_id=$1) total_workouts,(SELECT count(*)::int FROM personal_records WHERE user_id=$1) records,
      COALESCE((SELECT sum(s.weight_kg*s.reps) FROM workouts w JOIN workout_exercises we ON we.workout_id=w.id JOIN sets s ON s.workout_exercise_id=we.id WHERE w.user_id=$1 AND NOT s.is_warmup AND w.performed_at>=date_trunc('month',CURRENT_DATE)),0) month_volume`,[id]),
    query('SELECT DISTINCT performed_at::text FROM workouts WHERE user_id=$1 ORDER BY performed_at DESC',[id]),
    query(`SELECT m.name,count(*) count FROM workouts w JOIN workout_exercises we ON we.workout_id=w.id JOIN exercise_muscles em ON em.exercise_id=we.exercise_id AND em.is_primary JOIN muscle_groups m ON m.id=em.muscle_group_id WHERE w.user_id=$1 GROUP BY m.id ORDER BY count DESC LIMIT 1`,[id])
  ]);
  const days=dates.rows.map(x=>x.performed_at);const today=new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Yekaterinburg'});
  let cursor=new Date(today+'T12:00:00Z');let streak=0;
  if(!days.includes(today)) cursor.setUTCDate(cursor.getUTCDate()-1);
  while(days.includes(cursor.toISOString().slice(0,10))) {streak++;cursor.setUTCDate(cursor.getUTCDate()-1);}
  res.json({...totals.rows[0],streak,weekly:weekly.rows,dates:days,favorite_muscle:favorite.rows[0]?.name || null});
}));
router.get('/records',wrap(async(req,res)=>res.json((await query('SELECT pr.*,e.title,e.slug FROM personal_records pr JOIN exercises e ON e.id=pr.exercise_id WHERE pr.user_id=$1 ORDER BY pr.best_1rm DESC',[req.user.id])).rows)));
router.get('/exercise/:id',wrap(async(req,res)=>res.json((await query(`SELECT w.performed_at::text,max(s.weight_kg) weight,max(s.weight_kg*(1+s.reps/30.0)) one_rm,sum(s.weight_kg*s.reps) volume FROM workouts w JOIN workout_exercises we ON we.workout_id=w.id JOIN sets s ON s.workout_exercise_id=we.id WHERE w.user_id=$1 AND we.exercise_id=$2 AND NOT s.is_warmup GROUP BY w.performed_at ORDER BY w.performed_at`,[req.user.id,req.params.id])).rows)));
export default router;
