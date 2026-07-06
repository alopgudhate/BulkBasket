'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { clearToken } from '@/lib/api';

const NAV_LINKS = [
  { href: '/admin/societies', label: 'Societies' },
  { href: '/admin/society-requests', label: 'Society Requests' },
  { href: '/admin/flat-mappings', label: 'Flat Mappings' },
  { href: '/admin/catalog', label: 'Catalog' },
  { href: '/admin/vendors', label: 'Vendors' },
  { href: '/admin/distributors', label: 'Distributors' },
  { href: '/admin/activity', label: 'Activity' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  if (pathname === '/admin/login') {
    return <>{children}</>;
  }

  function handleLogout() {
    clearToken();
    router.push('/admin/login');
  }

  return (
    <div style={{ fontFamily: 'sans-serif' }}>
      <nav
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 4,
          padding: '10px 20px',
          borderBottom: '1px solid #e5e7eb',
          background: '#fafafa',
          flexWrap: 'wrap',
        }}
      >
        <span style={{ fontWeight: 700, marginRight: 16 }}>BulkBasket Admin</span>
        {NAV_LINKS.map((link) => {
          const active = pathname?.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              style={{
                padding: '6px 10px',
                borderRadius: 6,
                textDecoration: 'none',
                color: active ? '#fff' : '#333',
                background: active ? '#2563eb' : 'transparent',
                fontSize: 14,
              }}
            >
              {link.label}
            </Link>
          );
        })}
        <button
          onClick={handleLogout}
          style={{
            marginLeft: 'auto',
            padding: '6px 10px',
            borderRadius: 6,
            border: '1px solid #ddd',
            background: '#fff',
            cursor: 'pointer',
            fontSize: 14,
          }}
        >
          Log out
        </button>
      </nav>
      {children}
    </div>
  );
}
