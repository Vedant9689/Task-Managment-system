/* script.js
   - Clean structure: IIFE to avoid globals
   - Comments explain key parts
*/

(() => {
    // ---------- Config & constants ----------
    const STORAGE_KEY = 'tasks_v1';
    const THEME_KEY = 'pref_theme_v1';
    const toastContainer = document.getElementById('toastContainer');

    // Priority order for sorting
    const PRIORITY_ORDER = { 'High': 3, 'Medium': 2, 'Low': 1 };

    // Bootstrap modal references (initialized later)
    let taskModal, helpModal;

    // State
    let tasks = []; // array of task objects
    let isTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;

    // ---------- Utils ----------
    function $(id) {
        return document.getElementById(id);
    }


    function nowIso() {
        return new Date().toISOString();
    }

    function showToast(message, options = {}) {
        // Use Bootstrap toast to show a small transient notification (3s)
        const toastEl = document.createElement('div');
        toastEl.className = 'toast align-items-center text-bg-light';
        toastEl.role = 'status';
        toastEl.ariaLive = 'polite';
        toastEl.innerHTML = `
      <div class="d-flex">
        <div class="toast-body">${message}</div>
        <button type="button" class="btn-close me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
      </div>
    `;
        toastContainer.appendChild(toastEl);
        const bsToast = new bootstrap.Toast(toastEl, { delay: 3000 });
        bsToast.show();
        // remove after hidden
        toastEl.addEventListener('hidden.bs.toast', () => toastEl.remove());
    }

    function saveTasks() {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        $('last-saved').textContent = `Saved ${new Date().toLocaleTimeString()}`;
    }

    function loadTasks() {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            try {
                tasks = JSON.parse(raw);
            } catch (e) {
                console.error('Failed to parse tasks from storage', e);
                tasks = [];
            }
        } else {
            tasks = [];
        }
    }

    function generateId() {
        // simple id generator
        return 't_' + Math.random().toString(36).slice(2, 9);
    }

    // ---------- Rendering ----------
    function renderBoard() {
        // Get UI filters
        const searchVal = $('searchInput').value.trim().toLowerCase();
        const priorityFilter = $('priorityFilter').value;
        const sortMode = $('sortSelect').value;

        // Columns containers
        const cols = {
            'To Do': $('todo'),
            'In Progress': $('inprogress'),
            'Completed': $('completed')
        };

        // Clear columns
        Object.values(cols).forEach(c => c.innerHTML = '');

        // Filter tasks
        const filtered = tasks.filter(t => {
            if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
            if (!searchVal) return true;
            return (t.title && t.title.toLowerCase().includes(searchVal)) ||
                (t.description && t.description.toLowerCase().includes(searchVal));
        });

        // Group by status
        const grouped = { 'To Do': [], 'In Progress': [], 'Completed': [] };
        filtered.forEach(t => grouped[t.status]?.push(t));

        // Sort each group
        Object.keys(grouped).forEach(status => {
            grouped[status].sort((a, b) => {
                if (sortMode === 'due_asc' || sortMode === 'due_desc') {
                    const da = a.dueDate || '';
                    const db = b.dueDate || '';
                    if (!da && !db) return 0;
                    if (!da) return 1;
                    if (!db) return -1;
                    return (new Date(da) - new Date(db)) * (sortMode === 'due_asc' ? 1 : -1);
                } else if (sortMode === 'priority_desc') {
                    return PRIORITY_ORDER[b.priority] - PRIORITY_ORDER[a.priority];
                } else { // created_desc
                    return new Date(b.createdAt) - new Date(a.createdAt);
                }
            });
        });

        // Render cards
        Object.entries(grouped).forEach(([status, list]) => {
            const container = cols[status];
            if (!list.length) {
                // show small empty note
                const emptyNote = document.querySelector(`#${container.id} + .card-footer`);
            }
            list.forEach(task => {
                const card = createTaskCard(task);
                container.appendChild(card);
            });
        });

        // Update counters and empty state
        $('count-todo').textContent = grouped['To Do'].length;
        $('count-progress').textContent = grouped['In Progress'].length;
        $('count-completed').textContent = grouped['Completed'].length;

        // Empty banner
        const total = tasks.length;
        if (total === 0) {
            $('emptyState').classList.remove('visually-hidden');
        } else {
            $('emptyState').classList.add('visually-hidden');
        }
    }

    function createTaskCard(task) {
        const el = document.createElement('div');
        el.className = 'task-card';
        el.draggable = !isTouch;
        el.dataset.id = task.id;
        el.setAttribute('role', 'article');
        el.setAttribute('tabindex', '0');

        // meta stripe
        const meta = document.createElement('div');
        meta.className = 'task-meta ' + (task.priority === 'High' ? 'meta-high' : (task.priority === 'Medium' ? 'meta-medium' : 'meta-low'));

        // content
        const content = document.createElement('div');
        content.className = 'task-content';

        const title = document.createElement('h3');
        title.className = 'task-title';
        title.textContent = task.title;

        const desc = document.createElement('p');
        desc.className = 'task-desc';
        desc.textContent = task.description || '';

        const footer = document.createElement('div');
        footer.className = 'task-footer';

        // due date
        if (task.dueDate) {
            const due = document.createElement('small');
            const d = new Date(task.dueDate);
            due.textContent = `Due: ${d.toLocaleDateString()}`;
            footer.appendChild(due);
        }

        // created
        const created = document.createElement('small');
        created.textContent = ` • ${new Date(task.createdAt).toLocaleDateString()}`;
        created.style.marginLeft = '6px';
        created.style.color = 'var(--muted)';
        footer.appendChild(created);

        // priority badge
        const pBadge = document.createElement('span');
        pBadge.className = 'ms-2';
        if (task.priority === 'High') pBadge.innerHTML = '<span class="badge-priority-high">High</span>';
        else if (task.priority === 'Medium') pBadge.innerHTML = '<span class="badge-priority-medium">Medium</span>';
        else pBadge.innerHTML = '<span class="badge-priority-low">Low</span>';
        footer.appendChild(pBadge);

        // mobile status select
        const statusSelect = document.createElement('select');
        statusSelect.className = 'form-select form-select-sm status-select-mobile';
        ['To Do', 'In Progress', 'Completed'].forEach(s => {
            const o = document.createElement('option'); o.value = s; o.textContent = s;
            if (s === task.status) o.selected = true;
            statusSelect.appendChild(o);
        });
        statusSelect.addEventListener('change', (e) => {
            task.status = e.target.value;
            saveTasks(); renderBoard();
            showToast('Task moved (mobile)');
        });

        // actions
        const actions = document.createElement('div');
        actions.className = 'task-actions';

        const editBtn = document.createElement('button');
        editBtn.className = 'btn btn-sm btn-outline-secondary';
        editBtn.title = 'Edit';
        editBtn.innerHTML = '✏️';
        editBtn.addEventListener('click', () => openEditModal(task.id));

        const delBtn = document.createElement('button');
        delBtn.className = 'btn btn-sm btn-outline-danger';
        delBtn.title = 'Delete';
        delBtn.innerHTML = '🗑️';
        delBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (confirm('Delete this task?')) {
                tasks = tasks.filter(t => t.id !== task.id);
                saveTasks(); renderBoard();
                showToast('Task deleted');
            }
        });

        actions.appendChild(editBtn);
        actions.appendChild(delBtn);

        // assemble
        content.appendChild(title);
        content.appendChild(desc);
        content.appendChild(footer);
        content.appendChild(statusSelect);

        el.appendChild(meta);
        el.appendChild(content);
        el.appendChild(actions);

        // Drag events (desktop)
        if (!isTouch) {
            el.addEventListener('dragstart', (e) => {
                el.classList.add('dragging');
                e.dataTransfer.setData('text/plain', task.id);
                // Visual ghost
            });
            el.addEventListener('dragend', () => el.classList.remove('dragging'));
            // Double-click to edit
            el.addEventListener('dblclick', () => openEditModal(task.id));
        }

        return el;
    }

    // Column drop handlers
    function setupDragDrop() {
        const columns = document.querySelectorAll('.column');
        columns.forEach(col => {
            col.addEventListener('dragover', (e) => e.preventDefault());
            col.addEventListener('drop', (e) => {
                e.preventDefault();
                const id = e.dataTransfer.getData('text/plain');
                const task = tasks.find(t => t.id === id);
                if (task) {
                    const newStatus = col.dataset.status;
                    if (task.status !== newStatus) {
                        task.status = newStatus;
                        saveTasks();
                        renderBoard();
                        showToast('Task moved');
                    }
                }
            });
        });
    }

    // ---------- Modal & form handling ----------
    function initModals() {
        taskModal = new bootstrap.Modal(document.getElementById('taskModal'), { backdrop: 'static' });
        helpModal = new bootstrap.Modal(document.getElementById('helpModal'));
        const taskForm = document.getElementById('taskForm');

        // Create / Save tasks
        taskForm.addEventListener('submit', (e) => {
            e.preventDefault();
            // validation
            const title = $('titleInput').value.trim();
            if (!title) {
                $('titleInput').classList.add('is-invalid');
                return;
            } else {
                $('titleInput').classList.remove('is-invalid');
            }

            const id = $('taskId').value;
            const payload = {
                title,
                description: $('descInput').value.trim(),
                priority: $('priorityInput').value,
                dueDate: $('dueInput').value || null,
                status: $('statusInput').value,
            };

            if (id) {
                // update
                const idx = tasks.findIndex(t => t.id === id);
                if (idx > -1) {
                    tasks[idx] = { ...tasks[idx], ...payload };
                    showToast('Task updated');
                }
            } else {
                // create
                const newTask = {
                    id: generateId(),
                    createdAt: nowIso(),
                    ...payload
                };
                tasks.push(newTask);
                showToast('Task created');
            }

            saveTasks();
            taskModal.hide();
            renderBoard();
        });

        // Delete button inside modal
        $('deleteBtn').addEventListener('click', () => {
            const id = $('taskId').value;
            if (!id) return;
            if (confirm('Delete this task?')) {
                tasks = tasks.filter(t => t.id !== id);
                saveTasks();
                taskModal.hide();
                renderBoard();
                showToast('Task deleted');
            }
        });
    }

    function openNewModal() {
        $('taskModalLabel').textContent = 'New Task';
        $('taskId').value = '';
        $('titleInput').value = '';
        $('descInput').value = '';
        $('priorityInput').value = 'Medium';
        $('dueInput').value = '';
        $('statusInput').value = 'To Do';
        $('deleteBtn').classList.add('visually-hidden');
        taskModal.show();
        setTimeout(() => $('titleInput').focus(), 200);
    }

    function openEditModal(id) {
        const t = tasks.find(x => x.id === id);
        if (!t) return;
        $('taskModalLabel').textContent = 'Edit Task';
        $('taskId').value = t.id;
        $('titleInput').value = t.title;
        $('descInput').value = t.description || '';
        $('priorityInput').value = t.priority || 'Medium';
        $('dueInput').value = t.dueDate || '';
        $('statusInput').value = t.status || 'To Do';
        $('deleteBtn').classList.remove('visually-hidden');
        taskModal.show();
        setTimeout(() => $('titleInput').focus(), 200);
    }

    // ---------- UI wiring ----------
    function attachUI() {
        // Buttons
        $('openNewTask').addEventListener('click', openNewModal);
        $('emptyCreateBtn').addEventListener('click', openNewModal);
        $('openHelp').addEventListener('click', () => helpModal.show());
        $('darkToggle').addEventListener('click', toggleTheme);

        // Search & filters
        $('searchInput').addEventListener('input', debounce(() => renderBoard(), 200));
        $('priorityFilter').addEventListener('change', () => renderBoard());
        $('sortSelect').addEventListener('change', () => renderBoard());

        // Keyboard shortcuts
        window.addEventListener('keydown', (e) => {
            if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
                e.preventDefault(); helpModal.show(); return;
            }
            // Ctrl+N / Cmd+N
            if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key.toLowerCase() === 'n') {
                e.preventDefault(); openNewModal();
            }
            // Ctrl+Shift+D for dark mode
            if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'd') {
                e.preventDefault(); toggleTheme();
            }
        });

        // Column drop events already set in setupDragDrop
    }

    // ---------- Theme (dark mode) ----------
    function applyTheme(theme) {
        if (theme === 'dark') {
            document.documentElement.setAttribute('data-theme', 'dark');
            $('darkToggle').textContent = '☀️';
        } else {
            document.documentElement.removeAttribute('data-theme');
            $('darkToggle').textContent = '🌙';
        }
        localStorage.setItem(THEME_KEY, theme);
    }

    function toggleTheme() {
        const current = localStorage.getItem(THEME_KEY) || 'light';
        const next = current === 'dark' ? 'light' : 'dark';
        applyTheme(next);
        showToast(`Theme: ${next === 'dark' ? 'Dark' : 'Light'}`);
    }

    // ---------- Helpers ----------
    function debounce(fn, wait) {
        let t;
        return function (...args) {
            clearTimeout(t);
            t = setTimeout(() => fn.apply(this, args), wait);
        };
    }

    // ---------- Init ----------
    function init() {
        // initial small loading skeleton
        setTimeout(() => $('loadingState').setAttribute('aria-hidden', 'true'), 400);

        // init modals and UI
        initModals();
        attachUI();

        // load theme
        const savedTheme = localStorage.getItem(THEME_KEY) || 'light';
        applyTheme(savedTheme);

        // load tasks and render
        loadTasks();
        setupDragDrop();
        renderBoard();

        // show a brief startup toast
        if (tasks.length === 0) {
            showToast('Welcome! Create your first task with + New Task');
        } else {
            showToast('Tasks loaded');
        }

        // focus the search by default
        setTimeout(() => $('searchInput').focus(), 600);
    }

    // Run init when DOM is ready
    document.addEventListener('DOMContentLoaded', init);
})();
