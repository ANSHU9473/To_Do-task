import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser, unauthorized } from '@/lib/auth';

export async function GET(req: NextRequest) {
  try {
    const userPayload = getAuthUser(req);
    if (!userPayload) return unauthorized();

    const user = await prisma.user.findUnique({
      where: { id: userPayload.userId },
      select: { id: true, email: true, name: true, createdAt: true },
    });

    if (!user) return unauthorized('User not found');

    return NextResponse.json({ user });
  } catch (error) {
    console.error('GET /auth/me error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
