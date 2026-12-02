const noticeStatus = document.getElementById('noticeStatus');
const newsStatus = document.getElementById('newsStatus');
const postStatus = document.getElementById('postStatus');

function showStatus(element, state, message) {
  element.dataset.state = state;
  element.textContent = message;
}

function request(url, options = {}) {
  return fetch(url, { ...options, cache: 'no-store', signal: AbortSignal.timeout(10000) });
}

function errorMessage(error) {
  if (error.name === 'TimeoutError') return 'Хүсэлтийн хугацаа дууслаа.';
  if (error instanceof TypeError) return 'Сүлжээний холболтоо шалгана уу.';
  return error.message;
}

async function loadNotice(url) {
  const buttons = [document.getElementById('loadNotice'), document.getElementById('noticeError')];
  const content = document.getElementById('noticeContent');
  buttons.forEach(button => button.disabled = true);
  content.textContent = '';
  showStatus(noticeStatus, 'loading', 'Ачаалж байна...');
  try {
    const response = await request(url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const html = await response.text();
    if (!(response.headers.get('Content-Type') || '').includes('text/html')) {
      throw new Error('HTML мэдээлэл хүлээж байлаа.');
    }
    if (!html.trim()) {
      showStatus(noticeStatus, 'empty', 'Мэдээлэл байхгүй.');
    } else {
      // Зөвхөн өөрийн хянаж буй HTML файлыг оруулна.
      content.innerHTML = html;
      showStatus(noticeStatus, 'success', 'Мэдээлэл ачаалагдлаа.');
    }
  } catch (error) {
    showStatus(noticeStatus, 'error', 'Ачаалах боломжгүй: ' + errorMessage(error));
  } finally {
    buttons.forEach(button => button.disabled = false);
  }
}

async function loadNews(url) {
  const buttons = [document.getElementById('loadNews'), document.getElementById('loadEmpty'), document.getElementById('newsError')];
  const table = document.getElementById('newsTable');
  const rows = document.getElementById('newsRows');
  buttons.forEach(button => button.disabled = true);
  rows.textContent = '';
  table.hidden = true;
  showStatus(newsStatus, 'loading', 'Мэдээ ачаалж байна...');
  try {
    const response = await request(url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    if (!(response.headers.get("Content-Type") || "").includes("application/json")) throw Error("JSON мэдээлэл шаардлагатай.");
    const news = await response.json();
    if (!Array.isArray(news)) throw new Error('JSON массив биш');
    if (news.length === 0) {
      showStatus(newsStatus, 'empty', 'Мэдээ байхгүй байна.');
      return;
    }
    for (const item of news) {
      if (!item || !Number.isSafeInteger(item.id) || typeof item.title !== 'string' ||
          typeof item.category !== 'string' || !Number.isSafeInteger(item.views) || item.views < 0 ||
          typeof item.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(item.date) || typeof item.published !== 'boolean') {
        throw new Error('Өгөгдлийн төрөл буруу');
      }
      const row = document.createElement('tr');
      const values = [item.id, item.title, item.category, item.views, item.date,
        item.published ? 'Нийтлэгдсэн' : 'Ноорог'];
      for (const value of values) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.appendChild(cell);
      }
      rows.appendChild(row);
    }
    table.hidden = false;
    showStatus(newsStatus, 'success', news.length + ' мэдээ ачаалагдлаа.');
  } catch (error) {
    rows.textContent = '';
    showStatus(newsStatus, 'error', 'Ачаалах боломжгүй: ' + errorMessage(error));
  } finally {
    buttons.forEach(button => button.disabled = false);
  }
}

async function sendFeedback(data, form) {
  const buttons = [document.getElementById('sendFeedback'), document.getElementById('postError')];
  buttons.forEach(button => button.disabled = true);
  showStatus(postStatus, 'loading', 'Илгээж байна...');
  try {
    const response = await request('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const isJson = (response.headers.get('Content-Type') || '').includes('application/json');
    let result = null;
    if (isJson) {
      try { result = await response.json(); } catch (error) {
        if (error.name !== 'SyntaxError') throw error;
      }
    }
    if (!response.ok) {
      throw new Error('HTTP ' + response.status + (result && result.message ? ': ' + result.message : ''));
    }
    if (!result || typeof result.message !== 'string' || result.saved !== false) {
      throw new Error('Серверийн JSON хариу буруу байна.');
    }
    showStatus(postStatus, 'success', result.message + ' Хадгалаагүй.');
    if (form) form.reset();
  } catch (error) {
    showStatus(postStatus, 'error', 'Илгээж чадсангүй: ' + errorMessage(error));
  } finally {
    buttons.forEach(button => button.disabled = false);
  }
}

document.getElementById('loadNotice').addEventListener('click', () => loadNotice('fragments/news-notice.html'));
document.getElementById('noticeError').addEventListener('click', () => loadNotice('fragments/missing.html'));
document.getElementById('loadNews').addEventListener('click', () => loadNews('data/news.json'));
document.getElementById('loadEmpty').addEventListener('click', () => loadNews('data/empty-news.json'));
document.getElementById('newsError').addEventListener('click', () => loadNews('data/missing.json'));
document.getElementById('newsFeedback').addEventListener('submit', event => {
  event.preventDefault();
  if (document.documentElement.dataset.hosting === "pages") return;
  const form = event.currentTarget;
  const data = { name: form.elements.name.value.trim(), message: form.elements.message.value.trim() };
  sendFeedback(data, form);
});
document.getElementById('postError').addEventListener('click', () => sendFeedback({ name: '', message: '' }));
if (document.documentElement.dataset.hosting === "pages") {
  document.getElementById("sendFeedback").disabled = true;
  document.getElementById("postError").disabled = true;
  for (const field of document.querySelectorAll("#newsFeedback input, #newsFeedback textarea")) field.disabled = true;
  showStatus(postStatus, "static", "GitHub Pages дээр HTML, JSON мэдээ нээлттэй. POST туршилтад төслийг Start.bat эсвэл npm start командаар ажиллуулна уу.");
}
loadNotice('fragments/news-notice.html');
loadNews('data/news.json');
