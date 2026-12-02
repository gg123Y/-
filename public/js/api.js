let refreshing;
function csrfToken(){return document.cookie.split('; ').find(x=>x.startsWith('csrf_token='))?.split('=')[1]||'';}
export async function api(path,options={},retry=true) {
 const headers={...options.headers};
 if(options.body && !(options.body instanceof FormData)) headers['Content-Type']='application/json';
 if(options.method && options.method!=='GET') headers['X-CSRF-Token']=csrfToken();
 let response;
 try{response=await fetch('/api'+path,{...options,headers,credentials:'same-origin',body:options.body && !(options.body instanceof FormData)?JSON.stringify(options.body):options.body});}
 catch{throw new Error('Нет связи с сервером. Проверьте подключение.');}
 if(response.status===401 && retry && !['/auth/login','/auth/register','/auth/refresh','/auth/logout'].includes(path)) {
  if(!refreshing) refreshing=api('/auth/refresh',{method:'POST'},false).finally(()=>refreshing=null);
  try{await refreshing;}catch{const error=new Error('Войдите в аккаунт');error.status=401;throw error;}
  return api(path,options,false);
 }
 const data=await response.json().catch(()=>({error:{message:'Не удалось прочитать ответ сервера'}}));
 if(!response.ok){const error=new Error(data.error?.message||'Ошибка запроса');error.status=response.status;error.fields=data.error?.fields;throw error;}
 return data;
}
