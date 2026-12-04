// Клиент для Finance API: чистый JavaScript, без сборки.
// Весь пользовательский текст выводится через textContent (el()), поэтому XSS невозможен.

const $app = document.getElementById('app');
const state = { user: null, cats: [], tx: { page: 1, type: '', categoryId: '' }, period: 'month' };
const LIMIT = 10;

/* ---------- Утилиты ---------- */
function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'class') n.className = v;
    else if (v !== undefined && v !== null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) n.append(kid.nodeType ? kid : String(kid));
  return n;
}
const money = (v) => new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'KZT', maximumFractionDigits: 2 }).format(Number(v));
const fdate = (d) => new Date(d).toLocaleDateString('ru-RU');

let toastTimer;
function toast(msg, isErr = false) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.className = 'show' + (isErr ? ' err' : '');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.className = ''), 3500);
}

const store = {
  get: () => { try { return localStorage.getItem('token'); } catch { return null; } },
  set: (v) => { try { v ? localStorage.setItem('token', v) : localStorage.removeItem('token'); } catch { /* хранилище недоступно */ } },
};

/* ---------- Запросы к API ---------- */
class ApiError extends Error {
  constructor(status, data) {
    super(data?.error || 'Ошибка запроса');
    this.status = status;
    this.details = data?.details;
  }
}

async function api(path, { method = 'GET', body } = {}) {
  const token = store.get();
  const res = await fetch('/api' + path, {
    method,
    headers: { ...(body && { 'Content-Type': 'application/json' }), ...(token && { Authorization: 'Bearer ' + token }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) logout(); // токен просрочен или недействителен
    throw new ApiError(res.status, data);
  }
  return data;
}

const errText = (e) => (e.details ? e.details.map((d) => `${d.field}: ${d.message}`).join('; ') : e.message);
const fail = (e) => toast(`${e.status ? e.status + ': ' : ''}${errText(e)}`, true);

function logout() {
  store.set(null);
  state.user = null;
  location.hash = '';
  renderAuth();
}

/* ---------- Вход / регистрация ---------- */
function renderAuth(mode = 'login') {
  const isLogin = mode === 'login';
  const form = el('form', {
    onsubmit: async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(e.target));
      try {
        if (!isLogin) await api('/auth/register', { method: 'POST', body: f });
        const r = await api('/auth/login', { method: 'POST', body: { email: f.email, password: f.password } });
        store.set(r.accessToken);
        state.user = r.user;
        start();
      } catch (err) { fail(err); }
    },
  },
    !isLogin && [el('label', { for: 'name' }, 'Имя'), el('input', { id: 'name', name: 'name', required: true, maxlength: 100 })],
    el('label', { for: 'email' }, 'Email'), el('input', { id: 'email', name: 'email', type: 'email', required: true }),
    el('label', { for: 'password' }, 'Пароль'),
    el('input', { id: 'password', name: 'password', type: 'password', required: true, minlength: isLogin ? 1 : 8, placeholder: isLogin ? '' : 'не короче 8 символов' }),
    el('button', { class: 'btn', style: 'width:100%;margin-top:20px' }, isLogin ? 'Войти' : 'Зарегистрироваться'),
  );
  $app.replaceChildren(el('div', { class: 'auth' }, el('div', { class: 'auth-card' },
    el('div', { class: 'brand' }, 'Мой бюджет'),
    el('p', { class: 'sub' }, isLogin ? 'Войдите, чтобы продолжить' : 'Создайте аккаунт'),
    form,
    el('button', { class: 'link', type: 'button', onclick: () => renderAuth(isLogin ? 'register' : 'login') },
      isLogin ? 'Нет аккаунта? Зарегистрироваться' : 'Уже есть аккаунт? Войти'),
  )));
}

/* ---------- Каркас ---------- */
const NAV = [['#/dashboard', 'Главная'], ['#/transactions', 'Транзакции'], ['#/categories', 'Категории']];

const navFor = () => (state.user.role === 'ADMIN' ? [...NAV, ['#/admin', 'Администрирование']] : NAV);

function shell(active, ...content) {
  $app.replaceChildren(el('div', { class: 'shell' },
    el('nav', { class: 'side' },
      el('div', { class: 'brand' }, 'Мой бюджет'),
      navFor().map(([href, label]) => el('a', { href, class: href === active ? 'active' : '' }, label)),
      el('a', { href: '#', onclick: (e) => { e.preventDefault(); logout(); } }, 'Выйти'),
      el('div', { class: 'who' }, state.user.email),
    ),
    el('main', { class: 'main' }, content),
  ));
}

