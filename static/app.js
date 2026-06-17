const API = '/notes';

let editingId = null;
let deleteId = null;

const $ = id => document.getElementById(id);
const notesGrid = $('notesGrid');
const modal = $('modal');
const deleteModal = $('deleteModal');
const noteForm = $('noteForm');
const titleInput = $('titleInput');
const contentInput = $('contentInput');
const modalTitle = $('modalTitle');
const modalSave = $('modalSave');
const toast = $('toast');

// --- API ---
async function api(method, path, body) {
  const opts = { method, headers: {} };
  if (body) {
    opts.headers['Content-Type'] = 'application/json';
    opts.body = JSON.stringify(body);
  }
  const res = await fetch(path, opts);
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`(${res.status}) ${err}`);
  }
  return res.status === 204 ? null : res.json();
}

// --- Toast ---
let toastTimer;

function showToast(msg, isError = false) {
  clearTimeout(toastTimer);
  toast.textContent = msg;
  toast.className = 'toast' + (isError ? ' error' : '');
  toast.classList.add('show');
  toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
}

// --- Render Notes ---
async function loadNotes() {
  notesGrid.innerHTML = '<div class="loading"><div class="spinner"></div></div>';
  try {
    const notes = await api('GET', API);
    if (notes.length === 0) {
      notesGrid.innerHTML = `
        <div class="empty-state">
          <p>No notes yet</p>
          <button class="btn btn-primary" onclick="openNew()">Create your first note</button>
        </div>`;
      return;
    }
    notesGrid.innerHTML = notes.map(n => renderNote(n)).join('');
  } catch (e) {
    notesGrid.innerHTML = `<div class="empty-state"><p>Failed to load notes</p></div>`;
    showToast('Failed to load notes', true);
  }
}

function renderNote(n) {
  const date = new Date(n.updated_at).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric'
  });
  const content = n.content || '';
  return `
    <div class="note-card" onclick="openEdit(${n.id})">
      <div class="note-card-header">
        <span class="note-card-title">${esc(n.title)}</span>
        <span class="note-card-date">${date}</span>
      </div>
      <div class="note-card-content">${esc(content)}</div>
      <div class="note-card-actions" onclick="event.stopPropagation()">
        <button class="btn btn-secondary" onclick="openEdit(${n.id})">Edit</button>
        <button class="btn btn-danger" onclick="openDelete(${n.id}, '${esc(n.title)}')">Delete</button>
      </div>
    </div>`;
}

function esc(s) {
  const d = document.createElement('div');
  d.textContent = s;
  return d.innerHTML;
}

// --- Modal: Create/Edit ---
function openNew() {
  editingId = null;
  modalTitle.textContent = 'New Note';
  modalSave.textContent = 'Create';
  noteForm.reset();
  modal.classList.add('active');
  setTimeout(() => titleInput.focus(), 100);
}

async function openEdit(id) {
  try {
    const note = await api('GET', `${API}/${id}`);
    editingId = id;
    modalTitle.textContent = 'Edit Note';
    modalSave.textContent = 'Save';
    titleInput.value = note.title;
    contentInput.value = note.content;
    modal.classList.add('active');
    setTimeout(() => titleInput.focus(), 100);
  } catch (e) {
    showToast('Failed to load note', true);
  }
}

function closeModal() {
  modal.classList.remove('active');
  editingId = null;
}

// --- Modal: Delete ---
function openDelete(id, title) {
  deleteId = id;
  $('deleteTitle').textContent = title;
  deleteModal.classList.add('active');
}

function closeDelete() {
  deleteModal.classList.remove('active');
  deleteId = null;
}

// --- Actions ---
noteForm.addEventListener('submit', async e => {
  e.preventDefault();
  const title = titleInput.value.trim();
  const content = contentInput.value.trim();
  if (!title) return;
  const btn = modalSave;
  btn.disabled = true;
  btn.textContent = 'Saving...';
  try {
    if (editingId) {
      await api('PUT', `${API}/${editingId}`, { title, content });
      showToast('Note updated');
    } else {
      await api('POST', API, { title, content });
      showToast('Note created');
    }
    closeModal();
    loadNotes();
  } catch (e) {
    showToast('Failed to save note', true);
  } finally {
    btn.disabled = false;
    btn.textContent = editingId ? 'Save' : 'Create';
  }
});

$('newNoteBtn').addEventListener('click', openNew);
$('modalClose').addEventListener('click', closeModal);
$('modalCancel').addEventListener('click', closeModal);
modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

$('deleteConfirm').addEventListener('click', async () => {
  if (!deleteId) return;
  try {
    await api('DELETE', `${API}/${deleteId}`);
    showToast('Note deleted');
    closeDelete();
    loadNotes();
  } catch (e) {
    showToast('Failed to delete note', true);
  }
});
$('deleteClose').addEventListener('click', closeDelete);
$('deleteCancel').addEventListener('click', closeDelete);
deleteModal.addEventListener('click', e => { if (e.target === deleteModal) closeDelete(); });

// Keyboard shortcuts
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    if (deleteModal.classList.contains('active')) closeDelete();
    else if (modal.classList.contains('active')) closeModal();
  }
});

// --- Init ---
loadNotes();
