'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const initials = user?.name
    ? user.name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)
    : '?';

  return (
    <nav className="navbar">
      <div className="container">
        <div className="navbar__inner">
          <Link href={user ? '/tasks' : '/'} className="navbar__logo">
            <div className="navbar__logo-icon">✓</div>
            TaskFlow
          </Link>

          <div className="navbar__actions">
            {user ? (
              <div className="navbar__user">
                <span className="navbar__user-name">Hi, {user.name.split(' ')[0]}!</span>
                <div className="navbar__avatar">{initials}</div>
                <button
                  onClick={handleLogout}
                  className="btn btn--ghost btn--sm"
                  aria-label="Logout"
                >
                  Logout
                </button>
              </div>
            ) : (
              <>
                <Link href="/login" className="btn btn--ghost btn--sm">Sign in</Link>
                <Link href="/register" className="btn btn--primary btn--sm">Get started</Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
