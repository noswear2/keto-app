// State
let history = JSON.parse(localStorage.getItem('keto_history') || '[]');
let currentFile = null;

// Tabs
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.dataset.tab;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('panel-' + target).classList.add('active');
  });
});

// Render history on load
renderHistory();

// ─── API calls ───────────────────────────────────────────────────────────────

async function apiFetch(endpoint, body, isFormData = false) {
  const opts = { method: 'POST' };
  if (isFormData) {
    opts.body = body;
  } else {
    opts.headers = { 'Content-Type': 'application/json' };
    opts.body = JSON.stringify(body);
  }
  const res = await fetch('/api/' + endpoint, opts);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'שגיאת שרת');
  return data;
}

// ─── Check by name ────────────────────────────────────────────────────────────

async function checkFood() {
  const food = document.getElementById('foodInput').value.trim();
  if (!food) return;
  setLoading('textBtn', 'textResult', true);
  try {
    const data = await apiFetch('check', { food });
    renderResult(data, 'textResult');
    addToHistory(data);
    document.getElementById('foodInput').value = '';
  } catch (e) {
    renderError('textResult', e.message);
  }
  setLoading('textBtn', 'textResult', false);
}

function quickCheck(name) {
  document.getElementById('foodInput').value = name;
  checkFood();
}

document.getElementById('foodInput').addEventListener('keydown', e => {
  if (e.key === 'Enter') checkFood();
});

// ─── Check by ingredients ────────────────────────────────────────────────────

async function checkIngredients() {
  const text = document.getElementById('ingredientsInput').value.trim();
  if (!text) return;
  setLoading('ingBtn', 'ingredientsResult', true);
  try {
    const data = await apiFetch('ingredients', { text });
    renderResult(data, 'ingredientsResult');
    addToHistory(data);
  } catch (e) {
    renderError('ingredientsResult', e.message);
  }
  setLoading('ingBtn', 'ingredientsResult', false);
}

// ─── Check by image ───────────────────────────────────────────────────────────

function handleDragOver(e) {
  e.preventDefault();
  document.getElementById('uploadZone').classList.add('drag');
}
function handleDragLeave(e) {
  document.getElementById('uploadZone').classList.remove('drag');
}
function handleDrop(e) {
  e.preventDefault();
  handleDragLeave(e);
  const file = e.dataTransfer.files[0];
  if (file) setImageFile(file);
}
function handleFile(e) {
  const file = e.target.files[0];
  if (file) setImageFile(file);
}

function setImageFile(file) {
  currentFile = file;
  const reader = new FileReader();
  reader.onload = (e) => {
    const img = document.getElementById('previewImg');
    img.src = e.target.result;
    img.hidden = false;
    document.getElementById('uploadZone').hidden = true;
    document.getElementById('clearImg').hidden = false;
  };
  reader.readAsDataURL(file);
}

function clearImage() {
  currentFile = null;
  document.getElementById('previewImg').hidden = true;
  document.getElementById('previewImg').src = '';
  document.getElementById('uploadZone').hidden = false;
  document.getElementById('clearImg').hidden = true;
  document.getElementById('fileInput').value = '';
}

async function checkImage() {
  if (!currentFile) {
    alert('יש לבחור תמונה תחילה');
    return;
  }
  setLoading('imgBtn', 'imageResult', true);
  try {
    const fd = new FormData();
    fd.append('image', currentFile);
    const extra = document.getElementById('imageExtra').value.trim();
    if (extra) fd.append('text', extra);
    const data = await apiFetch('image', fd, true);
    renderResult(data, 'imageResult');
    addToHistory(data);
  } catch (e) {
    renderError('imageResult', e.message);
  }
  setLoading('imgBtn', 'imageResult', false);
}

// ─── Render helpers ───────────────────────────────────────────────────────────

function renderResult(d, containerId) {
  const cls = d.keto ? 'keto' : 'not-keto';
  const badge = d.keto ? '✓ מתאים לקיטו' : '✗ לא מתאים לקיטו';

  const nutItems = [
    { label: 'פחמימות נטו', value: d.net_carbs ?? d.carbs, unit: 'ג\'' },
    { label: 'שומן', value: d.fat ?? '—', unit: d.fat != null ? 'ג\'' : '' },
    { label: 'חלבון', value: d.protein ?? '—', unit: d.protein != null ? 'ג\'' : '' },
    { label: 'סיבים', value: d.fiber ?? '—', unit: d.fiber != null ? 'ג\'' : '' },
    { label: 'סה"כ פחמימות', value: d.carbs, unit: 'ג\'' },
    { label: 'קלוריות', value: d.calories ?? '—', unit: d.calories != null ? 'קק"ל' : '' },
  ];

  const nutHTML = nutItems.map(n => `
    <div class="nut-item">
      <div class="nut-value">${n.value}${n.unit}</div>
      <div class="nut-label">${n.label}</div>
    </div>`).join('');

  document.getElementById(containerId).innerHTML = `
    <div class="result-card ${cls}">
      <div class="result-header">
        <span class="badge">${badge}</span>
        <span class="result-name">${d.name}</span>
      </div>
      <div class="result-main-carb">
        <span class="carb-val">${d.net_carbs ?? d.carbs}</span>
        <span class="carb-lbl">גרם פחמימות נטו ל-100 גרם</span>
      </div>
      <div class="nutrition-grid">${nutHTML}</div>
      <div class="result-explanation">${d.explanation}</div>
      ${d.tips ? `<div class="result-tip">💡 ${d.tips}</div>` : ''}
    </div>`;
}

function renderError(containerId, msg) {
  document.getElementById(containerId).innerHTML = `
    <div class="result-card error">
      <div style="font-size:14px;color:#7A5800">⚠️ ${msg}</div>
    </div>`;
}

function setLoading(btnId, resultId, loading) {
  const btn = document.getElementById(btnId);
  btn.disabled = loading;
  if (loading) {
    document.getElementById(resultId).innerHTML = `
      <div class="result-card loading">
        <div class="loading-row">
          <div class="spinner"></div>
          <span>מנתח עם AI...</span>
        </div>
      </div>`;
  } else {
    btn.disabled = false;
  }
}

// ─── History ──────────────────────────────────────────────────────────────────

function addToHistory(data) {
  history = [data, ...history.filter(h => h.name !== data.name)].slice(0, 12);
  localStorage.setItem('keto_history', JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  const card = document.getElementById('historyCard');
  const list = document.getElementById('historyList');
  if (!history.length) { card.style.display = 'none'; return; }
  card.style.display = 'block';
  list.innerHTML = history.map((h, i) => `
    <div class="history-item" onclick="showHistory(${i})">
      <div class="hi-dot" style="background:${h.keto ? '#639922' : '#A32D2D'}"></div>
      <span class="hi-name">${h.name}</span>
      <span class="hi-badge ${h.keto ? 'ok' : 'no'}">${h.keto ? 'קיטו ✓' : 'לא קיטו'}</span>
      <span class="hi-carb">${h.net_carbs ?? h.carbs}ג'</span>
    </div>`).join('');
}

function showHistory(i) {
  document.querySelectorAll('.tab')[0].click();
  renderResult(history[i], 'textResult');
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function clearHistory() {
  history = [];
  localStorage.removeItem('keto_history');
  renderHistory();
}
