import { api } from './api.js';
import { h,icon,field,button,selectField,modal,money,today,toast } from './ui.js';
import { formError,bindValidation } from './validators.js';
export async function workoutEditor(initial=null,onSaved=()=>{},extraExercise=null) {
 let catalog;
 try{catalog=(await api('/exercises?limit=50&sort=alpha')).items;}catch(error){toast(error.message,'error');return;}
 const state=(initial?.exercises||[]).map(x=>({...x,sets:x.sets.map(s=>({...s}))}));
 if(extraExercise)state.push({exercise_id:extraExercise.id,title:extraExercise.title,sets:[{weight_kg:0,reps:10,rpe:null,is_warmup:false}]});
 const list=h('div',{class:'stack'}),total=h('div',{class:'editor-total','aria-live':'polite'});
 const form=h('form',{class:'workout-editor'},h('div',{class:'form-grid'},field('Название','title',{value:initial?.title||'',required:true,minlength:3,maxlength:120,list:'workout-names'}),field('Дата','performed_at',{type:'date',value:initial?.performed_at?.slice(0,10)||today(),required:true,max:today()}),field('Длительность, мин','duration_min',{type:'number',min:0,max:1440,value:initial?.duration_min||''}),field('Заметки','notes',{type:'textarea',value:initial?.notes||'',maxlength:4000})),h('datalist',{id:'workout-names'},h('option',{value:'Пуш-день'}),h('option',{value:'Ноги + пресс'}),h('option',{value:'Всё тело'})),list);
 const picker=h('div',{class:'stack'}),search=field('Добавить упражнение','exercise_search',{type:'search',placeholder:'Поиск по каталогу…'}),choices=h('div',{class:'row'});
 let timer,searchId=0;
 function renderChoices(items){choices.replaceChildren(...items.slice(0,8).map(ex=>button(ex.title,()=>{state.push({exercise_id:ex.id,title:ex.title,sets:[{weight_kg:0,reps:10,rpe:null,is_warmup:false}]});render();},'small','plus')));}
 renderChoices(catalog);search.querySelector('input').addEventListener('input',e=>{clearTimeout(timer);timer=setTimeout(async()=>{const id=++searchId;try{const data=await api('/exercises?limit=8&q='+encodeURIComponent(e.target.value));if(id===searchId)renderChoices(data.items);}catch(error){toast(error.message,'error');}},300);});picker.append(search,choices);
 form.append(picker,total,h('p',{class:'form-error',role:'alert'}),h('button',{type:'submit',class:'btn primary'},initial?'Сохранить изменения':'Сохранить тренировку',icon('check')));
 function sum(){let volume=0,count=0;state.forEach(ex=>ex.sets.forEach(s=>{count++;if(!s.is_warmup)volume+=(Number(s.weight_kg)||0)*(Number(s.reps)||0);}));total.textContent=`Всего подходов: ${count} · Тоннаж: ${money(volume)} кг`;} 
 function move(i,delta){const j=i+delta;if(j<0 || j>=state.length)return;[state[i],state[j]]=[state[j],state[i]];render();}
 function render(){list.replaceChildren(...state.map((ex,i)=>{
  const sets=h('div');
  const block=h('section',{class:'editor-exercise',draggable:false},h('div',{class:'spread'},h('h3',{},`${i+1}. ${ex.title}`),h('div',{class:'row'},button('↑',()=>move(i,-1),'small'),button('↓',()=>move(i,1),'small'),h('button',{type:'button',class:'icon-btn','aria-label':'Удалить '+ex.title,onClick:()=>{state.splice(i,1);render();}},icon('trash')))),h('div',{class:'set-grid labels','aria-hidden':'true'},...['#','Вес, кг','Повторы','RPE','Разм.',''].map(label=>h('span',{},label))),sets,button('+ подход',()=>{ex.sets.push({...ex.sets.at(-1)||{weight_kg:0,reps:10,rpe:null,is_warmup:false}});render();},'small'));
  sets.replaceChildren(...ex.sets.map((s,j)=>h('div',{class:'set-grid'},h('span',{},j+1),...['weight_kg','reps','rpe'].map(key=>h('input',{type:'number',name:`exercises.${i}.sets.${j}.${key}`,value:s[key]??'',min:key==='weight_kg'?0:1,max:key==='weight_kg'?9999:key==='reps'?1000:10,step:key==='weight_kg'?'.25':'1',required:key!=='rpe','aria-label':key==='weight_kg'?'Вес в килограммах':key==='reps'?'Количество повторов':'RPE',onInput:e=>{s[key]=e.target.value;sum();}})),h('input',{type:'checkbox',checked:s.is_warmup,'aria-label':'Разминочный подход',onChange:e=>{s.is_warmup=e.target.checked;sum();}}),h('button',{type:'button',class:'icon-btn','aria-label':'Удалить подход',onClick:()=>{ex.sets.splice(j,1);render();}},icon('close')))));
  return block;
 }));sum();}
 render();bindValidation(form);const dialog=modal(initial?'Редактируем тренировку':'Новая тренировка',form);
 form.addEventListener('submit',async event=>{event.preventDefault();if(!state.length)return formError(form,{message:'Добавьте хотя бы одно упражнение'});const data=Object.fromEntries(new FormData(form));const payload={title:data.title,performed_at:data.performed_at,duration_min:data.duration_min,notes:data.notes,exercises:state.map(ex=>({exercise_id:ex.exercise_id,sets:ex.sets}))};const submit=form.querySelector('[type=submit]');submit.disabled=true;
  try{const saved=await api('/workouts'+(initial?'/'+initial.id:''),{method:initial?'PUT':'POST',body:payload});dialog.close();toast('Тренировка сохранена. Отличная работа!');await onSaved(saved);}catch(error){formError(form,error);}finally{submit.disabled=false;}
 });return dialog;
}
export async function addToWorkout(exercise) {
 try{
  const workouts=await api('/workouts');
  if(!workouts.length)return workoutEditor(null,()=>{},exercise);
  const select=selectField('Продолжить тренировку','workout',workouts.slice(0,20).map(w=>[w.id,w.title+' · '+new Date(w.performed_at).toLocaleDateString('ru-RU')]));
  const body=h('div',{class:'stack'},select,button('Добавить в выбранную',async()=>{try{const w=await api('/workouts/'+select.querySelector('select').value);d.close();await workoutEditor(w,()=>{},exercise);}catch(error){toast(error.message,'error');}},'sticker','plus'),button('Создать новую тренировку',()=>{d.close();workoutEditor(null,()=>{},exercise);},'ghost','plus'));
  const d=modal('Куда добавим?',body);
 }catch(error){if(error.status===401)location.href='/login.html?next='+encodeURIComponent(location.pathname+location.search);else toast(error.message,'error');}
}
