const noticeStatus = document.getElementById('noticeStatus');
const newsStatus = document.getElementById('newsStatus');
const postStatus = document.getElementById('postStatus');

function showStatus(element, state, message) {
  element.dataset.state = state;
  element.textContent = message;
}

async function loadNotice() {
  const button = document.getElementById('loadNotice');
  const content = document.getElementById('noticeContent');
  button.disabled = true;
  content.textContent = '';
  showStatus(noticeStatus, 'loading', 'Ачаалж байна...');
  try {
    const response = await fetch('fragments/news-notice.html');
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const html = await response.text();
    if (!html.trim()) {
      showStatus(noticeStatus, 'empty', 'Мэдээлэл байхгүй.');
    } else {
      // Зөвхөн өөрийн хянаж буй HTML файлыг оруулна.
      content.innerHTML = html;
      showStatus(noticeStatus, 'success', 'Мэдээлэл ачаалагдлаа.');
    }
  } catch (error) {
    showStatus(noticeStatus, 'error', 'Ачаалах боломжгүй: ' + error.message);
  } finally {
    button.disabled = false;
  }
}

async function loadNews(url) {
  const buttons = [document.getElementById('loadNews'), document.getElementById('loadEmpty')];
  const table = document.getElementById('newsTable');
  const rows = document.getElementById('newsRows');
  buttons.forEach(button => button.disabled = true);
  rows.textContent = '';
  table.hidden = true;
  showStatus(newsStatus, 'loading', 'Мэдээ ачаалж байна...');
  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const news = await response.json();
    if (!Array.isArray(news)) throw new Error('JSON массив биш');
    if (news.length === 0) {
      showStatus(newsStatus, 'empty', 'Мэдээ байхгүй байна.');
      return;
    }
    for (const item of news) {
      if (typeof item.id !== 'number' || typeof item.title !== 'string' ||
          typeof item.category !== 'string' || typeof item.views !== 'number' ||
          typeof item.date !== 'string' || typeof item.published !== 'boolean') {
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
    showStatus(newsStatus, 'error', 'Ачаалах боломжгүй: ' + error.message);
  } finally {
    buttons.forEach(button => button.disabled = false);
  }
}

async function sendFeedback(event) {
  event.preventDefault();
  const form = event.currentTarget;
  const button = document.getElementById('sendFeedback');
  const data = { name: form.elements.name.value.trim(), message: form.elements.message.value.trim() };
  button.disabled = true;
  showStatus(postStatus, 'loading', 'Илгээж байна...');
  try {
    const response = await fetch('/api/feedback', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    const result = await response.json();
    if (!response.ok) throw new Error('HTTP ' + response.status + ': ' + result.message);
    showStatus(postStatus, 'success', result.message + ' Хадгалаагүй.');
    form.reset();
  } catch (error) {
    showStatus(postStatus, 'error', 'Илгээж чадсангүй: ' + error.message);
  } finally {
    button.disabled = false;
  }
}

document.getElementById('loadNotice').addEventListener('click', loadNotice);
document.getElementById('loadNews').addEventListener('click', () => loadNews('data/news.json'));
document.getElementById('loadEmpty').addEventListener('click', () => loadNews('data/empty-news.json'));
document.getElementById('newsFeedback').addEventListener('submit', sendFeedback);
loadNotice();
loadNews('data/news.json');
