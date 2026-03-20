import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getAuthUser } from '@/lib/auth';

export async function POST(req: NextRequest) {
  try {
    const user = getAuthUser(req);

    if (user) {
      // Clear the refresh token from DB
      await prisma.user.update({
        where: { id: user.userId },
        data: { refreshToken: null },
      }).catch(() => {}); // Silently fail if user not found
    }

    const response = NextResponse.json({ message: 'Logged out successfully' });

    // Clear cookie
    response.cookies.set('refreshToken', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 0,
      path: '/',
    });

    return response;
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