/* ---------- Главная ---------- */
const COLORS = ['#f26b3a', '#14263b', '#1f9d6b', '#e0b43a', '#6a7fdb', '#d6453d', '#8d6fb1', '#4aa3b5'];

function donut(items) {
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (n, a) => { const x = document.createElementNS(NS, n); for (const k in a) x.setAttribute(k, a[k]); return x; };
  const svg = mk('svg', { viewBox: '0 0 42 42', class: 'donut', role: 'img', 'aria-label': 'Расходы по категориям' });
  svg.append(mk('circle', { cx: 21, cy: 21, r: 15.9155, fill: 'none', stroke: '#eee', 'stroke-width': 6 }));
  const total = items.reduce((s, i) => s + i.total, 0);
  let offset = 25;
  items.forEach((it, i) => {
    const pct = (it.total / total) * 100;
    svg.append(mk('circle', { cx: 21, cy: 21, r: 15.9155, fill: 'none', stroke: COLORS[i % COLORS.length], 'stroke-width': 6, 'stroke-dasharray': `${pct} ${100 - pct}`, 'stroke-dashoffset': offset }));
    offset -= pct;
  });
  return svg;
}

async function viewDashboard() {
  const now = new Date();
  const from = state.period === 'month' ? new Date(now.getFullYear(), now.getMonth(), 1).toISOString() : '';
  try {
    const s = await api('/stats/summary' + (from ? `?from=${encodeURIComponent(from)}` : ''));
    const stat = (label, value, cls) => el('div', { class: 'card stat' }, el('div', { class: 'label' }, label), el('div', { class: `value num ${cls || ''}` }, money(value)));
    const total = s.expensesByCategory.reduce((a, i) => a + i.total, 0);
    shell('#/dashboard',
      el('div', { class: 'head' },
        el('div', {}, el('p', { class: 'greet' }, `Привет, ${state.user.name}`), el('span', { style: 'color:var(--muted)' }, 'Ваши финансы в одном месте')),
        el('select', { style: 'width:auto', onchange: (e) => { state.period = e.target.value; viewDashboard(); } },
          el('option', { value: 'month', selected: state.period === 'month' }, 'Этот месяц'),
          el('option', { value: 'all', selected: state.period === 'all' }, 'Всё время')),
      ),
      el('div', { class: 'grid3' }, stat('Доходы', s.income, 'income'), stat('Расходы', s.expense, 'expense'), stat('Баланс', s.balance)),
      el('div', { class: 'card' }, el('h2', {}, 'Расходы по категориям'),
        s.expensesByCategory.length
          ? el('div', { class: 'donut-wrap' }, donut(s.expensesByCategory),
              el('ul', { class: 'legend' }, s.expensesByCategory.map((c, i) => el('li', {},
                el('i', { style: `background:${COLORS[i % COLORS.length]}` }), el('span', {}, c.category),
                el('span', { class: 'num' }, `${money(c.total)} (${Math.round((c.total / total) * 100)}%)`)))))
          : el('div', { class: 'empty' }, el('span', { class: 'brand' }, 'Пока пусто'), 'Добавьте первую транзакцию расхода'),
      ),
    );
  } catch (e) { fail(e); }
}

/* ---------- Транзакции ---------- */
async function loadCats() { state.cats = await api('/categories'); }

