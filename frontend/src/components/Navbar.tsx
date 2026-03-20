'use client';

import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase();
  };

  return (
    <nav className="nav-header">
      <div className="nav-content">
        <Link href="/" className="nav-brand">
          <div className="logo-icon">✓</div>
          <span>TaskFlow</span>
        </Link>

        <div className="user-nav">
          {user ? (
            <>
              <div className="user-avatar" title={user.name}>
                {getInitials(user.name)}
              </div>
              <button onClick={logout} className="btn-logout">
                Logout
              </button>
            </>
          ) : (
            <>
              <Link href="/login" className="auth-link">Sign In</Link>
              <Link href="/register" className="btn-primary" style={{ padding: '0.5rem 1rem' }}>
                Join Now
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
