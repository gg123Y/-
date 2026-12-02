import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { pool,transaction } from './pool.js';
import { records } from '../services/workouts.js';
import { exerciseThumbnails } from './thumbnails.js';
export const seedExercises = [
 ['barbell-squat','Приседания со штангой','legs','barbell','intermediate','Базовое движение для силы ног и ягодиц. Развивает устойчивость корпуса и контроль движения.','Установите гриф на верх трапеций, стопы на ширине плеч.\nНа вдохе отведите таз назад и опуститесь до комфортной глубины.\nСохраняя спину нейтральной, поднимитесь с выдохом.','glutes'],
 ['bench-press','Жим штанги лёжа','chest','barbell','intermediate','Базовый жим для грудных мышц с участием трицепса. Используйте страховку или ограничители.','Лягте на скамью, сведите лопатки и поставьте стопы на пол.\nСнимите гриф и опустите к нижней части груди без отбива.\nВыжмите вверх, удерживая запястья над локтями.','triceps'],
 ['deadlift','Становая тяга','back','barbell','advanced','Силовое упражнение для задней цепи. Работайте с весом, позволяющим сохранять нейтральную спину.','Встаньте серединой стопы под гриф, возьмитесь за него снаружи ног.\nНапрягите корпус, оттолкнитесь ногами и поднимите штангу близко к телу.\nРазогните таз без отклонения назад и плавно верните гриф.','glutes'],
 ['pull-ups','Подтягивания','back','pullup','intermediate','Вертикальная тяга с собственным весом для широчайших мышц и бицепса.','Возьмитесь за перекладину чуть шире плеч.\nОпустите плечи и подтяните грудь к перекладине без раскачки.\nМедленно опуститесь до контролируемого виса.','biceps'],
 ['push-ups','Отжимания от пола','chest','bodyweight','beginner','Доступное упражнение на грудь, трицепс и стабильность корпуса. При необходимости начните с высокой опоры.','Поставьте ладони немного шире плеч, вытяните тело в линию.\nСогните локти под углом около 45 градусов и приблизьте грудь к полу.\nОттолкнитесь, не прогибая поясницу.','triceps'],
 ['plank','Планка','abs','bodyweight','beginner','Статическое упражнение для устойчивости корпуса. В дневнике отмечайте секунды в поле повторов.','Поставьте локти под плечами, вытяните ноги.\nНапрягите пресс и ягодицы, не допускайте прогиба.\nДышите ровно и завершите подход до потери положения.','glutes'],
 ['dumbbell-press','Жим гантелей сидя','shoulders','dumbbell','intermediate','Вертикальный жим для дельтовидных мышц с независимым движением рук.','Сядьте с опорой спины, удерживайте гантели у плеч.\nВыжмите гантели вверх без чрезмерного прогиба.\nМедленно опустите локти до комфортного уровня.','triceps'],
 ['lunges','Выпады с гантелями','legs','dumbbell','beginner','Одностороннее движение для ног и ягодиц, развивающее баланс.','Встаньте прямо, гантели держите по бокам.\nСделайте шаг назад и согните обе ноги, удерживая переднюю стопу на полу.\nОттолкнитесь передней ногой и вернитесь в стойку.','glutes'],
 ['biceps-curl','Сгибания на бицепс','biceps','dumbbell','beginner','Изолированная работа на бицепс без раскачивания корпуса.','Встаньте прямо, ладони направьте вперёд.\nСогните руки, сохраняя локти рядом с корпусом.\nОпустите гантели медленнее, чем поднимали.'],
 ['triceps-extension','Разгибания рук на блоке','triceps','machine','beginner','Изолированное разгибание локтя для трицепса на верхнем блоке.','Возьмите рукоять и прижмите локти к бокам.\nРазогните руки, не наклоняя корпус вслед за рукоятью.\nКонтролируемо вернитесь в исходное положение.'],
 ['leg-press','Жим ногами','legs','machine','beginner','Тренажёрное движение для мышц бёдер с фиксированной траекторией.','Поставьте стопы в середину платформы на ширине плеч.\nОпустите платформу до глубины, при которой таз не отрывается.\nВыжмите без резкого замыкания коленей.','glutes'],
 ['romanian-deadlift','Румынская тяга','glutes','barbell','intermediate','Движение с акцентом на ягодицы и заднюю поверхность бедра.','Держите гриф у бёдер, слегка согните колени.\nОтведите таз назад и скользите грифом вдоль ног.\nПри ощущении натяжения бедра верните таз вперёд.','legs'],
 ['lateral-raise','Махи гантелями в стороны','shoulders','dumbbell','beginner','Изолированное упражнение для средней части дельтовидных мышц.','Держите лёгкие гантели по бокам, слегка согнув локти.\nРазведите руки до уровня плеч без рывка.\nМедленно опустите, сохраняя плечи расслабленными.'],
 ['bent-over-row','Тяга штанги в наклоне','back','barbell','intermediate','Горизонтальная тяга для мышц спины и контроля лопаток.','Наклонитесь с прямой спиной, слегка согнув колени.\nПотяните гриф к поясу, ведя локти назад.\nОпустите руки без округления поясницы.','biceps'],
 ['dips','Отжимания на брусьях','triceps','bars','advanced','Жим с собственным весом для трицепса и грудных мышц. Избегайте болезненной глубины.','Займите упор на брусьях и опустите плечи.\nСогните локти, слегка наклонив корпус.\nВыжмите себя вверх без раскачивания.','chest'],
 ['crunch','Скручивания','abs','bodyweight','beginner','Небольшое сгибание корпуса для прямой мышцы живота.','Лягте на спину и согните ноги, руки у висков.\nНа выдохе приподнимите лопатки без тяги за голову.\nМедленно опуститесь, сохраняя напряжение пресса.'],
 ['kettlebell-swing','Махи гирей','glutes','kettlebell','intermediate','Динамическое разгибание таза для задней цепи и общей работоспособности.','Поставьте гирю впереди и возьмитесь за ручку двумя руками.\nЗаведите гирю между ног за счёт сгибания таза.\nРазогните таз, направляя гирю до уровня груди без подъёма руками.','legs'],
 ['band-row','Тяга резинки к поясу','back','band','beginner','Горизонтальная тяга с эластичным сопротивлением для домашней тренировки.','Надёжно закрепите резинку на уровне пояса.\nПотяните рукояти к корпусу, сводя лопатки.\nМедленно выпрямите руки, не теряя натяжения.','biceps'],
 ['glute-bridge','Ягодичный мост','glutes','bodyweight','beginner','Разгибание таза лёжа с акцентом на ягодичные мышцы.','Лягте на спину и поставьте стопы ближе к тазу.\nПоднимите таз, сохраняя рёбра опущенными.\nСожмите ягодицы и плавно вернитесь вниз.','legs'],
 ['goblet-squat','Гоблет-присед','legs','kettlebell','beginner','Приседание с гирей у груди, удобное для освоения техники.','Возьмите гирю за дужки и держите у груди.\nОпуститесь между коленями, сохраняя пятки на полу.\nПоднимитесь, направляя колени по линии стоп.','glutes'],
 ['hammer-curl','Молотковые сгибания','biceps','dumbbell','beginner','Сгибание рук нейтральным хватом для плечевой мышцы и бицепса.','Держите гантели ладонями к корпусу.\nСогните руки, не перемещая локти вперёд.\nПлавно опустите гантели.'],
 ['lat-pulldown','Тяга верхнего блока','back','machine','beginner','Вертикальная тяга в тренажёре, подходящая для подготовки к подтягиваниям.','Зафиксируйте бёдра под валиками и возьмитесь за рукоять.\nПотяните рукоять к верхней части груди, опуская локти.\nПлавно верните руки вверх без рывка.','biceps'],
 ['face-pull','Тяга каната к лицу','shoulders','machine','intermediate','Работа задних дельт и мышц, стабилизирующих лопатки.','Установите блок на уровне лица и возьмите канат.\nПотяните концы каната к вискам, разводя локти.\nВерните руки вперёд без подъёма плеч.','back'],
 ['calf-raise','Подъёмы на носки','legs','bodyweight','beginner','Движение для икроножных мышц с полной контролируемой амплитудой.','Встаньте у устойчивой опоры, стопы параллельны.\nПоднимитесь на носки и задержитесь на секунду.\nМедленно опустите пятки без пружинящего движения.'],
 ['hanging-leg-raise','Подъём ног в висе','abs','pullup','advanced','Упражнение на пресс в висе с контролем положения таза.','Повисните на перекладине, стабилизируя плечи.\nНа выдохе поднимите колени и слегка подкрутите таз.\nОпустите ноги, не допуская раскачки.'],
 ['band-walk','Шаги с резинкой','glutes','band','beginner','Боковые шаги для мышц, стабилизирующих таз и колени.','Расположите резинку выше коленей и слегка присядьте.\nСделайте шаг в сторону, сохраняя натяжение.\nПодтяните вторую ногу без заваливания коленей внутрь.'],
 ['incline-press','Жим гантелей на наклонной','chest','dumbbell','intermediate','Жим с умеренным наклоном скамьи для верхней части грудных мышц.','Установите спинку под углом около 30 градусов.\nОпустите гантели по бокам груди с контролем локтей.\nВыжмите вверх, сохраняя лопатки сведёнными.','triceps'],
 ['bulgarian-squat','Болгарские приседания','legs','dumbbell','advanced','Односторонний присед для квадрицепсов и ягодиц с задней ногой на опоре.','Поставьте подъём задней стопы на невысокую скамью.\nОпуститесь вниз, сгибая переднюю ногу и сохраняя баланс.\nОттолкнитесь передней стопой и поднимитесь.','glutes']
];
try {
 await transaction(async c=>{
  const muscles=[['chest','Грудь'],['back','Спина'],['shoulders','Плечи'],['biceps','Бицепс'],['triceps','Трицепс'],['legs','Ноги'],['abs','Пресс'],['glutes','Ягодицы']];
  const equipment=[['barbell','Штанга'],['dumbbell','Гантели'],['pullup','Турник'],['bars','Брусья'],['machine','Тренажёр'],['kettlebell','Гири'],['band','Резинки'],['bodyweight','Вес тела']];
  for(const [slug,name] of muscles) await c.query('INSERT INTO muscle_groups(slug,name) VALUES($1,$2) ON CONFLICT DO NOTHING',[slug,name]);
  for(const [slug,name] of equipment) await c.query('INSERT INTO equipment(slug,name) VALUES($1,$2) ON CONFLICT DO NOTHING',[slug,name]);
  for(const [email,username,password,role] of [['admin@happyfit.local','Саша','admin12345','admin'],['demo@happyfit.local','Алексей','demo12345','user']]) await c.query('INSERT INTO users(email,username,password_hash,role) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING',[email,username,await bcrypt.hash(password,12),role]);
  const admin=(await c.query('SELECT id FROM users WHERE email=$1',['admin@happyfit.local'])).rows[0];
  const thumbs={
   'barbell-squat':'/assets/exercises/barbell-squat.jpg',
   'bench-press':'/assets/exercises/bench-press.png',
   'deadlift':'/assets/exercises/deadlift.jpg',
   'pull-ups':'/assets/exercises/pull-ups.jpg',
   'push-ups':'/assets/exercises/push-ups.png',
   'plank':'/assets/exercises/plank.jpg',
   'dumbbell-press':'/assets/exercises/dumbbell-press.jpg',
   'lunges':'/assets/exercises/lunges.jpg',
   'biceps-curl':'/assets/exercises/biceps-curl.jpg',
   'triceps-extension':'/assets/exercises/triceps-extension.jpg',
   'leg-press':'/assets/exercises/leg-press.jpg',
   'romanian-deadlift':'/assets/exercises/romanian-deadlift.jpg',
   'lateral-raise':'/assets/exercises/lateral-raise.png',
   'bent-over-row':'/assets/exercises/bent-over-row.jpg',
   'dips':'/assets/exercises/dips.jpg',
   'crunch':'/assets/exercises/crunch.jpg',
   'kettlebell-swing':'/assets/exercises/kettlebell-swing.jpg',
   'band-row':'/assets/exercises/band-row.jpg',
   'glute-bridge':'/assets/exercises/glute-bridge.jpg',
   'goblet-squat':'/assets/exercises/goblet-squat.jpg',
   'hammer-curl':'/assets/exercises/hammer-curl.jpg',
   'lat-pulldown':'/assets/exercises/lat-pulldown.jpg',
   'face-pull':'/assets/exercises/face-pull.jpg',
   'calf-raise':'/assets/exercises/calf-raise.jpg',
   'hanging-leg-raise':'/assets/exercises/hanging-leg-raise.jpg',
   'band-walk':'/assets/exercises/band-walk.png',
   'incline-press':'/assets/exercises/incline-press.jpg',
   'bulgarian-squat':'/assets/exercises/bulgarian-squat.jpg'
  };
  for(const [i,[slug,title,muscle,eq,difficulty,description,technique,secondary]] of seedExercises.entries()) {
   const e=(await c.query("INSERT INTO exercises(slug,title,description,technique,vk_video_url,thumbnail_url,difficulty,duration_sec,created_by) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) ON CONFLICT(slug) DO NOTHING RETURNING id",[slug,title,description,technique,'https://vk.com/video_ext.php?oid=-1&id=0000&hd=2',thumbs[slug],difficulty,60+i%4*30,admin.id])).rows[0];
   if(!e) continue;
   await c.query('INSERT INTO exercise_muscles SELECT $1,id,TRUE FROM muscle_groups WHERE slug=$2',[e.id,muscle]);
   if(secondary) await c.query('INSERT INTO exercise_muscles SELECT $1,id,FALSE FROM muscle_groups WHERE slug=$2',[e.id,secondary]);
   await c.query('INSERT INTO exercise_equipment SELECT $1,id FROM equipment WHERE slug=$2',[e.id,eq]);
  }
  for(const [slug,url] of Object.entries(thumbs)) {
   await c.query("UPDATE exercises SET thumbnail_url=$1, updated_at=NOW() WHERE slug=$2 AND (thumbnail_url IS NULL OR thumbnail_url LIKE 'https://images.unsplash.com/%')",[url,slug]);
  }
  const demo=(await c.query('SELECT id FROM users WHERE email=$1',['demo@happyfit.local'])).rows[0];
  const count=Number((await c.query('SELECT count(*) FROM workouts WHERE user_id=$1',[demo.id])).rows[0].count);
  if(!count) {
   const demoSlugs=['barbell-squat','bench-press','deadlift','dumbbell-press','lunges','biceps-curl'];
   const available=(await c.query('SELECT id,slug FROM exercises WHERE slug=ANY($1::text[])',[demoSlugs])).rows;
   const ex=demoSlugs.map(slug=>available.find(e=>e.slug===slug));
   for(let i=0;i<12;i++) {
    const w=(await c.query("INSERT INTO workouts(user_id,title,performed_at,duration_min,notes) VALUES($1,$2,CURRENT_DATE-$3::int,$4,$5) RETURNING id",[demo.id,['Сильнее с каждым днём','Ноги + корпус','Верх тела'][i%3],55-i*5,40+i%4*5,'Хороший темп. Следим за техникой.'])).rows[0];
    for(let j=0;j<3;j++) {
     const we=(await c.query('INSERT INTO workout_exercises(workout_id,exercise_id,position) VALUES($1,$2,$3) RETURNING id',[w.id,ex[(i%2*3+j)%ex.length].id,j])).rows[0];
     const base=i%2===0?[40,30,50]:[10,12,8];
     for(let k=0;k<3;k++) await c.query('INSERT INTO sets(workout_exercise_id,set_number,weight_kg,reps,rpe,is_warmup) VALUES($1,$2,$3,$4,$5,FALSE)',[we.id,k+1,base[j]+i*(i%2===0?2.5:.5),10-k,7+k]);
    }
   }
   await records(c,demo.id);
  }
 });console.log('Seed готов: 28 упражнений, 8 + 8 справочников, администратор и демо-пользователь с 12 тренировками. Существующие данные сохранены.');
}catch(error){console.error(error);process.exitCode=1;}
finally{await pool.end();}
