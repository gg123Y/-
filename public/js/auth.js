import { api } from './api.js';
export let user=null;
export async function currentUser(){try{user=await api('/auth/me');}catch(error){if(error.status!==401) console.warn(error.message);user=null;}return user;}
export async function requireUser(admin=false){if(!user) await currentUser();if(!user){location.href='/login.html?next='+encodeURIComponent(location.pathname+location.search);return null;}if(admin && user.role!=='admin'){location.href='/403.html';return null;}return user;}
export function safeNext(value){try{const u=new URL(value||'/diary.html',location.origin);return u.origin===location.origin && !u.pathname.startsWith('//')?u.pathname+u.search:'/diary.html';}catch{return '/diary.html';}}
