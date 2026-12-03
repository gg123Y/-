import { init } from '../app.js';
import { requireUser } from '../auth.js';
import { api } from '../api.js';
import { $,h,heading,money,date,icon,selectField,empty,link,showError } from '../ui.js';
import { createMuscleMap } from '../muscle-map.js';
import { barChart,lineChart,heatmap } from '../charts.js';
await init();
if(await requireUser()){
 const metrics=h('div',{},h('div',{class:'skeleton','aria-label':'Загружаем показатели'}));
 $('#main').replaceChildren(
  heading('Вчера, сегодня, сильнее','ТВОЙ ПРОГРЕСС',h('span',{class:'section-kicker'},'маленькие шаги → большие ты')),
  createMuscleMap(),metrics);

 async function load(){try{
  const [summary,records]=await Promise.all([api('/progress/summary'),api('/progress/records')]);
  const stats=h('div',{class:'stats-grid'},[['Всего тренировок',summary.total_workouts],['Дней подряд',summary.streak+' ↗'],['Объём за месяц, кг',money(summary.month_volume)],['Личных рекордов',summary.records]].map(([label,value])=>h('article',{class:'stat'},h('small',{},label),h('strong',{},value))));
  const weeks=summary.weekly.filter(w=>Number(w.volume)>0);
  const chart=h('section',{class:'chart-box'},h('div',{class:'spread'},h('h3',{},'Больше, чем вчера'),h('span',{class:'chip'},'Тоннаж · 12 недель')),weeks.length<3?empty('Прогресс любит постоянство','График появится после тренировок в трёх разных неделях.',link('В дневник','/diary.html','sticker')):barChart(summary.weekly));
  const recordGrid=h('div',{class:'grid-3'},records.map(r=>h('article',{class:'record-card'},h('div',{class:'eyebrow'},'Личный рекорд'),icon('medal'),h('h3',{},h('a',{href:'/exercise.html?slug='+encodeURIComponent(r.slug)},r.title)),h('strong',{},money(r.best_weight)+' кг'),h('p',{},'Расчётный 1RM · '+money(r.best_1rm)+' кг'),h('small',{class:'muted'},date(r.achieved_at)))));
  if(!records.length)recordGrid.append(empty('Медали ещё впереди','Запиши первый рабочий подход — он станет твоим первым рекордом.',link('Создать тренировку','/diary.html','sticker')));
  const line=h('div'),search=h('input',{type:'search',class:'input',placeholder:'Найти упражнение с историей…','aria-label':'Поиск упражнения с историей'}),selector=selectField('Динамика рабочего веса','exercise',records.map(r=>[r.exercise_id,r.title]));
  const dynamic=h('section',{class:'chart-box'},h('h3',{},'Каждый килограмм — победа'),h('div',{class:'form-grid'},search,selector),line);
  let request=0;
  async function draw(){const id=selector.querySelector('select').value;if(!id){line.replaceChildren(h('p',{class:'muted'},'Нет упражнений с историей.'));return;}const token=++request;try{const data=await api('/progress/exercise/'+id);if(token===request)line.replaceChildren(lineChart(data));}catch(error){showError(line,error,draw);}}
  selector.addEventListener('change',draw);search.addEventListener('input',()=>{const q=search.value.toLocaleLowerCase('ru');const s=selector.querySelector('select');s.replaceChildren(...records.filter(r=>r.title.toLocaleLowerCase('ru').includes(q)).map(r=>h('option',{value:r.exercise_id},r.title)));draw();});
  metrics.replaceChildren(stats,chart,h('section',{class:'section'},h('div',{class:'section-top'},h('h2',{},'ТВОИ РЕКОРДЫ'),h('span',{class:'chip'},'Формула Эпли · без разминки')),recordGrid),dynamic,h('section',{class:'chart-box'},h('div',{class:'spread'},h('h3',{},'Ритм твоего движения'),h('span',{class:'chip'},'90 дней')),heatmap(summary.dates),h('p',{class:'muted'},summary.favorite_muscle?'Чаще всего ты тренируешь: '+summary.favorite_muscle+'.':'Всё начинается с первой тренировки.')));
  await draw();
 }catch(error){showError(metrics,error,load);}}
 await load();
}
