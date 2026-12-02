CREATE TABLE IF NOT EXISTS users (
 id SERIAL PRIMARY KEY, email VARCHAR(255) UNIQUE NOT NULL, username VARCHAR(60) NOT NULL,
 password_hash VARCHAR(255) NOT NULL, role VARCHAR(20) NOT NULL DEFAULT 'user' CHECK(role IN ('user','admin')),
 avatar_url TEXT, goal VARCHAR(40) CHECK(goal IN ('muscle','fatloss','endurance','strength')),
 body_weight NUMERIC(5,2) CHECK(body_weight BETWEEN 20 AND 500), height_cm NUMERIC(5,2) CHECK(height_cm BETWEEN 80 AND 250),
 birth_year SMALLINT CHECK(birth_year BETWEEN 1900 AND 2100), created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS sessions (
 id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
 token_hash VARCHAR(64) UNIQUE NOT NULL, user_agent TEXT, ip VARCHAR(45), expires_at TIMESTAMPTZ NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS muscle_groups (id SERIAL PRIMARY KEY, slug VARCHAR(40) UNIQUE NOT NULL, name VARCHAR(60) NOT NULL);
CREATE TABLE IF NOT EXISTS equipment (id SERIAL PRIMARY KEY, slug VARCHAR(40) UNIQUE NOT NULL, name VARCHAR(60) NOT NULL);
CREATE TABLE IF NOT EXISTS exercises (
 id SERIAL PRIMARY KEY, slug VARCHAR(120) UNIQUE NOT NULL, title VARCHAR(150) NOT NULL, description TEXT NOT NULL, technique TEXT,
 vk_video_url TEXT NOT NULL, thumbnail_url TEXT, difficulty VARCHAR(20) NOT NULL CHECK(difficulty IN ('beginner','intermediate','advanced')),
 duration_sec INTEGER CHECK(duration_sec BETWEEN 1 AND 3600), is_published BOOLEAN NOT NULL DEFAULT TRUE,
 created_by INTEGER REFERENCES users(id) ON DELETE SET NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_exercises_difficulty ON exercises(difficulty);
CREATE INDEX IF NOT EXISTS idx_exercises_created_by ON exercises(created_by);
CREATE TABLE IF NOT EXISTS exercise_muscles (
 exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE, muscle_group_id INTEGER NOT NULL REFERENCES muscle_groups(id) ON DELETE RESTRICT,
 is_primary BOOLEAN NOT NULL DEFAULT FALSE, PRIMARY KEY(exercise_id,muscle_group_id)
);
CREATE INDEX IF NOT EXISTS idx_em_muscle ON exercise_muscles(muscle_group_id);
CREATE TABLE IF NOT EXISTS exercise_equipment (
 exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE, equipment_id INTEGER NOT NULL REFERENCES equipment(id) ON DELETE RESTRICT,
 PRIMARY KEY(exercise_id,equipment_id)
);
CREATE INDEX IF NOT EXISTS idx_ee_equipment ON exercise_equipment(equipment_id);
CREATE TABLE IF NOT EXISTS workouts (
 id SERIAL PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, title VARCHAR(120) NOT NULL,
 performed_at DATE NOT NULL DEFAULT CURRENT_DATE, duration_min INTEGER CHECK(duration_min BETWEEN 0 AND 1440), notes TEXT, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_workouts_user_date ON workouts(user_id,performed_at DESC);
CREATE TABLE IF NOT EXISTS workout_exercises (
 id SERIAL PRIMARY KEY, workout_id INTEGER NOT NULL REFERENCES workouts(id) ON DELETE CASCADE,
 exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE RESTRICT, position SMALLINT NOT NULL, notes TEXT, UNIQUE(workout_id,position)
);
CREATE INDEX IF NOT EXISTS idx_we_exercise ON workout_exercises(exercise_id);
CREATE TABLE IF NOT EXISTS sets (
 id SERIAL PRIMARY KEY, workout_exercise_id INTEGER NOT NULL REFERENCES workout_exercises(id) ON DELETE CASCADE,
 set_number SMALLINT NOT NULL, weight_kg NUMERIC(6,2) CHECK(weight_kg BETWEEN 0 AND 9999), reps SMALLINT CHECK(reps BETWEEN 1 AND 1000),
 rpe SMALLINT CHECK(rpe BETWEEN 1 AND 10), is_warmup BOOLEAN NOT NULL DEFAULT FALSE, UNIQUE(workout_exercise_id,set_number)
);
CREATE TABLE IF NOT EXISTS favorites (
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY(user_id,exercise_id)
);
CREATE INDEX IF NOT EXISTS idx_fav_exercise ON favorites(exercise_id);
CREATE TABLE IF NOT EXISTS personal_records (
 user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, exercise_id INTEGER NOT NULL REFERENCES exercises(id) ON DELETE CASCADE,
 best_weight NUMERIC(6,2), best_1rm NUMERIC(7,2), achieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), PRIMARY KEY(user_id,exercise_id)
);
CREATE INDEX IF NOT EXISTS idx_pr_exercise ON personal_records(exercise_id);
