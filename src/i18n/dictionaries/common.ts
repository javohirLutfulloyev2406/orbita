/** Shared across nearly every page: nav labels, the shared enum labels
 * (category/priority/status/mood/inbox type), common action verbs, and the
 * date-formatting vocabulary consumed directly by src/utils/date.ts (kept
 * here, not split out, since date.ts is a plain util module with no React
 * dependency and needs these strings before any component renders). */
export const common = {
  en: {
    nav: {
      dashboard: 'Dashboard', plan: 'Plan', act: 'Act', track: 'Track', reflect: 'Reflect',
      planning: 'Planning', goals: 'Goals', allTasks: 'All tasks',
      myDay: 'My Day', activities: 'Activities', inbox: 'Inbox',
      habits: 'Habits', analytics: 'Analytics', journal: 'Journal', settings: 'Settings',
    },
    categories: {
      work: 'Work', study: 'Study', development: 'Development', health: 'Health',
      finance: 'Finance', family: 'Family', social: 'Social', personal: 'Personal',
      interests: 'Interests', other: 'Other',
    },
    priorities: { HIGH: 'High', MEDIUM: 'Medium', LOW: 'Low' },
    timeBlocks: {
      MORNING: { label: 'Morning', hint: 'Before 12:00' },
      AFTERNOON: { label: 'Afternoon', hint: '12:00–18:00' },
      EVENING: { label: 'Evening', hint: 'After 18:00' },
      ANYTIME: { label: 'Anytime', hint: 'Flexible' },
    },
    taskStatus: {
      PENDING: 'To do', IN_PROGRESS: 'In progress', COMPLETED: 'Completed',
      CANCELLED: 'Cancelled', DEFERRED: 'Deferred', ARCHIVED: 'Archived',
    },
    goalStatus: {
      NOT_STARTED: 'Not started', IN_PROGRESS: 'In progress', COMPLETED: 'Completed',
      ON_HOLD: 'On hold', CANCELLED: 'Cancelled',
    },
    moods: { great: 'Great', good: 'Good', okay: 'Okay', low: 'Low', rough: 'Rough' },
    inboxTypes: {
      TASK_IDEA: 'Task idea', THOUGHT: 'Thought', IDEA: 'Idea',
      REMINDER: 'To remember', PROJECT: 'Future project',
    },
    actions: {
      save: 'Save', cancel: 'Cancel', delete: 'Delete', edit: 'Edit', add: 'Add',
      close: 'Close', confirm: 'Confirm', back: 'Back', next: 'Next', done: 'Done',
      create: 'Create', remove: 'Remove', search: 'Search', clear: 'Clear',
      export: 'Export', import: 'Import', reset: 'Reset', loading: 'Loading…', dismiss: 'Dismiss',
    },
    notFound: { message: 'This page doesn’t exist.', backToDashboard: 'Go to Dashboard' },
    date: {
      weekdayShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      weekdayLong: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      monthsShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      today: 'Today', tomorrow: 'Tomorrow', yesterday: 'Yesterday',
      minuteUnit: 'min', hourUnit: 'h', am: 'AM', pm: 'PM',
    },
  },
  ru: {
    nav: {
      dashboard: 'Главная', plan: 'Планирование', act: 'Действие', track: 'Отслеживание', reflect: 'Рефлексия',
      planning: 'Планы', goals: 'Цели', allTasks: 'Все задачи',
      myDay: 'Мой день', activities: 'Активности', inbox: 'Входящие',
      habits: 'Привычки', analytics: 'Аналитика', journal: 'Дневник', settings: 'Настройки',
    },
    categories: {
      work: 'Работа', study: 'Учёба', development: 'Развитие', health: 'Здоровье',
      finance: 'Финансы', family: 'Семья', social: 'Общение', personal: 'Личное',
      interests: 'Увлечения', other: 'Другое',
    },
    priorities: { HIGH: 'Высокий', MEDIUM: 'Средний', LOW: 'Низкий' },
    timeBlocks: {
      MORNING: { label: 'Утро', hint: 'До 12:00' },
      AFTERNOON: { label: 'День', hint: '12:00–18:00' },
      EVENING: { label: 'Вечер', hint: 'После 18:00' },
      ANYTIME: { label: 'Любое время', hint: 'Гибко' },
    },
    taskStatus: {
      PENDING: 'К выполнению', IN_PROGRESS: 'В процессе', COMPLETED: 'Выполнено',
      CANCELLED: 'Отменено', DEFERRED: 'Отложено', ARCHIVED: 'В архиве',
    },
    goalStatus: {
      NOT_STARTED: 'Не начато', IN_PROGRESS: 'В процессе', COMPLETED: 'Завершено',
      ON_HOLD: 'Приостановлено', CANCELLED: 'Отменено',
    },
    moods: { great: 'Отлично', good: 'Хорошо', okay: 'Нормально', low: 'Плохо', rough: 'Тяжело' },
    inboxTypes: {
      TASK_IDEA: 'Идея задачи', THOUGHT: 'Мысль', IDEA: 'Идея',
      REMINDER: 'Напоминание', PROJECT: 'Будущий проект',
    },
    actions: {
      save: 'Сохранить', cancel: 'Отмена', delete: 'Удалить', edit: 'Изменить', add: 'Добавить',
      close: 'Закрыть', confirm: 'Подтвердить', back: 'Назад', next: 'Далее', done: 'Готово',
      create: 'Создать', remove: 'Убрать', search: 'Поиск', clear: 'Очистить',
      export: 'Экспорт', import: 'Импорт', reset: 'Сбросить', loading: 'Загрузка…', dismiss: 'Скрыть',
    },
    notFound: { message: 'Такой страницы не существует.', backToDashboard: 'На главную' },
    date: {
      weekdayShort: ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'],
      weekdayLong: ['Воскресенье', 'Понедельник', 'Вторник', 'Среда', 'Четверг', 'Пятница', 'Суббота'],
      months: ['Январь', 'Февраль', 'Март', 'Апрель', 'Май', 'Июнь', 'Июль', 'Август', 'Сентябрь', 'Октябрь', 'Ноябрь', 'Декабрь'],
      monthsShort: ['Янв', 'Фев', 'Мар', 'Апр', 'Май', 'Июн', 'Июл', 'Авг', 'Сен', 'Окт', 'Ноя', 'Дек'],
      today: 'Сегодня', tomorrow: 'Завтра', yesterday: 'Вчера',
      minuteUnit: 'мин', hourUnit: 'ч', am: 'ДП', pm: 'ПП',
    },
  },
};
