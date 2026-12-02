import { init } from '../app.js';
import { $,h,icon,link,button } from '../ui.js';
await init();const page=document.body.dataset.page;
const [title,message,glyph]=page==='403'?['Здесь только для своих','Эта часть HappyFit доступна администраторам.','lock']:page==='500'?['Кажется, мы потянули мышцу','Небольшой перерыв — и снова в деле. Попробуй обновить страницу.','bolt']:['Эта страница ушла на пробежку','А мы остались здесь. Вернёмся к твоим тренировкам?','shoe'];
$('#main').className='wrap error-page';$('#main').replaceChildren(h('div',{class:'error-number','aria-hidden':'true'},page),icon(glyph),h('h1',{},title),h('p',{},message),h('div',{class:'row'},link('На главную','/','sticker'),page==='500'?button('Попробовать снова',()=>location.reload()):link(page==='403'?'Войти':'В каталог',page==='403'?'/login.html':'/exercises.html')));
