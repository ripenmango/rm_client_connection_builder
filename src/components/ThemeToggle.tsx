import { Sun, Moon } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { cn } from '@/lib/utils';

interface ThemeToggleProps {
  collapsed?: boolean;
  className?: string;
}

export function ThemeToggle({ collapsed = false, className }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  if (collapsed) {
    return (
      <button
        onClick={toggleTheme}
        aria-label="Toggle theme"
        title={isDark ? 'Switch to day mode' : 'Switch to night mode'}
        className={cn(
          'w-full flex items-center justify-center px-2.5 py-2 rounded-md text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors',
          className
        )}
      >
        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
      </button>
    );
  }

  return (
    <button
      onClick={toggleTheme}
      aria-label="Toggle theme"
      className={cn(
        'w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-md text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors',
        className
      )}
    >
      <span className="flex items-center gap-2.5">
        {isDark ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
        <span>{isDark ? 'Night mode' : 'Day mode'}</span>
      </span>
      <span
        className={cn(
          'relative inline-flex h-4 w-7 items-center rounded-full transition-colors',
          isDark ? 'bg-sidebar-accent' : 'bg-primary'
        )}
      >
        <span
          className={cn(
            'inline-block h-3 w-3 transform rounded-full bg-background transition-transform',
            isDark ? 'translate-x-0.5' : 'translate-x-3.5'
          )}
        />
      </span>
    </button>
  );
}
