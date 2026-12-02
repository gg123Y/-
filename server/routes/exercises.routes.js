import { Router } from 'express';
import { query } from '../db/pool.js';
import { wrap, fail } from '../utils/errors.js';
import { auth, optionalAuth } from '../middleware/auth.js';
import { getExercise,listExercises } from '../services/exercises.js';
const router=Router();
router.get('/',optionalAuth,wrap(async(req,res)=>res.json(await listExercises(req.query,false,req.user?.id))));
router.get('/:slug',optionalAuth,wrap(async(req,res)=>res.json(await getExercise(req.params.slug,req.user?.id))));
router.post('/:id/favorite',auth,wrap(async(req,res)=>{
  const e=await query('SELECT id FROM exercises WHERE id=$1 AND is_published',[req.params.id]);if(!e.rowCount) fail(404,'Упражнение не найдено');
  await query('INSERT INTO favorites(user_id,exercise_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[req.user.id,req.params.id]);res.json({ok:true});
}));
router.delete('/:id/favorite',auth,wrap(async(req,res)=>{await query('DELETE FROM favorites WHERE user_id=$1 AND exercise_id=$2',[req.user.id,req.params.id]);res.json({ok:true});}));
export default router;
