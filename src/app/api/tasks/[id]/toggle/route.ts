import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, unauthorized, notFound, forbidden } from '@/lib/auth';

type TaskStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

// PATCH /api/tasks/:id/toggle
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = getAuthUser(req);
    if (!user) return unauthorized();

    const { id } = await params;
    const existingTask = await prisma.task.findUnique({ where: { id } });

    if (!existingTask) return notFound('Task not found');
    if (existingTask.userId !== user.userId) return forbidden();

    // Cycle through statuses: PENDING -> IN_PROGRESS -> COMPLETED -> PENDING
    const statusCycle: Record<TaskStatus, TaskStatus> = {
      PENDING: 'IN_PROGRESS',
      IN_PROGRESS: 'COMPLETED',
      COMPLETED: 'PENDING',
    };

    const newStatus = statusCycle[existingTask.status as TaskStatus] ?? 'PENDING';

    const task = await prisma.task.update({
      where: { id },
      data: { status: newStatus },
    });

    return NextResponse.json(task);
  } catch (error) {
    console.error('PATCH /tasks/:id/toggle error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
