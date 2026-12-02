import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validPassword,safeVideo,validateWorkout,validateExercise } from '../server/middleware/validator.js';
test('Пароли: буква, цифра, минимум и ограничение bcrypt в байтах',()=>{
 assert.equal(validPassword('abcd1234'),true);assert.equal(validPassword('12345678'),false);assert.equal(validPassword('abcdefgh'),false);assert.equal(validPassword('я'.repeat(36)+'1'),false);
});
test('VK URL: точный хост, HTTPS, embed и числовые идентификаторы',()=>{
 assert.equal(safeVideo('https://vk.com/video_ext.php?oid=-123&id=456&hd=2'),true);
 for(const value of ['javascript:alert(1)','https://vk.com.evil.com/video_ext.php?oid=1&id=1','http://vk.com/video_ext.php?oid=1&id=1','https://vk.com/video_ext.php?oid=1','https://vk.com/video1_1'])assert.equal(safeVideo(value),false);
});
test('Вложенная валидация тренировок: дата, подходы, вес, повторы и RPE',()=>{
 const workout={title:'Тестовая тренировка',performed_at:'2026-01-01',duration_min:45,exercises:[{exercise_id:1,sets:[{weight_kg:20,reps:10,rpe:8,is_warmup:false}]}]};
 assert.doesNotThrow(()=>validateWorkout(workout));
 for(const invalid of [{...workout,performed_at:'2026-02-31'},{...workout,performed_at:'2099-01-01'},{...workout,exercises:[]},{...workout,exercises:[{exercise_id:1,sets:[{weight_kg:-1,reps:0,rpe:11}]}]}])assert.throws(()=>validateWorkout(invalid),e=>e.status===422);
});
