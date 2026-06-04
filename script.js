let fields = [];
let editingIndex = -1;

function formatTime() {
  return new Date().toLocaleTimeString('id-ID', { hour12: false });
}

function addLog(type, message) {
  const container = document.getElementById('logContainer');
  const entry = document.createElement('div');
  entry.className = `log-entry log-${type}`;
  entry.innerHTML = `<span class="log-time">[${formatTime()}]</span>${message}`;
  container.appendChild(entry);
  container.scrollTop = container.scrollHeight;
}

function clearLogs() {
  const container = document.getElementById('logContainer');
  container.innerHTML = `<div class="log-empty">Belum ada log. Konfigurasi dan jalankan automation.</div>`;
}

function renderFields() {
  const container = document.getElementById('fieldsContainer');
  if (fields.length === 0) {
    container.innerHTML = `<div style="color:#64748b;text-align:center;padding:20px;font-style:italic;">Belum ada field. Klik "Tambah Field" untuk mulai.</div>`;
    return;
  }

  container.innerHTML = fields.map((f, i) => `
    <div class="field-card" data-index="${i}">
      <div class="field-info" onclick="editField(${i})">
        <div class="field-selector">${escapeHtml(f.selector)}</div>
        <div class="field-value">${escapeHtml(String(f.value).substring(0, 50))}</div>
      </div>
      <div style="display:flex;align-items:center;gap:8px;">
        <span class="field-type-badge">${f.type}</span>
        <button class="field-delete" onclick="deleteField(${i})">&times;</button>
      </div>
    </div>
  `).join('');
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function openModal(field = null) {
  document.getElementById('fieldModal').classList.remove('hidden');
  if (field) {
    document.getElementById('fieldSelector').value = field.selector || '';
    document.getElementById('fieldValue').value = field.value || '';
    document.getElementById('fieldType').value = field.type || 'fill';
    document.getElementById('fieldRequired').checked = field.required || false;
  } else {
    document.getElementById('fieldSelector').value = '';
    document.getElementById('fieldValue').value = '';
    document.getElementById('fieldType').value = 'fill';
    document.getElementById('fieldRequired').checked = false;
  }
}

function closeModal() {
  document.getElementById('fieldModal').classList.add('hidden');
  editingIndex = -1;
}

function saveField() {
  const selector = document.getElementById('fieldSelector').value.trim();
  const value = document.getElementById('fieldValue').value.trim();
  const type = document.getElementById('fieldType').value;
  const required = document.getElementById('fieldRequired').checked;

  if (!selector && type !== 'wait') {
    alert('CSS Selector harus diisi');
    return;
  }

  if (!value && type !== 'click') {
    alert('Value harus diisi');
    return;
  }

  const field = { selector, value, type, required };

  if (editingIndex >= 0) {
    fields[editingIndex] = field;
  } else {
    fields.push(field);
  }

  renderFields();
  closeModal();
}

function editField(index) {
  editingIndex = index;
  openModal(fields[index]);
}

function deleteField(index) {
  fields.splice(index, 1);
  renderFields();
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('addFieldBtn').addEventListener('click', () => openModal());
  document.getElementById('modalSave').addEventListener('click', saveField);
  document.getElementById('modalCancel').addEventListener('click', closeModal);
  document.getElementById('modalClose').addEventListener('click', closeModal);

  document.getElementById('fieldModal').addEventListener('click', (e) => {
    if (e.target === e.currentTarget) closeModal();
  });

  document.getElementById('clearLogBtn').addEventListener('click', clearLogs);

  document.getElementById('runBtn').addEventListener('click', async () => {
    const url = document.getElementById('targetUrl').value.trim();
    const screenshot = document.getElementById('takeScreenshot').checked;

    if (!url) {
      alert('URL target harus diisi');
      return;
    }

    if (fields.length === 0) {
      alert('Tambah minimal 1 field');
      return;
    }

    const runBtn = document.getElementById('runBtn');
    runBtn.disabled = true;
    runBtn.innerHTML = 'Memproses...';

    clearLogs();
    addLog('info', 'Memulai automation...');
    addLog('info', `Target: ${url}`);
    addLog('info', `Total fields: ${fields.length}`);

    try {
      const response = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url, fields, screenshot })
      });

      const result = await response.json();

      if (result.logs) {
        result.logs.forEach(log => addLog(log.type, log.message));
      }

      if (result.screenshot) {
        const img = document.getElementById('screenshotImg');
        img.src = `data:image/png;base64,${result.screenshot}`;
        document.getElementById('screenshotContainer').classList.remove('hidden');
      }

      if (result.error) {
        addLog('error', result.error);
      }
    } catch (err) {
      addLog('error', `Koneksi gagal: ${err.message}`);
    } finally {
      runBtn.disabled = false;
      runBtn.innerHTML = '<span class="btn-icon">&#9654;</span> Jalankan Automation';
    }
  });

  renderFields();
});
