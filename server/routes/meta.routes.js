import { Router } from 'express';
import { query } from '../db/pool.js';
import { wrap } from '../utils/errors.js';
const router=Router();
router.get('/muscles',wrap(async(req,res)=>res.json((await query('SELECT * FROM muscle_groups ORDER BY id')).rows)));
router.get('/equipment',wrap(async(req,res)=>res.json((await query('SELECT * FROM equipment ORDER BY id')).rows)));
export default router;
