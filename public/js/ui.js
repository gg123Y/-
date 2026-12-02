const ns='http://www.w3.org/2000/svg';
const paths={arrow:'M4 12h16m-6-6 6 6-6 6',back:'M20 12H4m6-6-6 6 6 6',plus:'M12 4v16M4 12h16',close:'m6 6 12 12M18 6 6 18',heart:'M20.8 5.6a5.5 5.5 0 0 0-7.8 0L12 6.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z',play:'m9 5 11 7-11 7Z',home:'m3 10 9-7 9 7M5 9v12h5v-7h4v7h5V9',grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',diary:'M5 3h14v19H5zM9 1v4M15 1v4M8 10h8M8 14h8M8 18h5',chart:'M3 3v18h18M7 16l5-7 4 3 5-8',user:'M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0M4 21v-2a8 8 0 0 1 16 0v2',smile:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M7 14q5 8 10 0M8 8h.1M16 8h.1',dumbbell:'M2 8v8M6 5v14M18 5v14M22 8v8M6 12h12',bolt:'m13 2-9 12h7l-1 8 10-13h-7l1-7Z',medal:'m7 2 5 8 5-8M4 2l5 9m11-9-5 9M18 16a6 6 0 1 1-12 0 6 6 0 0 1 12 0m-6-3v6m-3-3h6',check:'m4 12 5 5L20 6',trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',edit:'m15 3 6 6-12 12H3v-6L15 3Zm-3 3 6 6',copy:'M8 8h13v13H8zM16 8V3H3v13h5',filter:'M3 5h18M6 12h12M9 19h6M7 3v4m10 3v4m-5 3v4',search:'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-2 5 6 6',up:'m5 15 7-7 7 7',down:'m5 9 7 7 7-7',clock:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M12 6v6l4 2',star:'m12 2 3 6 7 1-5 5 1 8-6-4-6 4 1-8-5-5 7-1 3-6Z',logout:'M9 3H3v18h6m5-15 6 6-6 6M8 12h12',lock:'M5 10h14v12H5zM8 10V6a4 4 0 0 1 8 0v4',spark:'m12 1 2 8 8 3-8 2-2 9-3-9-8-2 8-3 3-8Z',shoe:'M3 7h6l2 6 9 3 1 5H3V7Zm8 6 4-3M6 17h5'};
export function svg(tag,attrs={},children=[]) {const e=document.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs)) e.setAttribute(k,v);for(const c of children) e.append(c);return e;}
export function icon(name,cls='') {return svg('svg',{viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':1.8,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',class:cls},[svg('path',{d:paths[name]||paths.smile})]);}
export function h(tag,attrs={},...children) {
 const node=document.createElement(tag);
 for(const [key,value] of Object.entries(attrs)) {
  if(value==null || value===false) continue;
  if(key.startsWith('on')) node.addEventListener(key.slice(2).toLowerCase(),value);
  else if(key==='class') node.className=value;
  else if(key==='text') node.textContent=value;
  else if(key==='checked' || key==='disabled' || key==='selected' || key==='hidden') node[key]=!!value;
  else node.setAttribute(key,String(value));
 }
 for(const child of children.flat(Infinity)) if(child!=null && child!==false) node.append(child instanceof Node?child:document.createTextNode(String(child)));
 return node;
}
export const $=selector=>document.querySelector(selector);
export const money=value=>new Intl.NumberFormat('ru-RU',{maximumFractionDigits:1}).format(Number(value)||0);
export const date=value=>new Intl.DateTimeFormat('ru-RU',{day:'numeric',month:'short',year:'numeric'}).format(new Date(value));
export const today=()=>new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Yekaterinburg'});
const plural=new Intl.PluralRules('ru');
export const pluralize=(n,forms=['упражнение','упражнения','упражнений'])=>`${n} ${forms[{one:0,few:1,many:2,other:2}[plural.select(n)]]}`;
export const levels={beginner:'Начальный',intermediate:'Средний',advanced:'Продвинутый'};
export function button(label,action,kind='ghost',glyph) {return h('button',{type:'button',class:'btn '+kind,onClick:action},glyph?icon(glyph):null,label);}
export function link(label,href,kind='ghost',glyph='arrow') {return h('a',{href,class:'btn '+kind},label,glyph?icon(glyph):null);}
export function field(label,name,options={}) {
 const {type='text',value='',...rest}=options;
 const input=type==='textarea'?h('textarea',{name,...rest},value):h('input',{name,type,value,...rest});
 input.id=rest.id || 'f-'+name.replaceAll('.','-');
 const error=h('span',{class:'field-error',id:input.id+'-error'});input.setAttribute('aria-describedby',error.id);
 return h('label',{class:'field'},h('span',{},label),input,error);
}
export function selectField(label,name,items,value='',attrs={}) {
 return h('label',{class:'field'},h('span',{},label),h('select',{name,...attrs},items.map(([v,t])=>h('option',{value:v,selected:String(v)===String(value)},t))),h('span',{class:'field-error'}));
}
export function toast(message,type='success') {
 let host=$('.toasts');if(!host){host=h('div',{class:'toasts','aria-live':'polite','aria-relevant':'additions'});document.body.append(host);}
 if(host.children.length>=3) host.firstElementChild.remove();
 const item=h('div',{class:'toast '+type},h('span',{},message),h('button',{type:'button','aria-label':'Закрыть уведомление',onClick:()=>item.remove()},'×'));
 host.append(item);setTimeout(()=>item.remove(),4000);
}
export function modal(title,body) {
 const previous=document.activeElement;
 const dialog=h('dialog',{class:'modal','aria-modal':'true','aria-labelledby':'modal-title'},h('div',{class:'modal-head'},h('h2',{id:'modal-title'},title),h('button',{type:'button',class:'icon-btn','aria-label':'Закрыть',onClick:()=>dialog.close()},icon('close'))),h('div',{class:'modal-body'},body));
 dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left || event.clientX>r.right || event.clientY<r.top || event.clientY>r.bottom) dialog.close();}});
 dialog.addEventListener('close',()=>{dialog.remove();if(!document.querySelector('dialog[open]')) document.body.classList.remove('body-locked');previous?.focus();});
 document.body.append(dialog);document.body.classList.add('body-locked');dialog.showModal();return dialog;
}
export function confirmAction(message,action) {
 return new Promise(resolve=>{let accepted=false;const d=modal('Подтвердим?',h('div',{class:'stack'},h('p',{},message),h('div',{class:'row'},button('Отмена',()=>d.close()),button(action||'Удалить',()=>{accepted=true;d.close();},'pink'))));d.addEventListener('close',()=>resolve(accepted));});
}
export function empty(title,description,cta) {return h('div',{class:'empty'},icon('dumbbell'),h('h3',{},title),h('p',{},description),cta);}
export function skeleton(host,count=3) {host.replaceChildren(...Array.from({length:count},()=>h('div',{class:'skeleton','aria-hidden':'true'})));host.setAttribute('aria-busy','true');}
export function showError(host,error,retry) {host.removeAttribute('aria-busy');host.replaceChildren(empty('Небольшой перерыв',error.message,retry?button('Попробовать снова',retry,'sticker'):null));}
export function exerciseCard(ex) {
 const url='/exercise.html?slug='+encodeURIComponent(ex.slug);
 return h('article',{class:'exercise-card'},h('a',{class:'exercise-cover',href:url,'aria-label':'Открыть: '+ex.title},h('img',{src:ex.thumbnail_url||'/assets/workout.svg',alt:ex.title,loading:'lazy',width:600,height:390}),h('span',{class:'badge '+ex.difficulty},levels[ex.difficulty]),h('span',{class:'play'},icon('play'))),h('div',{class:'exercise-body'},h('h3',{},h('a',{href:url},ex.title)),h('div',{class:'row'},ex.muscles?.slice(0,2).map(m=>h('span',{class:'chip'},m.name))),h('div',{class:'exercise-meta'},h('span',{},ex.equipment?.[0]?.name||'Без оборудования'),h('span',{class:'row'},icon('clock'),Math.round((ex.duration_sec||60)/60)+' мин'))));
}
export function heading(kicker,title,action) {return h('div',{class:'page-heading'},h('div',{},h('div',{class:'eyebrow'},kicker),h('h1',{},title)),action);}
export function renderTable(columns,rows,actions) {
 let direction=1;let current=[...rows];const tbody=h('tbody');
 const render=()=>tbody.replaceChildren(...current.map(row=>h('tr',{},columns.map(([key,label,formatter])=>h('td',{'data-label':label},formatter?formatter(row[key],row):row[key]??'—')),actions?h('td',{'data-label':'Действия'},actions(row)):null)));
 const table=h('div',{class:'table-wrap'},h('table',{},h('thead',{},h('tr',{},columns.map(([key,label])=>h('th',{},h('button',{type:'button',onClick:()=>{current.sort((a,b)=>typeof a[key]==='number'?(a[key]-b[key])*direction:String(a[key]??'').localeCompare(String(b[key]??''),'ru')*direction);direction*=-1;render();}},label+' ↕'))),actions?h('th',{},'Действия'):null)),tbody));render();return table;
}
