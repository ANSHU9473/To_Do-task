'use client';

import type { Task, TaskStatus } from './TaskModal';

interface TaskItemProps {
  task: Task;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => void;
  onToggle: (id: string) => void;
}

const STATUS_LABEL: Record<TaskStatus, string> = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};

const STATUS_CLASS: Record<TaskStatus, string> = {
  PENDING: 'badge--pending',
  IN_PROGRESS: 'badge--in_progress',
  COMPLETED: 'badge--completed',
};

const TOGGLE_CLASS: Record<TaskStatus, string> = {
  PENDING: '',
  IN_PROGRESS: 'in-progress',
  COMPLETED: 'completed',
};

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function TaskItem({ task, onEdit, onDelete, onToggle }: TaskItemProps) {
  return (
    <div
      className={`task-item${task.status === 'COMPLETED' ? ' task-item--completed' : ''}`}
      role="listitem"
    >
      <div className="task-item__toggle">
        <button
          className={`toggle-btn ${TOGGLE_CLASS[task.status]}`}
          onClick={() => onToggle(task.id)}
          title={`Status: ${STATUS_LABEL[task.status]} — click to advance`}
          aria-label={`Toggle status of: ${task.title}`}
        >
          {task.status === 'COMPLETED' ? '✓' : task.status === 'IN_PROGRESS' ? '◐' : ''}
        </button>
      </div>

      <div className="task-item__content">
        <div className="task-item__title">{task.title}</div>
        {task.description && (
          <div className="task-item__description">{task.description}</div>
        )}
        <div className="task-item__meta">
          <span className={`badge ${STATUS_CLASS[task.status]}`}>
            {STATUS_LABEL[task.status]}
          </span>
          <span className="task-item__date">Created {formatDate(task.createdAt)}</span>
        </div>
      </div>

      <div className="task-item__actions">
        <button
          className="btn btn--ghost btn--sm"
          onClick={() => onEdit(task)}
          aria-label={`Edit task: ${task.title}`}
          title="Edit"
        >
          ✏️
        </button>
        <button
          className="btn btn--danger btn--sm"
          onClick={() => onDelete(task.id)}
          aria-label={`Delete task: ${task.title}`}
          title="Delete"
        >
          🗑
        </button>
      </div>
    </div>
  );
}