async function viewTransactions() {
  const t = state.tx;
  const q = new URLSearchParams({ page: t.page, limit: LIMIT });
  if (t.type) q.set('type', t.type);
  if (t.categoryId) q.set('categoryId', t.categoryId);
  try {
    if (!state.cats.length) await loadCats();
    const { data, meta } = await api('/transactions?' + q);
    if (!data.length && t.page > 1) { t.page--; return viewTransactions(); }
    const pages = Math.max(1, Math.ceil(meta.total / LIMIT));
    const refilter = (k) => (e) => { t[k] = e.target.value; t.page = 1; viewTransactions(); };

    const rows = data.map((x) => el('tr', {},
      el('td', {}, fdate(x.date)), el('td', {}, x.description || '—'), el('td', {}, x.category.name),
      el('td', { class: `amount ${x.type === 'INCOME' ? 'income' : 'expense'}` }, (x.type === 'INCOME' ? '+ ' : '− ') + money(x.amount)),
      el('td', {}, el('div', { class: 'row-actions' },
        el('button', { class: 'btn ghost small', onclick: () => openForm(x) }, 'Изменить'),
        el('button', { class: 'btn danger small', onclick: () => removeTx(x) }, 'Удалить')))));

    shell('#/transactions',
      el('div', { class: 'head' }, el('h2', { style: 'margin:0' }, 'Транзакции'),
        el('button', { class: 'btn', onclick: () => openForm() }, '+ Добавить')),
      el('div', { class: 'card' },
        el('div', { class: 'filters', style: 'margin-bottom:14px' },
          el('select', { 'aria-label': 'Тип', onchange: refilter('type') },
            el('option', { value: '' }, 'Все типы'),
            el('option', { value: 'INCOME', selected: t.type === 'INCOME' }, 'Доходы'),
            el('option', { value: 'EXPENSE', selected: t.type === 'EXPENSE' }, 'Расходы')),
          el('select', { 'aria-label': 'Категория', onchange: refilter('categoryId') },
            el('option', { value: '' }, 'Все категории'),
            state.cats.map((c) => el('option', { value: c.id, selected: String(c.id) === String(t.categoryId) }, c.name)))),
        data.length
          ? el('div', { class: 'tablewrap' }, el('table', {},
              el('thead', {}, el('tr', {}, ['Дата', 'Описание', 'Категория', 'Сумма', ''].map((h, i) => el('th', { style: i === 3 ? 'text-align:right' : '' }, h)))),
              el('tbody', {}, rows)))
          : el('div', { class: 'empty' }, el('span', { class: 'brand' }, 'Здесь пока ничего нет'), 'Нажмите «Добавить», чтобы создать транзакцию'),
        el('div', { class: 'pager' }, el('span', {}, `Всего: ${meta.total}`),
          el('div', { class: 'filters' },
            el('button', { class: 'btn ghost small', disabled: t.page <= 1, onclick: () => { t.page--; viewTransactions(); } }, 'Назад'),
            el('span', { style: 'align-self:center' }, `${t.page} / ${pages}`),
            el('button', { class: 'btn ghost small', disabled: t.page >= pages, onclick: () => { t.page++; viewTransactions(); } }, 'Далее')))),
    );
  } catch (e) { fail(e); }
}

async function removeTx(x) {
  if (!confirm(`Удалить транзакцию «${x.description || x.category.name}»?`)) return;
  try { await api('/transactions/' + x.id, { method: 'DELETE' }); toast('Транзакция удалена'); viewTransactions(); } catch (e) { fail(e); }
}

function openForm(tx) {
  const dlg = el('dialog');
  const typeSel = el('select', { name: 'type', id: 'f-type' },
    el('option', { value: 'EXPENSE' }, 'Расход'), el('option', { value: 'INCOME' }, 'Доход'));
  const catSel = el('select', { name: 'categoryId', id: 'f-cat', required: true });
  const fillCats = (selected) => catSel.replaceChildren(...state.cats.filter((c) => c.type === typeSel.value)
    .map((c) => el('option', { value: c.id, selected: c.id === selected }, c.name)));
  typeSel.value = tx ? tx.type : 'EXPENSE';
  typeSel.addEventListener('change', () => fillCats());
  fillCats(tx?.categoryId);

  const nameInput = el('input', { placeholder: 'Название категории', maxlength: 50 });
  const createCat = async () => {
    try {
      const c = await api('/categories', { method: 'POST', body: { name: nameInput.value, type: typeSel.value } });
      await loadCats(); fillCats(c.id);
      nameInput.value = ''; newRow.style.display = 'none'; toast('Категория создана');
    } catch (err) { fail(err); }
  };
  nameInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); createCat(); } });
  const newRow = el('div', { style: 'display:none;gap:8px;margin-top:8px' }, nameInput,
    el('button', { class: 'btn small', type: 'button', onclick: createCat }, 'Создать'));

  const form = el('form', {
    method: 'dialog',
    onsubmit: async (e) => {
      e.preventDefault();
      const f = Object.fromEntries(new FormData(form));
      const body = { type: f.type, amount: Number(f.amount), categoryId: Number(f.categoryId), date: f.date, description: f.description };
      try {
        await api(tx ? '/transactions/' + tx.id : '/transactions', { method: tx ? 'PATCH' : 'POST', body });
        dlg.close(); toast(tx ? 'Изменения сохранены' : 'Транзакция добавлена'); viewTransactions();
      } catch (err) { fail(err); }
    },
  },
    el('h2', {}, tx ? 'Изменить транзакцию' : 'Новая транзакция'),
    el('label', { for: 'f-type' }, 'Тип'), typeSel,
    el('label', { for: 'f-cat' }, 'Категория'), catSel,
    el('button', { class: 'link', type: 'button', style: 'margin-top:8px', onclick: () => { newRow.style.display = 'flex'; nameInput.focus(); } }, '+ Новая категория'),
    newRow,
    el('label', { for: 'f-amount' }, 'Сумма'), el('input', { id: 'f-amount', name: 'amount', type: 'number', min: '0.01', step: '0.01', required: true, value: tx ? Number(tx.amount) : '' }),
    el('label', { for: 'f-date' }, 'Дата'), el('input', { id: 'f-date', name: 'date', type: 'date', required: true, value: (tx ? tx.date : new Date().toISOString()).slice(0, 10) }),
    el('label', { for: 'f-desc' }, 'Описание'), el('input', { id: 'f-desc', name: 'description', maxlength: 255, value: tx?.description || '' }),
    el('div', { class: 'actions' },
      el('button', { class: 'btn ghost', type: 'button', onclick: () => dlg.close() }, 'Отмена'),
      el('button', { class: 'btn' }, 'Сохранить')),
  );
  dlg.append(form);
  dlg.addEventListener('close', () => dlg.remove());
  document.body.append(dlg);
  dlg.showModal();
}

