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
  $('#cover').alt = titleOf(item);
  $('#slideName').textContent = titleOf(item);
}

$('.slider .next').onclick = () => showSlide(1);
$('.slider .prev').onclick = () => showSlide(-1);

function markFavorite(button, item) {
  const saved = favorites.has(item.id);
  const title = saved ? t('removeFavorite') : t('addFavorite');
  button.setAttribute('aria-pressed', saved);
  button.setAttribute('aria-label', title + ' — ' + titleOf(item));
  button.title = title;
  if (button.querySelector('span')) button.querySelector('span').textContent = title;
  button.onclick = () => {
    if (saved) favorites.delete(item.id);
    else favorites.add(item.id);
    try {
      localStorage.setItem('stone-story-favorites', JSON.stringify([...favorites]));
    } catch {
      message('temporary');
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
    normalize(titleOf(item)).includes(word)
  );
  $('#galleryTitle').textContent = inFavorites() ? t('favorites') : t('gallery');
  for (const link of document.querySelectorAll('nav a')) {
    if (link.hash === (location.hash || '#home')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  for (const button of $('#categories').children) {
    button.setAttribute('aria-pressed', button.value === category);
  }

  $('#empty').hidden = visible.length > 0;
  $('#empty p').textContent = inFavorites() && !favorites.size
    ? t('noFavorites')
    : t('noResults');
  const cards = document.createDocumentFragment();
  for (const item of visible) {
    const card = $('#card').content.firstElementChild.cloneNode(true);
    card.querySelector('.edit').textContent = t('edit');
    card.id = 'photo-' + item.id;
    const image = card.querySelector('img');
    image.src = item.image.startsWith('images/') ? item.image.replace('.webp','-small.webp') : item.image;
    card.querySelector('strong').textContent = titleOf(item);
    card.querySelector('span').textContent = categoryName(item.category);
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
  $('.picture img').alt = titleOf(item);
  $('#viewer small').textContent = categoryName(item.category);
  $('#stoneName').textContent = titleOf(item);
  const details = item.translations?.[language] || item;
  $('.place').hidden = !details.place;
  $('.place span').textContent = details.place || '';
  $('#description').textContent = details.description;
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
  $('#full img').alt = titleOf(current);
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
  button.value = label;
  button.onclick = () => {
    category = label;
    render();
  };
  $('#categories').append(button);
  if (label) editForm.elements.category.add(new Option(label, label));
}

function categoryName(label) {
  return t(folders[categories.indexOf(label)] || 'all');
}

function changeLanguage() {
  translatePage();
  for (const button of $('#categories').children) button.textContent = categoryName(button.value);
  for (const option of editForm.elements.category.options) option.textContent = categoryName(option.value);
  $('#account span').textContent = editing ? t('signOut') : t('signIn');
  if ($('#notice').dataset.key) message($('#notice').dataset.key);
  showSlide(0);
  render();
}

$('#language').onchange = event => {
  language = event.target.value;
  try {
    localStorage.setItem('stone-story-language', language);
  } catch {
    // Выбор остаётся доступен на открытой странице.
  }
  changeLanguage();
};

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

function message(key) {
  $('#notice').dataset.key = key;
  const text = t(key);
  $('#notice').textContent = text;
  $('#notice').hidden = !text;
}

function setEditing(value) {
  editing = value;
  $('#account span').textContent = value ? t('signOut') : t('signIn');
  $('#admin').hidden = !value;
  render();
}

$('#account').onclick = async () => {
  if (editing) {
    setEditing(false);
    try { await store.logout(); } catch { message('logoutError'); }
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
    error.textContent = t(Object.hasOwn(translations, reason.message) ? reason.message : 'retry');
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
  $('#editTitle').textContent = item ? t('editWork') : t('newWork');
  const fields = editForm.elements;
  const details = item?.translations?.[language] || item;
  fields.title.value = item ? titleOf(item) : '';
  fields.description.value = details?.description || '';
  fields.place.value = details?.place || '';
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
  if (file.size > 20000000) throw new Error('tooLarge');
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error('wrongFormat');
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
    throw new Error('imageError');
  }
  return blob;
}

editForm.onsubmit = event => {
  event.preventDefault();
  submit(editForm, async () => {
    const fields = editForm.elements;
    const details = {
      name: fields.title.value.trim(),
      place: fields.place.value.trim(),
      description: fields.description.value.trim()
    };
    const item = {
      ...editingItem,
      id: editingItem?.id || crypto.randomUUID(),
      image: editingItem?.image,
      category: fields.category.value
    };
    if (!editingItem || language === 'ru') Object.assign(item, details);
    if (language !== 'ru') {
      item.translations = { ...item.translations, [language]: details };
    }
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
  changeLanguage();
  try {
    collection = await store.read();
    showSlide(0);
  } catch {
    message('loadError');
  }
  navigate();
}
init();
