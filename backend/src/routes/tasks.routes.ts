import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma';
import { requireAuth } from '../middleware/auth.middleware';

const router = Router();

// All task routes require authentication
router.use(requireAuth);

type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';
const VALID_STATUSES: TaskStatus[] = ['PENDING', 'IN_PROGRESS', 'COMPLETED'];

const createTaskSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200, 'Title too long'),
  description: z.string().optional(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']).optional(),
});

const updateTaskSchema = z.object({
  title: z.string().min(1).max(200).optional(),
  description: z.string().optional().nullable(),
  status: z.enum(['PENDING', 'IN_PROGRESS', 'COMPLETED']).optional(),
});

// GET /tasks - paginated, filtered, searchable
router.get('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user!.userId;
    const page = Math.max(1, parseInt(req.query.page as string || '1', 10));
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit as string || '10', 10)));
    const skip = (page - 1) * limit;
    const search = (req.query.search as string) || '';
    const statusFilter = req.query.status as string;

    const where = {
      userId,
      ...(search ? { title: { contains: search } } : {}),
      ...(statusFilter && VALID_STATUSES.includes(statusFilter as TaskStatus)
        ? { status: statusFilter }
        : {}),
    };

    const [tasks, total] = await Promise.all([
      prisma.task.findMany({ where, orderBy: { createdAt: 'desc' }, skip, take: limit }),
      prisma.task.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);
    res.json({
      tasks,
      pagination: {
        page, limit, total, totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('GET /tasks error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /tasks
router.post('/', async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = createTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0].message });
      return;
    }
    const task = await prisma.task.create({
      data: { ...parsed.data, userId: req.user!.userId },
    });
    res.status(201).json(task);
  } catch (error) {
    console.error('POST /tasks error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /tasks/:id
router.get('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const task = await prisma.task.findUnique({ where: { id: req.params.id } });
    if (!task) { res.status(404).json({ error: 'Task not found' }); return; }
    if (task.userId !== req.user!.userId) { res.status(403).json({ error: 'Forbidden' }); return; }
    res.json(task);
  } catch (error) {
    console.error('GET /tasks/:id error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /tasks/:id
router.patch('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = await prisma.task.findUnique({ where: { id: req.params.id } });
    if (!existing) { res.status(404).json({ error: 'Task not found' }); return; }
    if (existing.userId !== req.user!.userId) { res.status(403).json({ error: 'Forbidden' }); return; }

    const parsed = updateTaskSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.errors[0].message });
      return;
    }
    const task = await prisma.task.update({ where: { id: req.params.id }, data: parsed.data });
    res.json(task);
  } catch (error) {
    console.error('PATCH /tasks/:id error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /tasks/:id
router.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = await prisma.task.findUnique({ where: { id: req.params.id } });
    if (!existing) { res.status(404).json({ error: 'Task not found' }); return; }
    if (existing.userId !== req.user!.userId) { res.status(403).json({ error: 'Forbidden' }); return; }
    await prisma.task.delete({ where: { id: req.params.id } });
    res.json({ message: 'Task deleted successfully' });
  } catch (error) {
    console.error('DELETE /tasks/:id error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PATCH /tasks/:id/toggle
router.patch('/:id/toggle', async (req: Request, res: Response): Promise<void> => {
  try {
    const existing = await prisma.task.findUnique({ where: { id: req.params.id } });
    if (!existing) { res.status(404).json({ error: 'Task not found' }); return; }
    if (existing.userId !== req.user!.userId) { res.status(403).json({ error: 'Forbidden' }); return; }

    const cycle: Record<TaskStatus, TaskStatus> = {
      PENDING: 'IN_PROGRESS',
      IN_PROGRESS: 'COMPLETED',
      COMPLETED: 'PENDING',
    };
    const newStatus = cycle[existing.status as TaskStatus] ?? 'PENDING';
    const task = await prisma.task.update({ where: { id: req.params.id }, data: { status: newStatus } });
    res.json(task);
  } catch (error) {
    console.error('PATCH /tasks/:id/toggle error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export default router;
