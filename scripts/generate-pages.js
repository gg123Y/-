import fs from 'node:fs/promises';
const pages={
 'exercises':['Упражнения','Каталог упражнений с видео и фильтрами'],
 'exercise':['Техника упражнения','Видео, техника выполнения и история подходов'],
 'diary':['Дневник тренировок','Ваши тренировки, подходы и новые достижения'],
 'progress':['Мой прогресс','Объём тренировок, динамика и личные рекорды'],
 'profile':['Мой профиль','Настройки профиля HappyFit'],
 'login':['Вход','Войдите в HappyFit'], 'register':['Регистрация','Присоединяйтесь к HappyFit'],
 'admin/index':['Пульт управления','Панель администратора HappyFit'],
 'admin/exercises':['Упражнения · Админ','Управление каталогом HappyFit'],
 'admin/users':['Пользователи · Админ','Управление пользователями HappyFit'],
 'admin/dictionaries':['Справочники · Админ','Мышцы и оборудование HappyFit'],
 '404':['404 — потерялись?','Страница не найдена'], '403':['403 — только для своих','Недостаточно прав'], '500':['500 — небольшой перерыв','Ошибка сервера']
};
for(const [name,[title,description]] of Object.entries(pages)) {
 const module=name.startsWith('admin/')?'admin':/^\d/.test(name)?'error':name==='login'||name==='register'?'login':name;
 const html=`<!doctype html>\n<html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="description" content="${description}"><meta name="theme-color" content="#C6FF3D"><title>${title} — HappyFit</title><link rel="icon" href="/assets/favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="/css/base.css"><script type="module" src="/js/pages/${module}.js"></script></head><body data-page="${name}"><a class="skip" href="#main">К содержимому</a><header id="site-header" class="site-header"></header><main id="main" class="wrap page" tabindex="-1"><div class="skeleton" aria-label="Загружаем страницу"></div></main><noscript>Для работы HappyFit включите JavaScript в браузере.</noscript><footer id="site-footer" class="site-footer"></footer></body></html>\n`;
 await fs.mkdir('public/'+name.split('/').slice(0,-1).join('/'),{recursive:true});
 await fs.writeFile('public/'+name+'.html',html);
}
console.log('HTML-страницы готовы');
