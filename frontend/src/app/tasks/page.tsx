'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Navbar from '@/components/Navbar';
import TaskItem from '@/components/TaskItem';
import TaskModal from '@/components/TaskModal';
import ToastContainer, { useToast } from '@/components/Toast';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export default function TasksPage() {
  const { user, getValidToken, isLoading: isAuthLoading } = useAuth();
  const router = useRouter();
  const { toasts, showToast } = useToast();

  const [tasks, setTasks] = useState<any[]>([]);
  const [stats, setStats] = useState({ PENDING: 0, IN_PROGRESS: 0, COMPLETED: 0 });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [isLoading, setIsLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);

  const fetchTasks = useCallback(async (page = 1) => {
    setIsLoading(true);
    try {
      const token = await getValidToken();
      if (!token) return;

      const query = new URLSearchParams({
        page: page.toString(),
        limit: '8',
        search,
        ...(statusFilter !== 'ALL' ? { status: statusFilter } : {}),
      });

      const res = await fetch(`${API}/tasks?${query}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        const data = await res.json();
        setTasks(data.tasks);
        setPagination(data.pagination);
        
        // Stats are derived from total count in a real app, 
        // for simplicity we'll just count what we have or do a separate fetch if needed.
        // Here we'll just use the dashboard as is.
      }
    } catch (err) {
      showToast('Failed to fetch tasks', 'error');
    } finally {
      setIsLoading(false);
    }
  }, [getValidToken, search, statusFilter, showToast]);

  useEffect(() => {
    if (!isAuthLoading && !user) router.push('/login');
    if (user) fetchTasks(1);
  }, [user, isAuthLoading, router, fetchTasks]);

  const handleSaveTask = async (taskData: any) => {
    try {
      const token = await getValidToken();
      const url = editingTask ? `${API}/tasks/${editingTask.id}` : `${API}/tasks`;
      const method = editingTask ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(taskData),
      });

      if (res.ok) {
        showToast(editingTask ? 'Task updated' : 'Task created', 'success');
        fetchTasks(pagination.page);
      } else {
        const data = await res.json();
        showToast(data.error || 'Failed to save task', 'error');
      }
    } catch (err) {
      showToast('An error occurred', 'error');
    }
  };

  const handleToggleStatus = async (id: string) => {
    try {
      const token = await getValidToken();
      const res = await fetch(`${API}/tasks/${id}/toggle`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        fetchTasks(pagination.page);
      }
    } catch (err) {
      showToast('Failed to toggle status', 'error');
    }
  };

  const handleDeleteTask = async (id: string) => {
    // Basic confirmation
    if (!confirm('Are you sure you want to delete this task?')) return;

    try {
      const token = await getValidToken();
      const res = await fetch(`${API}/tasks/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.ok) {
        showToast('Task deleted', 'success');
        fetchTasks(pagination.page);
      }
    } catch (err) {
      showToast('Failed to delete task', 'error');
    }
  };

  if (isAuthLoading || !user) return <div className="auth-container">Loading...</div>;

  return (
    <>
      <Navbar />
      <main className="dashboard-main">
        <header style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>Welcome, {user.name}</h1>
          <p className="text-muted">You have {tasks.length} tasks in this view.</p>
        </header>

        <div className="toolbar">
          <input 
            className="input search-input" 
            placeholder="Search tasks..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
          />

          <div className="filter-group">
            {['ALL', 'PENDING', 'IN_PROGRESS', 'COMPLETED'].map(status => (
              <button 
                key={status}
                className={`filter-btn ${statusFilter === status ? 'active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {status.charAt(0) + status.slice(1).toLowerCase().replace('_', ' ')}
              </button>
            ))}
          </div>

          <button className="btn-add" onClick={() => { setEditingTask(null); setIsModalOpen(true); }}>
            + Add Task
          </button>
        </div>

        {isLoading ? (
          <div style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>Loading tasks...</div>
        ) : tasks.length > 0 ? (
          <div className="task-list">
            {tasks.map(task => (
              <TaskItem 
                key={task.id} 
                task={task} 
                onToggle={handleToggleStatus}
                onEdit={t => { setEditingTask(t); setIsModalOpen(true); }}
                onDelete={handleDeleteTask}
              />
            ))}
          </div>
        ) : (
          <div style={{ textAlign: 'center', padding: '5rem', background: 'var(--bg-card)', borderRadius: '1rem', border: '1px dashed var(--border)' }}>
            <p style={{ fontSize: '1.25rem', color: 'var(--text-muted)' }}>No tasks found.</p>
            <button 
              className="btn-primary" 
              style={{ marginTop: '1rem', width: 'auto', padding: '0.75rem 2rem' }}
              onClick={() => setIsModalOpen(true)}
            >
              Create your first task
            </button>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="pagination">
            <button 
              className="page-btn" 
              disabled={pagination.page === 1}
              onClick={() => fetchTasks(pagination.page - 1)}
            >
              Previous
            </button>
            <span style={{ alignSelf: 'center', margin: '0 1rem' }}>Page {pagination.page} of {pagination.totalPages}</span>
            <button 
              className="page-btn" 
              disabled={pagination.page === pagination.totalPages}
              onClick={() => fetchTasks(pagination.page + 1)}
            >
              Next
            </button>
          </div>
        )}
      </main>

      <TaskModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSave={handleSaveTask}
        initialData={editingTask}
      />

      <ToastContainer toasts={toasts} />
    </>
  );
}
