(() => {
  'use strict';

  const PRIO_WEIGHT = { urgent: 0, high: 1, medium: 2, low: 3 };

  function renderTasks(state, filter = 'pending', sortBy = 'due', query = '') {
    const container = document.getElementById('tasksList');
    const summary = document.getElementById('tasksSummary');
    if (!container) return;
    const { escapeHtml } = window.Momento.utils;
    const { formatDateLocalized, t } = window.Momento.i18n;
    const { icon, calendar } = window.Momento;

    const total = state.tasks.length;
    const completedCount = state.tasks.filter(tk => tk.completed).length;
    const pendingCount = total - completedCount;
    if (summary) {
      summary.textContent = `${pendingCount} ${t('filterPending').toLowerCase()} · ${completedCount} ${t('filterCompleted').toLowerCase()}`;
    }

    let list = state.tasks.slice();
    if (filter === 'pending') list = list.filter(tk => !tk.completed);
    else if (filter === 'completed') list = list.filter(tk => tk.completed);

    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter(tk => `${tk.title} ${tk.description} ${tk.category} ${tk.dueDate}`.toLowerCase().includes(q));
    }

    list.sort((a, b) => {
      if (a.completed !== b.completed) return a.completed ? 1 : -1;
      if (sortBy === 'priority') {
        const diff = (PRIO_WEIGHT[a.priority] ?? 2) - (PRIO_WEIGHT[b.priority] ?? 2);
        if (diff !== 0) return diff;
      } else if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      if (a.dueDate && b.dueDate && a.dueDate !== b.dueDate) return a.dueDate.localeCompare(b.dueDate);
      if (a.dueDate && !b.dueDate) return -1;
      if (!a.dueDate && b.dueDate) return 1;
      return (PRIO_WEIGHT[a.priority] ?? 2) - (PRIO_WEIGHT[b.priority] ?? 2);
    });

    if (!list.length) {
      container.innerHTML = `<div class="empty-state">${icon('tasks', 28)}<p>${escapeHtml(t('noTasks'))}</p></div>`;
      return;
    }

    container.innerHTML = list.map(tk => {
      const col = calendar.getCategoryColor(tk.category, state.categories);
      const cat = state.categories.find(c => c.id === tk.category);
      const prioLabel = t('priority' + tk.priority.charAt(0).toUpperCase() + tk.priority.slice(1));
      return `<article class="task-row${tk.completed ? ' is-done' : ''}">` +
        `<label class="task-check-wrap"><input type="checkbox" data-toggle-task="${escapeHtml(tk.id)}" ${tk.completed ? 'checked' : ''} aria-label="Mark ${escapeHtml(tk.title)} complete"></label>` +
        `<div class="task-body">` +
        `<div class="task-top"><strong>${escapeHtml(tk.title)}</strong><span class="prio-badge prio-${tk.priority}">${escapeHtml(prioLabel)}</span></div>` +
        (tk.description ? `<p>${escapeHtml(tk.description)}</p>` : '') +
        `<div class="task-meta">` +
        (tk.dueDate ? `<button type="button" class="link-chip" data-open-day="${tk.dueDate}">${icon('calendar', 12)} ${escapeHtml(formatDateLocalized(tk.dueDate, { short: true }))}</button>` : '') +
        `<span class="cat-pill" style="--pill-color:${col}">${escapeHtml(cat ? cat.name : tk.category)}</span>` +
        `</div></div>` +
        `<div class="row-actions">` +
        `<button type="button" data-edit-task="${escapeHtml(tk.id)}" aria-label="Edit ${escapeHtml(tk.title)}">${icon('edit', 15)}</button>` +
        `<button type="button" data-delete-task="${escapeHtml(tk.id)}" aria-label="Delete ${escapeHtml(tk.title)}">${icon('trash', 15)}</button>` +
        `</div></article>`;
    }).join('');
  }

  function openTaskDialog(state, id = '') {
    const tk = id ? state.tasks.find(item => item.id === id) : null;
    const $ = elId => document.getElementById(elId);
    $('taskId').value = tk ? tk.id : '';
    $('taskDialogHeading').textContent = tk ? 'Edit task' : window.Momento.i18n.t('addTask');
    $('taskTitleInput').value = tk ? tk.title : '';
    $('taskDescInput').value = tk ? tk.description : '';
    $('taskDueInput').value = tk ? tk.dueDate : '';
    $('taskPriorityInput').value = tk ? tk.priority : 'medium';
    $('taskCategoryInput').innerHTML = window.Momento.events.renderCategoryOptions(state.categories, tk ? tk.category : 'Personal', false);
    $('deleteTaskButton').hidden = !tk;
    const dlg = $('taskDialog');
    if (typeof dlg.showModal === 'function') dlg.showModal();
    else dlg.setAttribute('open', '');
    setTimeout(() => $('taskTitleInput').focus(), 40);
  }

  function closeTaskDialog() {
    const dlg = document.getElementById('taskDialog');
    if (dlg && typeof dlg.close === 'function' && dlg.open) dlg.close();
    else if (dlg) dlg.removeAttribute('open');
  }

  function saveTaskFromForm(state, onSaved) {
    const $ = elId => document.getElementById(elId);
    const { normaliseTask, createId, parseDate } = window.Momento.utils;
    const title = $('taskTitleInput').value.trim();
    const dueDate = $('taskDueInput').value;
    if (!title) return onSaved(null, 'Please enter a task title.', true);
    if (dueDate && !parseDate(dueDate, true)) return onSaved(null, 'Due date must be within 2027.', true);
    const id = $('taskId').value;
    const existing = id ? state.tasks.find(tk => tk.id === id) : null;
    const task = normaliseTask({
      id: id || createId('tsk'),
      title,
      description: $('taskDescInput').value,
      dueDate,
      priority: $('taskPriorityInput').value,
      category: $('taskCategoryInput').value,
      completed: existing ? existing.completed : false,
      completedAt: existing ? existing.completedAt : null,
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString()
    }, state.categories);
    if (id) state.tasks = state.tasks.map(tk => tk.id === id ? task : tk);
    else state.tasks.push(task);
    closeTaskDialog();
    onSaved(task, id ? 'Task updated' : 'Task added', false);
  }

  function toggleTask(state, id) {
    const tk = state.tasks.find(item => item.id === id);
    if (!tk) return null;
    tk.completed = !tk.completed;
    tk.completedAt = tk.completed ? new Date().toISOString() : null;
    tk.updatedAt = new Date().toISOString();
    return tk;
  }

  function deleteTask(state, id) {
    const tk = state.tasks.find(item => item.id === id);
    if (!tk) return false;
    if (!window.confirm(`Delete task "${tk.title}"?`)) return false;
    state.tasks = state.tasks.filter(item => item.id !== id);
    closeTaskDialog();
    return true;
  }

  window.Momento = window.Momento || {};
  window.Momento.tasks = {
    renderTasks,
    openTaskDialog,
    closeTaskDialog,
    saveTaskFromForm,
    toggleTask,
    deleteTask
  };
})();
