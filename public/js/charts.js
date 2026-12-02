import { svg,h,money,empty } from './ui.js';
function interactive(chart){
 const tooltip=h('div',{class:'chart-tooltip',role:'tooltip',hidden:true});const host=h('div',{class:'chart-interactive'},chart,tooltip);
 chart.querySelectorAll('.bar,.dot').forEach(mark=>{
  function show(event){tooltip.textContent=mark.querySelector('title')?.textContent||'';tooltip.hidden=false;const bounds=host.getBoundingClientRect(),rect=mark.getBoundingClientRect();const x=event.type==='pointermove'?event.clientX-bounds.left:rect.left-bounds.left;tooltip.style.left=Math.max(5,Math.min(x,bounds.width-175))+'px';tooltip.style.top=Math.max(0,rect.top-bounds.top-40)+'px';}
  mark.addEventListener('pointermove',show);mark.addEventListener('focus',show);mark.addEventListener('pointerleave',()=>tooltip.hidden=true);mark.addEventListener('blur',()=>tooltip.hidden=true);
 });return host;
}
export function barChart(data,labelKey='week',valueKey='volume') {
 const w=780,height=250,left=58,bottom=35,top=15,plotH=height-bottom-top;
 const max=Math.max(1,...data.map(d=>Number(d[valueKey])))*1.1;
 const chart=svg('svg',{viewBox:`0 0 ${w} ${height}`,class:'chart',role:'img','aria-label':'Столбиковый график'});
 for(let i=0;i<5;i++){const y=top+plotH*i/4;chart.append(svg('line',{x1:left,y1:y,x2:w-10,y2:y,class:'grid-line'}));const t=svg('text',{x:left-9,y:y+4,'text-anchor':'end'});t.textContent=money(max*(1-i/4));chart.append(t);}
 const step=(w-left-12)/Math.max(data.length,1);
 data.forEach((d,i)=>{const value=Number(d[valueKey]);const bar=svg('rect',{x:left+i*step+step*.18,y:top+plotH-value/max*plotH,width:step*.64,height:Math.max(1,value/max*plotH),class:'bar',tabindex:0});const title=svg('title');title.textContent=String(d[labelKey]).slice(0,10)+': '+money(value);bar.append(title);chart.append(bar);if(data.length<=12 || i%5===0){const t=svg('text',{x:left+i*step+step/2,y:height-10,'text-anchor':'middle'});t.textContent=new Date(d[labelKey]).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});chart.append(t);}});
 return interactive(chart);
}
export function lineChart(data) {
 if(!data.length)return empty('Первый подход — начало истории','Добавьте это упражнение в тренировку, и здесь появится динамика.');
 const chart=svg('svg',{viewBox:'0 0 780 230',class:'chart',role:'img','aria-label':'Динамика рабочего веса'}),max=Math.max(1,...data.map(x=>Number(x.weight)))*1.15;
 const point=(d,i)=>[55+i*650/Math.max(1,data.length-1),185-Number(d.weight)/max*150];
 chart.append(svg('path',{d:data.map((d,i)=>(i?'L':'M')+point(d,i).join(' ')).join(' '),class:'line'}));
 data.forEach((d,i)=>{const [x,y]=point(d,i),dot=svg('circle',{cx:x,cy:y,r:5,class:'dot',tabindex:0}),title=svg('title');title.textContent=d.performed_at+': '+money(d.weight)+' кг';dot.append(title);chart.append(dot);const label=svg('text',{x,y:y-13,'text-anchor':'middle'});label.textContent=money(d.weight);chart.append(label);if(data.length<9 || i%3===0){const t=svg('text',{x,y:215,'text-anchor':'middle'});t.textContent=new Date(d.performed_at).toLocaleDateString('ru-RU',{day:'numeric',month:'short'});chart.append(t);}});return interactive(chart);
}
export function heatmap(dates){const host=h('div',{class:'heatmap',role:'img','aria-label':'Дни тренировок за 90 дней'});const now=new Date();for(let i=89;i>=0;i--){const d=new Date(now);d.setDate(d.getDate()-i);const key=d.toLocaleDateString('en-CA',{timeZone:'Asia/Yekaterinburg'});host.append(h('div',{class:'heat-cell'+(dates.includes(key)?' active':''),title:key+(dates.includes(key)?' · тренировка':' · отдых')}));}return host;}
