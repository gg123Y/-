import { init } from '../app.js';
import { requireUser } from '../auth.js';
import { api } from '../api.js';
import { $,h,heading,field,button,toast,modal,confirmAction } from '../ui.js';
import { bindValidation,formError,passwordMeter } from '../validators.js';
await init();const user=await requireUser();
if(user){
 const avatar=user.avatar_url?h('img',{class:'profile-avatar',src:user.avatar_url,alt:'Твой аватар'}):h('div',{class:'profile-avatar','aria-label':'Аватар'},user.username.slice(0,1).toUpperCase());
 const file=h('input',{type:'file',accept:'image/jpeg,image/png,image/webp',id:'avatar-file',hidden:true});
 const avatarArea=h('div',{class:'row'},avatar,h('div',{class:'stack'},button('Обновить фото',()=>file.click(),'small'),h('small',{class:'muted'},'JPG, PNG или WebP · до 2 МБ')),file);
 const goal=h('fieldset',{class:'filter-group full'},h('legend',{},'Твоя цель'),h('div',{class:'row'},[['muscle','Набрать массу'],['fatloss','Снизить вес'],['endurance','Выносливость'],['strength','Сила']].map(([value,label])=>h('label',{class:'check-chip'},h('input',{type:'radio',name:'goal',value,checked:user.goal===value}),h('span',{},label)))));
 const form=h('form',{class:'stack'},h('h3',{},'Познакомимся поближе'),avatarArea,h('div',{class:'form-grid'},field('Как тебя зовут?','username',{value:user.username,required:true,minlength:3,maxlength:60}),field('Email','email',{type:'email',value:user.email,readonly:true}),h('small',{class:'muted full'},'Для смены email напишите администратору.'),goal,field('Вес, кг','body_weight',{type:'number',value:user.body_weight||'',min:20,max:500,step:'.01'}),field('Рост, см','height_cm',{type:'number',value:user.height_cm||'',min:80,max:250,step:'.01'}),field('Год рождения','birth_year',{type:'number',value:user.birth_year||'',min:1900,max:new Date().getFullYear()-10})),h('p',{class:'form-error',role:'alert'}),h('button',{type:'submit',class:'btn primary'},'Сохранить профиль ↗'));
 const passForm=h('form',{class:'stack'},h('h3',{},'Новый пароль'),field('Текущий пароль','current_password',{type:'password',required:true,autocomplete:'current-password'}),field('Новый пароль','new_password',{type:'password',required:true,minlength:8,maxlength:72,autocomplete:'new-password'}),h('div',{class:'password-meter',role:'status'}),field('Повтори новый пароль','confirm_password',{type:'password',required:true,minlength:8,autocomplete:'new-password'}),h('p',{class:'form-error',role:'alert'}),h('button',{type:'submit',class:'btn ghost'},'Сменить пароль'));
 const logout=button('Выйти из аккаунта',async()=>{try{await api('/auth/logout',{method:'POST'});location.href='/';}catch(error){toast(error.message,'error');}},'pink','logout');
 $('#main').replaceChildren(heading('Твой личный уголок','ПРОФИЛЬ'),h('div',{class:'two-col'},h('section',{class:'card'},form),h('div',{class:'stack'},h('section',{class:'card'},passForm),h('section',{class:'card stack'},h('h3',{},'До следующей тренировки'),h('p',{class:'muted'},'Все результаты останутся в твоём аккаунте.'),logout))));
 bindValidation(form);bindValidation(passForm);passwordMeter(passForm.elements.new_password,passForm.querySelector('.password-meter'));
 form.addEventListener('submit',async e=>{e.preventDefault();const submit=form.querySelector('[type=submit]');submit.disabled=true;try{await api('/profile',{method:'PUT',body:Object.fromEntries(new FormData(form))});toast('Профиль обновлён');}catch(error){formError(form,error);}finally{submit.disabled=false;}});
 passForm.addEventListener('submit',async e=>{e.preventDefault();const data=Object.fromEntries(new FormData(passForm));if(data.new_password!==data.confirm_password)return formError(passForm,{message:'Пароли не совпадают',fields:{confirm_password:'Повторите новый пароль точно'}});const submit=passForm.querySelector('[type=submit]');submit.disabled=true;try{await api('/profile/password',{method:'PUT',body:data});location.href='/login.html?next=/profile.html';}catch(error){formError(passForm,error);}finally{submit.disabled=false;}});
 file.addEventListener('change',async()=>{
  const selected=file.files[0];if(!selected)return;if(selected.size>2*1024*1024 || !['image/jpeg','image/png','image/webp'].includes(selected.type)){toast('Выберите JPG, PNG или WebP до 2 МБ','error');file.value='';return;}
  const url=URL.createObjectURL(selected),image=new Image();
  image.onload=()=>{
   const canvas=h('canvas',{width:512,height:512,class:'avatar-crop'}),ctx=canvas.getContext('2d');let zoom=1;
   const slider=h('input',{type:'range',min:1,max:3,step:.01,value:1,'aria-label':'Масштаб аватара'});
   function draw(){const side=Math.min(image.width,image.height)/zoom;ctx.drawImage(image,(image.width-side)/2,(image.height-side)/2,side,side,0,0,512,512);}draw();slider.addEventListener('input',()=>{zoom=Number(slider.value);draw();});
   const save=button('Сохранить фото',()=>{save.disabled=true;canvas.toBlob(async blob=>{try{const data=new FormData();data.append('avatar',blob,'avatar.webp');const result=await api('/profile/avatar',{method:'POST',body:data});const replacement=h('img',{class:'profile-avatar',src:result.avatar_url,alt:'Твой аватар'});avatarArea.querySelector('.profile-avatar').replaceWith(replacement);d.close();toast('Фото обновлено');}catch(error){toast(error.message,'error');}finally{save.disabled=false;}},'image/webp',.9);},'sticker');
   const d=modal('Твой новый аватар',h('div',{class:'stack'},canvas,h('p',{class:'muted'},'Фото обрезается по центру. Настрой масштаб.'),slider,save));d.addEventListener('close',()=>URL.revokeObjectURL(url));file.value='';
  };image.onerror=()=>{URL.revokeObjectURL(url);toast('Изображение повреждено','error');};image.src=url;
 });
}