/* ---------- Категории ---------- */
async function viewCategories() {
  try {
    await loadCats();
    const isAdmin = state.user.role === 'ADMIN';
    const editable = (c) => c.userId === state.user.id || (c.userId === null && isAdmin);
    const act = (fn) => async () => { try { await fn(); await viewCategories(); } catch (e) { fail(e); } };

    const nameIn = el('input', { name: 'name', placeholder: 'Например: Подарки', required: true, maxlength: 50 });
    const typeSel = el('select', { name: 'type', style: 'width:auto' }, el('option', { value: 'EXPENSE' }, 'Расход'), el('option', { value: 'INCOME' }, 'Доход'));
    const shared = isAdmin ? el('label', { style: 'display:flex;gap:6px;align-items:center;margin:0' }, el('input', { type: 'checkbox', style: 'width:auto' }), 'Общая') : null;
    const form = el('form', { class: 'filters', style: 'align-items:center', }, nameIn, typeSel, shared, el('button', { class: 'btn' }, 'Добавить'));
    form.onsubmit = (e) => {
      e.preventDefault();
      const path = shared && shared.querySelector('input').checked ? '/categories/shared' : '/categories';
      act(async () => { await api(path, { method: 'POST', body: { name: nameIn.value, type: typeSel.value } }); toast('Категория добавлена'); })();
    };

    const column = (title, type) => el('div', { class: 'card' }, el('h2', {}, title),
      el('ul', { class: 'legend' }, state.cats.filter((c) => c.type === type).map((c) => el('li', {},
        el('span', {}, c.name), c.userId === null && el('small', { style: 'color:var(--muted)' }, 'общая'),
        editable(c) && el('span', { class: 'row-actions', style: 'margin-left:auto' },
          el('button', { class: 'btn ghost small', onclick: act(async () => {
            const name = prompt('Новое название', c.name);
            if (name && name.trim() && name !== c.name) { await api('/categories/' + c.id, { method: 'PATCH', body: { name } }); toast('Сохранено'); }
          }) }, 'Изменить'),
          el('button', { class: 'btn danger small', onclick: act(async () => {
            if (confirm(`Удалить категорию «${c.name}»?`)) { await api('/categories/' + c.id, { method: 'DELETE' }); toast('Категория удалена'); }
          }) }, 'Удалить'))))));

    shell('#/categories',
      el('div', { class: 'head' }, el('h2', { style: 'margin:0' }, 'Категории')),
      el('div', { class: 'card', style: 'margin-bottom:16px' }, el('label', { style: 'margin-top:0' }, 'Новая категория'), form),
      el('div', { class: 'catgrid' }, column('Расходы', 'EXPENSE'), column('Доходы', 'INCOME')),
    );
  } catch (e) { fail(e); }
}

