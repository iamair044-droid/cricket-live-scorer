'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { 
  Home, 
  Trophy, 
  Users, 
  Play, 
  BarChart3,
  Settings,
  Plus
} from 'lucide-react';

const navItems = [
  { href: '/', icon: Home, label: 'Home' },
  { href: '/tournaments', icon: Trophy, label: 'Tournaments' },
  { href: '/teams', icon: Users, label: 'Teams' },
  { href: '/matches', icon: Play, label: 'Matches' },
  { href: '/stats', icon: BarChart3, label: 'Stats' },
];

export function BottomNav() {
  const pathname = usePathname();
  
  // Hide nav on scoring screen
  if (pathname.includes('/score')) {
    return null;
  }

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 glass-header safe-area-bottom">
      <div className="flex items-center justify-around h-16 max-w-lg mx-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href || 
            (item.href !== '/' && pathname.startsWith(item.href));
          
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center gap-1 w-16 h-full tap-target',
                'transition-colors duration-200',
                isActive 
                  ? 'text-primary' 
                  : 'text-muted-foreground hover:text-foreground'
              )}
            >
              <item.icon className="h-5 w-5" />
              <span className="text-[10px] font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

export function TopHeader({ 
  title, 
  showBack = false,
  rightAction,
}: { 
  title: string; 
  showBack?: boolean;
  rightAction?: React.ReactNode;
}) {
  const router = useRouter();
  
  return (
    <header className="sticky top-0 z-40 glass-header safe-area-top">
      <div className="flex items-center justify-between h-14 px-4 max-w-lg mx-auto">
        <div className="flex items-center gap-3">
          {showBack && (
            <button 
              onClick={() => router.back()}
              className="p-2 -ml-2 tap-target rounded-lg hover:bg-secondary"
              aria-label="Go back"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
              </svg>
            </button>
          )}
          <h1 className="text-lg font-semibold truncate">{title}</h1>
        </div>
        {rightAction}
      </div>
    </header>
  );
}

export function FloatingActionButton({ href, onClick }: { href?: string; onClick?: () => void }) {
  const className = cn(
    'fixed right-4 bottom-20 z-40',
    'w-14 h-14 rounded-full',
    'bg-primary text-primary-foreground',
    'flex items-center justify-center',
    'shadow-lg shadow-primary/25',
    'transition-transform duration-200',
    'hover:scale-105 active:scale-95',
    'tap-target'
  );

  if (href) {
    return (
      <Link href={href} className={className} aria-label="Add new">
        <Plus className="h-6 w-6" />
      </Link>
    );
  }

  return (
    <button onClick={onClick} className={className} aria-label="Add new">
      <Plus className="h-6 w-6" />
    </button>
  );
}

export function SettingsButton() {
  return (
    <Link 
      href="/settings" 
      className="p-2 tap-target rounded-lg hover:bg-secondary"
    >
      <Settings className="h-5 w-5" />
    </Link>
  );
}
