import { toast } from './ui.js';
export function clearErrors(form) {form.querySelectorAll('[aria-invalid]').forEach(n=>n.removeAttribute('aria-invalid'));form.querySelectorAll('.field-error,.form-error').forEach(n=>n.textContent='');}
export function formError(form,error) {
 clearErrors(form);
 for(const [name,message] of Object.entries(error.fields||{})) {
  const input=Array.from(form.elements).find(x=>x.name===name);if(!input) continue;
  input.setAttribute('aria-invalid','true');const note=input.closest('.field')?.querySelector('.field-error');if(note) note.textContent=message;
 }
 let general=form.querySelector('.form-error');if(!general){general=document.createElement('p');general.className='form-error';general.setAttribute('role','alert');form.append(general);}general.textContent=error.message;
 form.querySelector('[aria-invalid=true]')?.focus();toast(error.message,'error');
}
export function bindValidation(form) {
 form.addEventListener('focusout',event=>{const input=event.target;if(!input.validity || !input.name) return;const message=input.validity.valid?'':input.validity.valueMissing?'Заполните это поле':input.validity.typeMismatch?'Проверьте формат':input.validity.tooShort?'Недостаточно символов':'Проверьте значение';input.setAttribute('aria-invalid',message?'true':'false');const note=input.closest('.field')?.querySelector('.field-error');if(note) note.textContent=message;});
}
export function passwordMeter(input,host) {const parts=Array.from({length:3},()=>{const n=document.createElement('span');host.append(n);return n;});input.addEventListener('input',()=>{const score=Number(input.value.length>=8)+Number(/[a-zа-яё]/i.test(input.value)&&/\d/.test(input.value))+Number(input.value.length>=12);parts.forEach((p,i)=>p.classList.toggle('on',i<score));host.setAttribute('aria-label','Надёжность пароля: '+['слабая','слабая','средняя','хорошая'][score]);});}