/* ---------- Администрирование (только ADMIN) ---------- */
async function viewAdmin() {
  // Скрытие пункта меню - только удобство: реальную защиту обеспечивает сервер (403)
  if (state.user.role !== 'ADMIN') { location.hash = '#/dashboard'; return; }
  try {
    const users = await api('/users');
    const act = (fn) => async () => { try { await fn(); await viewAdmin(); } catch (e) { fail(e); await viewAdmin(); } };
    const stat = (label, v) => el('div', { class: 'card stat' }, el('div', { class: 'label' }, label), el('div', { class: 'value num' }, v));

    const rows = users.map((u) => {
      const self = u.id === state.user.id;
      const roleSel = el('select', { 'aria-label': 'Роль', disabled: self, style: 'width:auto',
        },
        el('option', { value: 'USER', selected: u.role === 'USER' }, 'USER'),
        el('option', { value: 'ADMIN', selected: u.role === 'ADMIN' }, 'ADMIN'));
      roleSel.onchange = act(async () => { await api(`/users/${u.id}/role`, { method: 'PATCH', body: { role: roleSel.value } }); toast('Роль изменена'); });
      return el('tr', {},
        el('td', {}, u.id), el('td', {}, u.name, self && el('small', { style: 'color:var(--muted)' }, ' (вы)')), el('td', {}, u.email),
        el('td', {}, roleSel), el('td', { class: 'num' }, u._count.transactions), el('td', {}, fdate(u.createdAt)),
        el('td', {}, el('div', { class: 'row-actions' },
          el('button', { class: 'btn ghost small', onclick: () => showUserTx(u) }, 'Транзакции'),
          el('button', { class: 'btn danger small', disabled: self, onclick: act(async () => {
            if (confirm(`Удалить пользователя ${u.email} вместе со всеми его данными?`)) { await api('/users/' + u.id, { method: 'DELETE' }); toast('Пользователь удалён'); }
          }) }, 'Удалить'))));
    });

    shell('#/admin',
      el('div', { class: 'head' }, el('h2', { style: 'margin:0' }, 'Администрирование')),
      el('div', { class: 'grid3' }, stat('Пользователей', users.length), stat('Администраторов', users.filter((u) => u.role === 'ADMIN').length),
        stat('Транзакций всего', users.reduce((s, u) => s + u._count.transactions, 0))),
      el('div', { class: 'card' }, el('h2', {}, 'Пользователи'),
        el('div', { class: 'tablewrap' }, el('table', {},
          el('thead', {}, el('tr', {}, ['ID', 'Имя', 'Email', 'Роль', 'Транзакций', 'Регистрация', ''].map((h) => el('th', {}, h)))),
          el('tbody', {}, rows)))),
      el('p', { style: 'color:var(--muted);font-size:13px' }, 'Общие категории создаются на странице «Категории» (галочка «Общая»).'),
    );
  } catch (e) { fail(e); }
}

// Транзакции выбранного пользователя (admin передаёт ?userId=)
async function showUserTx(u) {
  try {
    const { data, meta } = await api(`/transactions?userId=${u.id}&limit=20`);
    const dlg = el('dialog', { style: 'width:min(640px,94vw)' },
      el('h2', {}, `Транзакции: ${u.name}`),
      data.length
        ? el('div', { class: 'tablewrap' }, el('table', {}, el('tbody', {}, data.map((x) => el('tr', {},
            el('td', {}, fdate(x.date)), el('td', {}, x.description || '—'), el('td', {}, x.category.name),
            el('td', { class: `amount ${x.type === 'INCOME' ? 'income' : 'expense'}` }, (x.type === 'INCOME' ? '+ ' : '− ') + money(x.amount)))))))
        : el('div', { class: 'empty' }, 'У пользователя пока нет транзакций'),
      meta.total > data.length && el('p', { style: 'color:var(--muted)' }, `Показаны последние ${data.length} из ${meta.total}`),
      el('div', { class: 'actions' }, el('button', { class: 'btn', onclick: () => dlg.close() }, 'Закрыть')));
    dlg.addEventListener('close', () => dlg.remove());
    document.body.append(dlg);
    dlg.showModal();
  } catch (e) { fail(e); }
}

/* ---------- Маршрутизация и старт ---------- */
const ROUTES = { '#/dashboard': viewDashboard, '#/transactions': viewTransactions, '#/categories': viewCategories, '#/admin': viewAdmin };

function route() {
  if (!state.user) return;
  const view = ROUTES[location.hash];
  if (!view) { location.hash = '#/dashboard'; return; }
  view();
}

function start() {
  if (!ROUTES[location.hash]) location.hash = '#/dashboard';
  else route();
}

window.addEventListener('hashchange', route);

(async function init() {
  if (!store.get()) return renderAuth();
  try { state.user = await api('/auth/me'); start(); } catch { renderAuth(); }
})();
