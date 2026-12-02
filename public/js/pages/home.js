import { init } from '../app.js';
import { api } from '../api.js';
import { $,h,icon,exerciseCard,skeleton,showError } from '../ui.js';
$('#hero-smile').append(icon('smile','smile-inline'));$('#hero-arrow').append(icon('back'));$('#hero-doodle').append(icon('spark','hero-doodle'));
const benefits=[['dumbbell','28 движений.\nБесконечно возможностей.','От первого приседа до нового рекорда. Каталог, который растёт вместе с тобой.'],['play','Сначала техника.','Видеоинструкции и понятные шаги.'],['diary','Твой умный дневник','Подходы, повторы, маленькие победы.'],['chart','Прогресс на виду','Результат, который можно увидеть.'],['medal','Рекорды — твои','Соревнуйся только со вчерашним собой.'],['smile','Хорошие привычки.\nБесплатно навсегда.','Без подписки и лишних сложностей. Просто ты и движение.']];
$('#benefits').replaceChildren(...benefits.map(([glyph,title,description])=>h('article',{class:'bento-card'},icon(glyph),h('div',{},h('h3',{},title),h('p',{},description)))));
async function load(){skeleton($('#preview'));try{const data=await api('/exercises?sort=popular&limit=6');$('#preview').removeAttribute('aria-busy');$('#preview').replaceChildren(...data.items.map(exerciseCard));}catch(error){showError($('#preview'),error,load);}}
await init();await load();
const scroller=$('#preview');let start,x,drag=false;
scroller.addEventListener('pointerdown',e=>{if(e.pointerType==='touch')return;start=e.clientX;x=scroller.scrollLeft;drag=false;});
scroller.addEventListener('pointermove',e=>{if(start==null || !e.buttons)return;if(Math.abs(e.clientX-start)>8){drag=true;scroller.scrollLeft=x-(e.clientX-start);}});
scroller.addEventListener('pointerup',()=>start=null);scroller.addEventListener('click',e=>{if(drag){e.preventDefault();drag=false;}},true);scroller.addEventListener('dragstart',e=>e.preventDefault());
