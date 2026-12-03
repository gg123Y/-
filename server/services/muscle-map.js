import { query } from '../db/pool.js';

export async function muscleMap(userId, days) {
  const { rows: [result] } = await query(`
    WITH bounds AS (
      SELECT (CURRENT_TIMESTAMP AT TIME ZONE 'Asia/Yekaterinburg')::date AS today
    ), diary AS (
      SELECT * FROM workouts WHERE user_id = $1
    ), working AS (
      SELECT w.id AS workout_id, w.performed_at, w.created_at, we.exercise_id,
             count(*)::int AS sets, max(s.weight_kg) AS weight
      FROM diary w
      JOIN workout_exercises we ON we.workout_id = w.id
      JOIN sets s ON s.workout_exercise_id = we.id AND NOT s.is_warmup
      GROUP BY w.id, w.performed_at, w.created_at, we.exercise_id
    ), mapped AS (
      SELECT working.*, em.muscle_group_id, em.is_primary
      FROM working JOIN exercise_muscles em USING (exercise_id)
    ), latest AS (
      SELECT muscle_group_id, max(performed_at)::text AS last_date
      FROM mapped GROUP BY muscle_group_id
    ), period AS (
      SELECT mapped.* FROM mapped CROSS JOIN bounds
      WHERE performed_at BETWEEN today - ($2::int - 1) AND today
    ), totals AS (
      SELECT muscle_group_id, sum(sets)::int AS sets, count(DISTINCT workout_id)::int AS workouts
      FROM period WHERE is_primary GROUP BY muscle_group_id
    ), exercise_stats AS (
      SELECT muscle_group_id, e.slug, e.title, is_primary, sum(sets)::int AS sets,
             max(performed_at)::text AS last_date,
             json_agg(json_build_object('performed_at', performed_at::text, 'weight', weight)
                      ORDER BY period.performed_at, period.created_at, period.workout_id) AS history
      FROM period JOIN exercises e ON e.id = exercise_id
      GROUP BY muscle_group_id, e.id, is_primary
    ), exercise_lists AS (
      SELECT muscle_group_id,
             json_agg(exercise_stats ORDER BY is_primary DESC, last_date DESC, title, slug) AS exercises
      FROM exercise_stats GROUP BY muscle_group_id
    )
    SELECT today::text AS today, (today - ($2::int - 1))::text AS start_date,
           EXISTS (SELECT 1 FROM diary) AS has_workouts,
           COALESCE((
             SELECT json_agg(json_build_object(
               'slug', m.slug, 'name', m.name, 'last_date', latest.last_date,
               'sets', COALESCE(totals.sets, 0), 'workouts', COALESCE(totals.workouts, 0),
               'exercises', COALESCE(exercise_lists.exercises, '[]'::json)
             ) ORDER BY m.name, m.slug)
             FROM muscle_groups m
             LEFT JOIN latest ON latest.muscle_group_id = m.id
             LEFT JOIN totals ON totals.muscle_group_id = m.id
             LEFT JOIN exercise_lists ON exercise_lists.muscle_group_id = m.id
           ), '[]'::json) AS groups
    FROM bounds`, [userId, days]);
  return result;
}
