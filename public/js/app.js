import { h,icon,link } from './ui.js';
import { currentUser,user } from './auth.js';
import { initAnimations } from './animations.js';
import { initCursor } from './cursor.js';
const routes=[['Главная','/','home'],['Упражнения','/exercises.html','grid'],['Дневник','/diary.html','diary'],['Прогресс','/progress.html','chart'],['Профиль','/profile.html','user']];
const active=href=>location.pathname===href || href==='/' && location.pathname==='/index.html';
export function logo(){return h('a',{class:'logo',href:'/','aria-label':'HappyFit — главная'},h('img',{src:'/assets/favicon.svg',alt:'',width:42,height:42}),'happyfit',h('span',{class:'logo-dot'},'.'));}
export async function init() {
 await currentUser();
 const header=document.querySelector('#site-header');
 if(header) header.replaceChildren(h('div',{class:'wrap header-inner'},logo(),h('nav',{class:'desktop-nav','aria-label':'Главная навигация'},routes.slice(1,4).map(([name,href])=>h('a',{href,'aria-current':active(href)?'page':null},name))),h('div',{class:'header-actions'},user?h('a',{href:'/profile.html',class:'row'},user.avatar_url?h('img',{src:user.avatar_url,alt:'',class:'avatar-small'}):icon('user'),user.username):h('a',{href:'/login.html',class:'login-link'},'Войти'),user?.role==='admin'?link('ADMIN','/admin/','small sticker',null):link(user?'Мой дневник':'Присоединиться',user?'/diary.html':'/register.html','sticker', 'arrow'))));
 const footer=document.querySelector('#site-footer');
 if(footer) footer.replaceChildren(h('div',{class:'wrap'},h('div',{class:'footer-top'},logo(),h('div',{class:'footer-links'},h('a',{href:'/exercises.html'},'Упражнения'),h('a',{href:'/diary.html'},'Дневник'),h('a',{href:'/progress.html'},'Прогресс'),h('a',{href:'/profile.html'},'Личный кабинет'))),h('div',{class:'footer-bottom'},h('span',{},'© '+new Date().getFullYear()+' HappyFit. Движение в удовольствие.'),h('span',{},'Слушайте своё тело. Техника важнее веса.'),h('span',{},'Сделано с улыбкой ↗'))));
 document.body.append(h('nav',{class:'bottom-nav','aria-label':'Мобильная навигация'},routes.map(([name,href,glyph])=>h('a',{href,'aria-current':active(href)?'page':null},icon(glyph),name))));
 initAnimations();initCursor();return user;
}
