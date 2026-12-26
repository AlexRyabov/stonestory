const languages = ['ru', 'de', 'en'];
let language = 'ru';
try {
  const saved = localStorage.getItem('stone-story-language');
  if (languages.includes(saved)) language = saved;
} catch {
  // При отключённом хранилище выбор действует в текущей вкладке.
}

const translations = {
  language: ["Язык","Sprache","Language"],
  siteTitle: ["Stone Story — Картины из морской гальки","Stone Story — Bilder aus Strandsteinen","Stone Story — Pebble Art"],
  menu: ["Основное меню","Hauptmenü","Main menu"],
  home: ["Главная","Startseite","Home"],
  gallery: ["Галерея","Galerie","Gallery"],
  favorites: ["Избранное","Favoriten","Favorites"],
  signIn: ["Войти","Anmelden","Sign in"],
  signOut: ["Выйти","Abmelden","Sign out"],
  featured: ["Избранные композиции","Ausgewählte Werke","Featured works"],
  eyebrow: ["Галерея из морской гальки","Kunst aus Strandsteinen","Seaside pebble art"],
  headline: ["Истории из камней","Steingeschichten","Stories in Stone"],
  intro: ["Камушки, ракушки и веточки с морского берега превращаются в героев маленьких историй.","Kiesel, Muscheln und Zweige vom Strand werden zu Figuren in kleinen Geschichten.","Pebbles, shells and twigs from the shore become characters in little stories."],
  viewGallery: ["Смотреть галерею","Zur Galerie","Explore the gallery"],
  previousSlide: ["Предыдущий слайд","Vorherige Folie","Previous slide"],
  nextSlide: ["Следующий слайд","Nächste Folie","Next slide"],
  galleries: ["Галереи","Galerien","Galleries"],
  search: ["Поиск работ","Werke suchen","Search works"],
  addWork: ["Добавить работу","Werk hinzufügen","Add a work"],
  editorMode: ["Режим редактора","Bearbeitungsmodus","Editor mode"],
  showAll: ["Показать все работы","Alle Werke anzeigen","Show all works"],
  top: ["Наверх ↑","Nach oben ↑","Back to top ↑"],
  addFavorite: ["В избранное","Zu Favoriten hinzufügen","Add to favorites"],
  removeFavorite: ["Убрать из избранного","Aus Favoriten entfernen","Remove from favorites"],
  edit: ["Изменить","Bearbeiten","Edit"],
  close: ["Закрыть","Schließen","Close"],
  zoom: ["Увеличить фотографию","Foto vergrößern","Enlarge photo"],
  previous: ["Предыдущая работа","Vorheriges Werk","Previous work"],
  next: ["Следующая работа","Nächstes Werk","Next work"],
  full: ["Фотография во весь экран","Foto im Vollbildmodus","Full-screen photo"],
  loginTitle: ["Вход для редактора","Redaktionszugang","Editor sign-in"],
  username: ["Логин","Benutzername","Username"],
  password: ["Пароль","Passwort","Password"],
  setup: ["Для входа запустите start.cmd в папке сайта и откройте http://127.0.0.1:4173. Логин и пароль появятся в окне запуска.","Starten Sie start.cmd im Website-Ordner und öffnen Sie http://127.0.0.1:4173. Benutzername und Passwort erscheinen im Startfenster.","Run start.cmd in the site folder and open http://127.0.0.1:4173. The launch window shows the username and password."],
  preview: ["Предпросмотр","Vorschau","Preview"],
  photo: ["Фотография","Foto","Photo"],
  rotate: ["Повернуть на 90°","Um 90° drehen","Rotate 90°"],
  title: ["Название","Titel","Title"],
  category: ["Категория","Kategorie","Category"],
  place: ["Место съёмки","Aufnahmeort","Photo location"],
  description: ["Описание","Beschreibung","Description"],
  save: ["Сохранить","Speichern","Save"],
  all: ["Все работы","Alle Werke","All works"],
  animals: ["Животные","Tiere","Animals"],
  stories: ["Люди и истории","Menschen und Geschichten","People and Stories"],
  nature: ["Узоры и природа","Muster und Natur","Patterns and Nature"],
  noFavorites: ["Нажмите на сердечко у фотографии, чтобы сохранить её здесь.","Klicken Sie auf das Herz auf einem Foto, um es hier zu speichern.","Tap the heart on a photo to save it here."],
  noResults: ["В этой галерее ничего не найдено.","Keine passenden Werke gefunden.","No matching works found."],
  temporary: ["Избранное доступно только до закрытия страницы.","Ihre Favoriten bleiben nur bis zum Schließen der Seite erhalten.","Favorites will only last until you close this page."],
  logoutError: ["Сессия на сервере завершится по истечении срока действия.","Die Sitzung auf dem Server endet automatisch nach Ablauf der Sitzungsdauer.","Your server session will end when it expires."],
  editWork: ["Изменить работу","Werk bearbeiten","Edit work"],
  newWork: ["Новая работа","Neues Werk","New work"],
  tooLarge: ["Выберите фото размером до 20 МБ.","Wählen Sie ein Foto mit höchstens 20 MB.","Choose a photo up to 20 MB."],
  wrongFormat: ["Выберите изображение в формате JPG, PNG или WebP.","Wählen Sie ein Bild im Format JPG, PNG oder WebP.","Choose a JPG, PNG or WebP image."],
  imageError: ["Не удалось подготовить фото. Попробуйте уменьшить его размер или обновить браузер.","Das Foto konnte nicht verarbeitet werden. Verkleinern Sie es oder aktualisieren Sie Ihren Browser.","Could not process the photo. Try a smaller image or update your browser."],
  loadError: ["Не удалось загрузить правки. Показана исходная коллекция. Обновите страницу для повторной попытки.","Änderungen konnten nicht geladen werden. Die ursprüngliche Sammlung wird angezeigt. Laden Sie die Seite erneut.","Could not load edits. Showing the original collection. Reload the page to try again."],
  accessError: ["Проверьте логин, пароль и права редактора. Если сессия истекла, войдите снова.","Prüfen Sie Ihre Anmeldedaten und Bearbeitungsrechte. Melden Sie sich erneut an, wenn die Sitzung abgelaufen ist.","Check your username, password and editing permissions. If your session expired, sign in again."],
  conflict: ["Галерея изменилась. Обновите страницу и повторите правку.","Die Galerie wurde geändert. Laden Sie die Seite neu und wiederholen Sie die Änderung.","The gallery has changed. Reload the page and try your edit again."],
  serverError: ["Ошибка сервера. Проверьте подключение и настройки проекта.","Serverfehler. Prüfen Sie Ihre Verbindung und die Projekteinstellungen.","Server error. Check your connection and project settings."],
  localError: ["Ошибка чтения локальной галереи","Die lokale Galerie konnte nicht geladen werden.","Could not load the local gallery."],
  emailError: ["Проверьте адрес электронной почты и пароль.","Prüfen Sie Ihre E-Mail-Adresse und Ihr Passwort.","Check your email and password."],
  noRights: ["У этой учётной записи нет прав редактора.","Dieses Konto hat keine Bearbeitungsrechte.","This account does not have editing permissions."],
  retry: ["Не удалось выполнить запрос. Проверьте подключение и повторите попытку.","Anfrage fehlgeschlagen. Prüfen Sie die Verbindung und versuchen Sie es erneut.","Request failed. Check your connection and try again."],
};

function t(key) {
  return translations[key][languages.indexOf(language)];
}

function titleOf(item) {
  const titles = originalTitles.get(item.id);
  return item.translations?.[language]?.name ||
    (titles && item.name === titles.ru ? titles[language] : item.name);
}

function translatePage() {
  document.documentElement.lang = language;
  document.querySelector('#language').value = language;
  for (const element of document.querySelectorAll('[data-text]')) {
    element.textContent = t(element.dataset.text);
  }
  for (const element of document.querySelectorAll('[data-label]')) {
    element.setAttribute('aria-label', t(element.dataset.label));
  }
  document.querySelector('#preview').alt = t('preview');
  document.querySelector('#query').placeholder = t('search');
}
