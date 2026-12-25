const $ = selector => document.querySelector(selector);
const gallery = $('#gallery');
const grid = $('#grid');
const query = $('#query');
const viewer = $('#viewer');
const login = $('#login');
const editor = $('#editor');
const editForm = $('#editor form');
const loginForm = $('#login form');
const favorites = new Set();
try {
  const ids = JSON.parse(localStorage.getItem('stone-story-favorites') || '[]');
  for (const id of ids) favorites.add(id);
} catch {
  // Просмотр доступен и в браузере с отключённым хранилищем.
}
const normalize = text => text.trim().toLowerCase().replaceAll('ё', 'е');

let collection = initialCollection;
let visible = [];
let category = '';
let current;
let slide = 0;
let editing = false;
let editingItem;
let previewUrl;
let rotation = 0;

function showSlide(step) {
  slide = (slide + step + covers.length) % covers.length;
  const item = collection.find(entry => entry.id === covers[slide]);
  $('#cover').src = item.image;
  $('#cover').alt = item.name;
  $('#slideName').textContent = item.name;
}

$('.slider .next').onclick = () => showSlide(1);
$('.slider .prev').onclick = () => showSlide(-1);

function markFavorite(button, item) {
  const saved = favorites.has(item.id);
  const title = saved ? 'Убрать из избранного' : 'В избранное';
  button.setAttribute('aria-pressed', saved);
  button.setAttribute('aria-label', title + ' — ' + item.name);
  button.title = title;
  if (button.querySelector('span')) button.querySelector('span').textContent = title;
  button.onclick = () => {
    if (saved) favorites.delete(item.id);
    else favorites.add(item.id);
    try {
      localStorage.setItem('stone-story-favorites', JSON.stringify([...favorites]));
    } catch {
      message('Избранное доступно только до закрытия страницы.');
    }
    if (viewer.open) markFavorite($('#viewer .favorite'), item);
    if (inFavorites() && !viewer.open) render();
    else {
      const card = document.getElementById('photo-' + item.id);
      if (card) markFavorite(card.querySelector('.favorite'), item);
    }
  };
}

function inFavorites() {
  return location.hash === '#favorites';
}

function render() {
  const word = normalize(query.value);
  visible = collection.filter(item =>
    (!category || item.category === category) &&
    (!inFavorites() || favorites.has(item.id)) &&
    normalize(item.name).includes(word)
  );
  $('#galleryTitle').textContent = inFavorites() ? 'Избранное' : 'Галерея';
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === (location.hash || '#home')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  for (const button of $('#categories').children) {
    button.setAttribute('aria-pressed', button.value === category);
  }

  $('#empty').hidden = visible.length > 0;
  $('#empty p').textContent = inFavorites() && !favorites.size
    ? 'Нажмите на сердечко у фотографии, чтобы сохранить её здесь.'
    : 'В этой галерее ничего не найдено.';
  const cards = document.createDocumentFragment();
  for (const item of visible) {
    const card = $('#card').content.firstElementChild.cloneNode(true);
    card.id = 'photo-' + item.id;
    const image = card.querySelector('img');
    image.src = item.image.startsWith('images/') ? item.image.replace('.webp','-small.webp') : item.image;
    card.querySelector('strong').textContent = item.name;
    card.querySelector('span').textContent = item.category;
    card.querySelector('.open').onclick = () => showPhoto(item);
    markFavorite(card.querySelector('.favorite'), item);
    const edit = card.querySelector('.edit');
    edit.hidden = !editing;
    edit.onclick = () => editPhoto(item);
    cards.append(card);
  }
  grid.replaceChildren(cards);
}

function showPhoto(item) {
  current = item;
  $('.picture img').src = item.image;
  $('.picture img').alt = item.name;
  $('#viewer small').textContent = item.category;
  $('#stoneName').textContent = item.name;
  $('.place').hidden = !item.place;
  $('.place span').textContent = item.place || '';
  $('#description').textContent = item.description;
  $('#viewer .edit').hidden = !editing;
  markFavorite($('#viewer .favorite'), item);
  for (const button of document.querySelectorAll('.picture .round')) button.hidden = visible.length < 2;
  if (!viewer.open) viewer.showModal();
  viewer.scrollTop = 0;
}

function move(step) {
  const index = visible.indexOf(current);
  showPhoto(visible[(index + step + visible.length) % visible.length]);
}

$('.zoom').onclick = () => {
  $('#full img').src = current.image;
  $('#full img').alt = current.name;
  $('#full').showModal();
};

let touch;
$('.picture').ontouchstart = event => { touch = event.touches[0]; };
$('.picture').ontouchend = event => {
  if (!touch || visible.length < 2) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touch.clientX;
  if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(end.clientY - touch.clientY)) {
    event.preventDefault();
    move(dx < 0 ? 1 : -1);
  }
  touch = null;
};

$('.picture .prev').onclick = () => move(-1);
$('.picture .next').onclick = () => move(1);
viewer.onkeydown = event => {
  if (event.key === 'ArrowLeft') move(-1);
  if (event.key === 'ArrowRight') move(1);
};
viewer.onclose = () => { if (inFavorites()) render(); };

for (const dialog of document.querySelectorAll('dialog')) {
  dialog.querySelector('.close').onclick = () => dialog.close();
  dialog.onclick = event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  };
}

for (const label of ['', ...categories]) {
  const button = document.createElement('button');
  button.textContent = label || 'Все работы';
  button.value = label;
  button.onclick = () => {
    category = label;
    render();
  };
  $('#categories').append(button);
  if (label) editForm.elements.category.add(new Option(label));
}

function resetFilters() {
  category = '';
  query.value = '';
  render();
}

