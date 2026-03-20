'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import TaskItem from '@/components/TaskItem';
import TaskModal, { type Task, type TaskStatus } from '@/components/TaskModal';
import { ToastContainer, useToast } from '@/components/Toast';

const TASK_STATUSES: { label: string; value: string }[] = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'In Progress', value: 'IN_PROGRESS' },
  { label: 'Completed', value: 'COMPLETED' },
];

const LIMIT = 8;

interface Pagination {
  page: number;
  totalPages: number;
  total: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export default function TasksPage() {
  const { user, isLoading: authLoading, getValidToken } = useAuth();
  const router = useRouter();
  const { toasts, addToast, removeToast } = useToast();

  const [tasks, setTasks] = useState<Task[]>([]);
  const [pagination, setPagination] = useState<Pagination>({
    page: 1, totalPages: 1, total: 0, hasNext: false, hasPrev: false,
  });
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [isLoadingTasks, setIsLoadingTasks] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [searchInput, setSearchInput] = useState('');

  // Redirect if not authenticated after loading
  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [authLoading, user, router]);

  const fetchTasks = useCallback(async () => {
    const token = await getValidToken();
    if (!token) return;
    setIsLoadingTasks(true);
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: String(LIMIT),
        ...(search ? { search } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      });
      const res = await fetch(`/api/tasks?${params}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error('Failed to fetch tasks');
      const data = await res.json();
      setTasks(data.tasks);
      setPagination(data.pagination);
    } catch {
      addToast('Failed to load tasks', 'error');
    } finally {
      setIsLoadingTasks(false);
    }
  }, [page, search, statusFilter, getValidToken, addToast]);

  useEffect(() => {
    if (user) fetchTasks();
  }, [user, fetchTasks]);

  // Debounce search
  const handleSearchChange = (val: string) => {
    setSearchInput(val);
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      setSearch(val);
      setPage(1);
    }, 400);
  };

  const handleFilterChange = (val: string) => {
    setStatusFilter(val);
    setPage(1);
  };

  // CRUD operations
  const handleCreate = async (data: { title: string; description: string; status: TaskStatus }) => {
    const token = await getValidToken();
    if (!token) throw new Error('Not authenticated');
    const res = await fetch('/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to create task');
    }
    addToast('Task created successfully!', 'success');
    setModalOpen(false);
    setPage(1);
    await fetchTasks();
  };

  const handleUpdate = async (data: { title: string; description: string; status: TaskStatus }) => {
    if (!editingTask) return;
    const token = await getValidToken();
    if (!token) throw new Error('Not authenticated');
    const res = await fetch(`/api/tasks/${editingTask.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Failed to update task');
    }
    addToast('Task updated!', 'success');
    setEditingTask(null);
    await fetchTasks();
  };

  const handleDelete = async (id: string) => {
    if (deleteConfirm !== id) {
      setDeleteConfirm(id);
      setTimeout(() => setDeleteConfirm(null), 3000); // auto-cancel after 3s
      return;
    }
    const token = await getValidToken();
    if (!token) return;
    try {
      const res = await fetch(`/api/tasks/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      addToast('Task deleted.', 'info');
      setDeleteConfirm(null);
      await fetchTasks();
    } catch {
      addToast('Failed to delete task', 'error');
    }
  };

  const handleToggle = async (id: string) => {
    const token = await getValidToken();
    if (!token) return;
    try {
      const res = await fetch(`/api/tasks/${id}/toggle`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error();
      // Optimistically update
      setTasks(prev =>
        prev.map(t => {
          if (t.id !== id) return t;
          const cycle: Record<TaskStatus, TaskStatus> = {
            PENDING: 'IN_PROGRESS', IN_PROGRESS: 'COMPLETED', COMPLETED: 'PENDING',
          };
          return { ...t, status: cycle[t.status] };
        })
      );
    } catch {
      addToast('Failed to update status', 'error');
    }
  };

  // Stats
  const pending = tasks.filter(t => t.status === 'PENDING').length;
  const inProgress = tasks.filter(t => t.status === 'IN_PROGRESS').length;
  const completed = tasks.filter(t => t.status === 'COMPLETED').length;

  if (authLoading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh' }}>
        <span className="spinner" style={{ width: 40, height: 40, borderWidth: 3 }} />
      </div>
    );
  }

  if (!user) return null;

  return (
    <>
      <Navbar />
      <main className="dashboard">
        <div className="container">
          {/* Header */}
          <div className="dashboard__header">
            <div className="dashboard__title">
              <h1>My Tasks</h1>
              <p>{pagination.total} task{pagination.total !== 1 ? 's' : ''} in total</p>
            </div>
            <button
              id="add-task-btn"
              className="btn btn--primary"
              onClick={() => { setEditingTask(null); setModalOpen(true); }}
              style={{ alignSelf: 'flex-start' }}
            >
              ＋ New Task
            </button>
          </div>

          {/* Stats */}
          <div className="stats-bar">
            <div className="stat-card">
              <div className="stat-card__icon stat-card__icon--amber">🕐</div>
              <div>
                <div className="stat-card__value">{pending}</div>
                <div className="stat-card__label">Pending</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-card__icon stat-card__icon--blue">⚡</div>
              <div>
                <div className="stat-card__value">{inProgress}</div>
                <div className="stat-card__label">In Progress</div>
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-card__icon stat-card__icon--green">✅</div>
              <div>
                <div className="stat-card__value">{completed}</div>
                <div className="stat-card__label">Completed</div>
              </div>
            </div>
          </div>

          {/* Toolbar */}
          <div className="toolbar">
            <div className="toolbar__search">
              <span className="toolbar__search-icon">🔍</span>
              <input
                id="task-search"
                type="text"
                className="form-input"
                placeholder="Search tasks by title…"
                value={searchInput}
                onChange={e => handleSearchChange(e.target.value)}
                aria-label="Search tasks"
              />
            </div>

            {TASK_STATUSES.map(s => (
              <button
                key={s.value}
                className={`filter-btn ${statusFilter === s.value ? 'active' : ''}`}
                onClick={() => handleFilterChange(s.value)}
                aria-pressed={statusFilter === s.value}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Task List */}
          {isLoadingTasks ? (
            <div>
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="skeleton skeleton-task" />
              ))}
            </div>
          ) : tasks.length === 0 ? (
            <div className="empty-state">
              <div className="empty-state__icon">📝</div>
              <h2 className="empty-state__title">
                {search || statusFilter ? 'No matching tasks' : 'No tasks yet'}
              </h2>
              <p className="empty-state__subtitle">
                {search || statusFilter
                  ? 'Try adjusting your search or filter.'
                  : 'Create your first task to get started!'}
              </p>
              {!search && !statusFilter && (
                <button
                  className="btn btn--primary"
                  onClick={() => { setEditingTask(null); setModalOpen(true); }}
                >
                  ＋ Create first task
                </button>
              )}
            </div>
          ) : (
            <div className="task-list" role="list">
              {tasks.map(task => (
                <TaskItem
                  key={task.id}
                  task={task}
                  onEdit={t => { setEditingTask(t); setModalOpen(true); }}
                  onDelete={handleDelete}
                  onToggle={handleToggle}
                />
              ))}
            </div>
          )}

          {/* Delete Confirmation Notice */}
          {deleteConfirm && (
            <div
              style={{
                position: 'fixed',
                bottom: 'var(--sp-6)',
                left: '50%',
                transform: 'translateX(-50%)',
                background: 'var(--bg-card)',
                border: '1px solid rgba(239,68,68,0.4)',
                borderRadius: 'var(--radius-lg)',
                padding: 'var(--sp-4) var(--sp-6)',
                boxShadow: 'var(--shadow-lg)',
                zIndex: 999,
                display: 'flex',
                alignItems: 'center',
                gap: 'var(--sp-4)',
                fontSize: 'var(--fs-sm)',
              }}
            >
              <span>⚠️ Click delete again to confirm</span>
              <button className="btn btn--ghost btn--sm" onClick={() => setDeleteConfirm(null)}>
                Cancel
              </button>
            </div>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && !isLoadingTasks && (
            <nav className="pagination" aria-label="Task pagination">
              <span className="pagination__info">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <button
                className="pagination__btn"
                onClick={() => setPage(1)}
                disabled={!pagination.hasPrev}
                aria-label="First page"
              >
                «
              </button>
              <button
                className="pagination__btn"
                onClick={() => setPage(p => p - 1)}
                disabled={!pagination.hasPrev}
                aria-label="Previous page"
              >
                ‹
              </button>

              {Array.from({ length: Math.min(5, pagination.totalPages) }, (_, i) => {
                const start = Math.max(1, Math.min(pagination.page - 2, pagination.totalPages - 4));
                const p = start + i;
                return (
                  <button
                    key={p}
                    className={`pagination__btn ${pagination.page === p ? 'active' : ''}`}
                    onClick={() => setPage(p)}
                    aria-label={`Page ${p}`}
                    aria-current={pagination.page === p ? 'page' : undefined}
                  >
                    {p}
                  </button>
                );
              })}

              <button
                className="pagination__btn"
                onClick={() => setPage(p => p + 1)}
                disabled={!pagination.hasNext}
                aria-label="Next page"
              >
                ›
              </button>
              <button
                className="pagination__btn"
                onClick={() => setPage(pagination.totalPages)}
                disabled={!pagination.hasNext}
                aria-label="Last page"
              >
                »
              </button>
            </nav>
          )}
        </div>
      </main>

      {/* Modal */}
      {modalOpen && (
        <TaskModal
          task={editingTask}
          onClose={() => { setModalOpen(false); setEditingTask(null); }}
          onSave={editingTask ? handleUpdate : handleCreate}
        />
      )}

      <ToastContainer toasts={toasts} onRemove={removeToast} />
    </>
  );
}
