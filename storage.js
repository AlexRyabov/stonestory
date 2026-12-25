// Для публикации укажите URL и публичный ключ проекта из Supabase.
const projectUrl = '';
const publishableKey = '';

const store = (() => {
  const local = !projectUrl && ['127.0.0.1', 'localhost'].includes(location.hostname);
  let token = '';
  let version = 0;
  let enabled = false;

  async function request(path, method = 'GET', body, extraHeaders = {}) {
    const headers = { ...extraHeaders };
    if (projectUrl) headers.apikey = publishableKey;
    if (token) headers.Authorization = 'Bearer ' + token;
    if (body && !(body instanceof Blob)) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(body);
    }
    const result = await fetch(projectUrl + path, { method, headers, body, cache: 'no-store' });
    if (result.status === 401 || result.status === 403) {
      throw new Error('Проверьте логин, пароль и права редактора. Если сессия истекла, войдите снова.');
    }
    if (result.status === 409) throw new Error('Галерея изменилась. Обновите страницу и повторите правку.');
    if (!result.ok) throw new Error('Ошибка сервера. Проверьте подключение и настройки проекта.');
    if (result.status !== 204) return result.json();
  }

  async function read() {
    if (!projectUrl && !local) return savedGallery.stones ?? initialCollection;
    let data;
    if (local) {
      const result = await fetch('./api/gallery', { cache: 'no-store' });
      if (result.status === 404 || !result.headers.get('content-type')?.includes('application/json')) {
        return savedGallery.stones ?? initialCollection;
      }
      if (!result.ok) throw new Error('Ошибка чтения локальной галереи');
      data = await result.json();
    } else {
      [data] = await request('/rest/v1/gallery?id=eq.1&select=stones,version');
    }
    version = data.version;
    enabled = true;
    return data.stones ?? initialCollection;
  }

  async function login(login, password) {
    if (local) {
      token = (await request('./api/login', 'POST', { login, password })).token;
      return;
    }
    const session = await request('/auth/v1/token?grant_type=password', 'POST', { email: login, password })
      .catch(error => {
        if (error instanceof TypeError) throw error;
        throw new Error('Проверьте адрес электронной почты и пароль.');
      });
    token = session.access_token;
    try {
      const editors = await request('/rest/v1/editors?select=id');
      if (!editors.length) throw new Error('У этой учётной записи нет прав редактора.');
    } catch (error) {
      token = '';
      throw error;
    }
  }

  async function logout() {
    if (token) {
      const path = local ? './api/logout' : '/auth/v1/logout?scope=local';
      const pending = request(path, 'POST');
      token = '';
      await pending;
    }
  }

  async function save(stones, stone, photo) {
    if (photo) {
      if (local) {
        stone.image = (await request('./api/image', 'POST', photo)).image;
      } else {
        const path = 'stones/' + crypto.randomUUID() + '.webp';
        await request('/storage/v1/object/' + path, 'POST', photo);
        stone.image = projectUrl + '/storage/v1/object/public/' + path;
      }
    }
    const updated = { version: version + 1, stones };
    if (local) {
      await request('./api/gallery', 'PUT', updated);
    } else {
      const rows = await request('/rest/v1/gallery?id=eq.1&version=eq.' + version, 'PATCH', updated,
        { Prefer: 'return=representation' });
      if (!rows.length) throw new Error('Галерея изменилась. Обновите страницу и повторите правку.');
    }
    version = updated.version;
  }

  return { read, login, logout, save, get enabled() { return enabled; } };
})();
