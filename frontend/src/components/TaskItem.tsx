'use client';

interface Task {
  id: string;
  title: string;
  description?: string;
  status: string;
}

interface TaskItemProps {
  task: Task;
  onToggle: (id: string) => Promise<void>;
  onEdit: (task: Task) => void;
  onDelete: (id: string) => Promise<void>;
}

export default function TaskItem({ task, onToggle, onEdit, onDelete }: TaskItemProps) {
  const getStatusClass = (status: string) => {
    switch (status) {
      case 'PENDING': return 'status-pending';
      case 'IN_PROGRESS': return 'status-progress';
      case 'COMPLETED': return 'status-completed';
      default: return '';
    }
  };

  const getStatusLabel = (status: string) => {
    return status.replace('_', ' ');
  };

  return (
    <div className={`task-item ${task.status === 'COMPLETED' ? 'completed' : ''}`}>
      <div className="task-content">
        <h3 className="task-title">{task.title}</h3>
        {task.description && <p className="task-desc">{task.description}</p>}
        <span className={`status-badge ${getStatusClass(task.status)}`}>
          {getStatusLabel(task.status)}
        </span>
      </div>

      <div className="task-actions">
        <button 
          className="action-btn" 
          title="Toggle Status"
          onClick={() => onToggle(task.id)}
        >
          🔄
        </button>
        <button 
          className="action-btn" 
          title="Edit Task"
          onClick={() => onEdit(task)}
        >
          ✏️
        </button>
        <button 
          className="action-btn action-delete" 
          title="Delete Task"
          onClick={() => onDelete(task.id)}
        >
          🗑️
        </button>
      </div>
    </div>
  );
}