function navigate() {
  resetFilters();
  if (location.hash) (location.hash === '#home' ? document.body : gallery).scrollIntoView();
}
window.addEventListener('hashchange', navigate);
query.oninput = render;
$('#empty button').onclick = () => {
  resetFilters();
  location.hash = 'gallery';
};
for (const link of document.querySelectorAll('a[href="#gallery"], a[href="#home"]')) {
  link.onclick = () => { if (link.hash === location.hash) resetFilters(); };
}

function message(text) {
  $('#notice').textContent = text;
  $('#notice').hidden = !text;
}

function setEditing(value) {
  editing = value;
  $('#account span').textContent = value ? 'Выйти' : 'Войти';
  $('#admin').hidden = !value;
  render();
}

$('#account').onclick = async () => {
  if (editing) {
    setEditing(false);
    try { await store.logout(); } catch { message('Сессия на сервере завершится по истечении срока действия.'); }
    return;
  }
  loginForm.hidden = !store.enabled;
  $('#setup').hidden = store.enabled;
  loginForm.reset();
  $('#login [role=alert]').textContent = '';
  login.showModal();
  if (store.enabled) loginForm.elements.login.focus();
};

async function submit(form, action) {
  const button = form.querySelector('.primary');
  const error = form.querySelector('[role=alert]');
  error.textContent = '';
  const dialog = form.closest('dialog');
  dialog.oncancel = event => event.preventDefault();
  dialog.querySelector('.close').disabled = button.disabled = true;
  try {
    await action();
    dialog.close();
  } catch (reason) {
    error.textContent = reason.message;
  } finally {
    dialog.oncancel = null;
    dialog.querySelector('.close').disabled = button.disabled = false;
  }
}

loginForm.onsubmit = event => {
  event.preventDefault();
  const inputs = loginForm.elements;
  submit(loginForm, async () => {
    await store.login(inputs.login.value.trim(), inputs.password.value);
    loginForm.reset();
    setEditing(true);
    location.hash = 'gallery';
  });
};

function editPhoto(item) {
  editingItem = item;
  resetRotation(!item);
  editForm.reset();
  $('#editor [role=alert]').textContent = '';
  $('#editTitle').textContent = item ? 'Изменить работу' : 'Новая работа';
  const fields = editForm.elements;
  fields.title.value = item?.name || '';
  fields.description.value = item?.description || '';
  fields.place.value = item?.place || '';
  fields.category.value = item?.category || category || categories[0];
  fields.photo.required = !item;
  $('#preview').hidden = !item;
  $('#preview').src = item?.image || 'logo.svg';
  editor.showModal();
  editor.scrollTop = 0;
}

$('#add').onclick = () => editPhoto();
$('#viewer .edit').onclick = () => {
  viewer.close();
  editPhoto(current);
};
editor.onclose = () => URL.revokeObjectURL(previewUrl);
function resetRotation(empty) {
  rotation = 0;
  $('#preview').style.transform = '';
  $('#rotate').hidden = empty;
}
$('#rotate').onclick = () => {
  rotation = (rotation + 90) % 360;
  $('#preview').style.transform = 'rotate(' + rotation + 'deg) scale(' + (rotation % 180 ? .52 : 1) + ')';
};
editForm.elements.photo.onchange = event => {
  URL.revokeObjectURL(previewUrl);
  const file = event.target.files[0];
  resetRotation(!file && !editingItem);
  previewUrl = file && URL.createObjectURL(file);
  $('#preview').hidden = !file && !editingItem;
  $('#preview').src = previewUrl || editingItem?.image || 'logo.svg';
};

async function resizePhoto(file) {
  if (file.size > 20000000) throw new Error('Выберите фото размером до 20 МБ.');
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('Выберите изображение в формате JPG, PNG или WebP.');
  });
  const canvas = document.createElement('canvas');
  const ratio = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * ratio));
  const height = Math.max(1, Math.round(bitmap.height * ratio));
  canvas.width = rotation % 180 ? height : width;
  canvas.height = rotation % 180 ? width : height;
  const context = canvas.getContext('2d');
  context.translate(canvas.width / 2, canvas.height / 2);
  context.rotate(rotation * Math.PI / 180);
  context.drawImage(bitmap, -width / 2, -height / 2, width, height);
  bitmap.close();
  const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/webp', .88));
  if (!blob || blob.size > 5000000 || blob.type !== 'image/webp') {
    throw new Error('Не удалось подготовить фото. Попробуйте уменьшить его размер или обновить браузер.');
  }
  return blob;
}

editForm.onsubmit = event => {
  event.preventDefault();
  submit(editForm, async () => {
    const fields = editForm.elements;
    const item = {
      id: editingItem?.id || crypto.randomUUID(),
      image: editingItem?.image,
      name: fields.title.value.trim(),
      category: fields.category.value,
      place: fields.place.value.trim(),
      description: fields.description.value.trim()
    };
    const next = editingItem ? collection.map(row => row === editingItem ? item : row) : [item, ...collection];
    let file = fields.photo.files[0];
    if (rotation && !file) file = await (await fetch(item.image)).blob();
    const photo = file && await resizePhoto(file);
    await store.save(next, item, photo);
    collection = next;
    showSlide(0);
    resetFilters();
    if (inFavorites()) location.hash = 'gallery';
    document.getElementById('photo-' + item.id)?.scrollIntoView({ block: 'nearest' });
  });
};

async function init() {
  try {
    collection = await store.read();
    showSlide(0);
  } catch {
    message('Не удалось загрузить правки. Показана исходная коллекция. Обновите страницу для повторной попытки.');
  }
  navigate();
}
init();
