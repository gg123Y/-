import { init } from '../app.js';
import { api } from '../api.js';
import { $,h,icon,heading,field,button,exerciseCard,levels,pluralize,skeleton,showError,empty } from '../ui.js';
await init();
const params=new URLSearchParams(location.search);let page=Math.max(1,Math.floor(Number(params.get('page'))||1));let request=0;
const results=h('div',{class:'grid-3'}),count=h('span',{class:'muted','aria-live':'polite'},'Ищем твоё движение…'),pagination=h('div',{class:'pagination'});
const filterForm=h('form',{class:'stack'}),drawer=h('aside',{class:'filters',id:'filters','aria-label':'Фильтры каталога'}),backdrop=h('div',{class:'drawer-backdrop'});
const filterTrigger=button('Фильтры',()=>toggleFilters(true),'ghost filter-toggle','filter');filterTrigger.setAttribute('aria-controls','filters');filterTrigger.setAttribute('aria-expanded','false');
function toggleFilters(open){drawer.classList.toggle('open',open);backdrop.classList.toggle('open',open);filterTrigger.setAttribute('aria-expanded',String(open));if(open){drawer.querySelector('button,input')?.focus();document.body.classList.add('body-locked');}else{document.body.classList.remove('body-locked');filterTrigger.focus();}}
backdrop.addEventListener('click',()=>toggleFilters(false));document.addEventListener('keydown',e=>{if(e.key==='Escape' && drawer.classList.contains('open'))toggleFilters(false);if(e.key==='Tab' && drawer.classList.contains('open')){const list=Array.from(drawer.querySelectorAll('button,input'));if(e.shiftKey && document.activeElement===list[0]){e.preventDefault();list.at(-1).focus();}else if(!e.shiftKey && document.activeElement===list.at(-1)){e.preventDefault();list[0].focus();}}});
const search=field('Найти упражнение','q',{type:'search',placeholder:'Название упражнения…',value:params.get('q')||'',maxlength:150});search.classList.add('search-box');search.append(h('button',{type:'button',class:'search-clear','aria-label':'Очистить поиск',onClick:()=>{filterForm.elements.q.value='';page=1;load();}},'×'));
const reset=button('Сбросить фильтры',()=>{filterForm.reset();filterForm.querySelectorAll('[checked]').forEach(n=>n.checked=false);filterForm.elements.q.value='';page=1;params.delete('favorites');load();},'small');
drawer.append(h('div',{class:'spread'},h('h3',{},'Твой выбор'),h('button',{type:'button',class:'icon-btn filter-close','aria-label':'Закрыть фильтры',onClick:()=>toggleFilters(false)},icon('close'))),filterForm);filterForm.append(search);
const sort=h('select',{class:'sort-select','aria-label':'Сортировка'},[['new','Сначала новые'],['popular','Популярные'],['alpha','По алфавиту']].map(([value,label])=>h('option',{value,selected:params.get('sort')===value},label)));
const favorite=h('label',{class:'check-chip'},h('input',{type:'checkbox',name:'favorites',checked:params.get('favorites')==='true'}),h('span',{},'♥ Избранное'));
$('#main').replaceChildren(heading('Библиотека движения','УПРАЖНЕНИЯ',h('span',{class:'section-kicker'},'найди своё ↙')),h('div',{class:'catalog-layout'},drawer,h('section',{class:'catalog-results'},h('div',{class:'spread'},count,h('div',{class:'row'},filterTrigger,sort)),results,pagination)),backdrop);
function group(name,label,items){const selected=(params.get(name)||'').split(',');return h('fieldset',{class:'filter-group'},h('legend',{},label),h('div',{class:'row'},items.map(([value,title])=>h('label',{class:'check-chip'},h('input',{type:'checkbox',name,value,checked:selected.includes(value)}),h('span',{},title)))));}
try{
 const [muscles,equipment]=await Promise.all([api('/meta/muscles'),api('/meta/equipment')]);
 filterForm.append(group('muscles','Группа мышц',muscles.map(x=>[x.slug,x.name])),group('equipment','Оборудование',equipment.map(x=>[x.slug,x.name])),group('difficulty','Твой уровень',Object.entries(levels)),favorite,reset);
}catch(error){showError(results,error);}
let timeout;
filterForm.addEventListener('submit',e=>{e.preventDefault();page=1;load();});filterForm.addEventListener('change',()=>{page=1;load();});filterForm.elements.q.addEventListener('input',()=>{clearTimeout(timeout);timeout=setTimeout(()=>{page=1;load();},300);});sort.addEventListener('change',()=>{page=1;load();});
function makeParams(){const data=new FormData(filterForm),p=new URLSearchParams();for(const key of ['muscles','equipment','difficulty']){const values=data.getAll(key);if(values.length)p.set(key,values.join(','));}if(data.get('q')?.trim())p.set('q',data.get('q').trim());if(data.get('favorites'))p.set('favorites','true');p.set('sort',sort.value);p.set('page',String(page));return p;}
async function load(append=false,fromHistory=false){
 const id=++request,p=makeParams();if(!fromHistory)history.replaceState(null,'','?'+p);
 reset.hidden=!Array.from(p.keys()).some(k=>!['sort','page'].includes(k));
 if(!append)skeleton(results,6);pagination.replaceChildren();
 try{const data=await api('/exercises?'+p);if(id!==request)return;results.removeAttribute('aria-busy');count.textContent='Найдено: '+pluralize(data.pagination.total);
  if(!append)results.replaceChildren();if(data.items.length)results.append(...data.items.map(exerciseCard));else results.append(empty('Пока ни одного совпадения','Попробуй другую группу мышц или убери пару фильтров.',button('Сбросить фильтры',()=>reset.click(),'sticker')));
  const {pages}=data.pagination;if(page>1)pagination.append(button('Назад',()=>{page--;load();},'small','back'));if(pages)pagination.append(h('span',{},`${page} / ${pages}`));if(page<pages){pagination.append(button('Далее',()=>{page++;load();},'small desktop-page','arrow'));pagination.append(button('Показать ещё',()=>{page++;load(true);},'small sticker mobile-page','plus'));}
 }catch(error){if(id===request)showError(results,error,()=>load());}
}
await load();
addEventListener('popstate',()=>location.reload());
