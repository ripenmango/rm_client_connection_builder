import { Outlet, useNavigate } from 'react-router-dom';
import { NavLink } from '@/components/NavLink';
import { Plug, Menu, LogOut } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';
import { ThemeToggle } from '@/components/ThemeToggle';
import { useEmbedded } from '@/context/EmbeddedContext';

// Single nav item today -- room for a "Definitions" catalog page later if
// the provider catalog ever gets its own admin UI (see
// connectionDefinitionService.ts's docstring on the mock-data stopgap).
const navItems = [{ to: '/', icon: Plug, label: 'Connections' }];

export default function AppLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const embedded = useEmbedded();

  // Hide entirely when embedded -- the shell's own Sidebar (rm_client_core)
  // renders these same navItems as a secondary nav for whichever app tab
  // is active, and its TopMenu owns account/sign-out globally. Same
  // convention as rm_workflow_client's AppLayout.tsx -- don't reintroduce
  // "two left panels" + duplicate sign-out by making this unconditional.
  const showOwnSidebar = !embedded;

  const handleSignOut = async () => {
    await signOut();
    toast.success('Signed out');
    navigate('/auth', { replace: true });
  };

  return (
    <div className="flex min-h-screen w-full bg-background">
      {showOwnSidebar && (
        <aside
          className={`
            ${collapsed ? 'w-14' : 'w-56'} transition-all duration-200
            bg-sidebar border-r border-sidebar-border flex flex-col shrink-0
          `}
        >
          <div className="p-3 flex items-center justify-between border-b border-sidebar-border">
            {!collapsed && (
              <span className="text-sm font-bold text-sidebar-accent-foreground tracking-tight">
                RipenMango
              </span>
            )}
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setCollapsed(!collapsed)}
              className="h-7 w-7 p-0 text-sidebar-foreground hover:text-sidebar-accent-foreground hover:bg-sidebar-accent"
            >
              <Menu className="w-4 h-4" />
            </Button>
          </div>

          <nav className="flex-1 p-2 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end
                  className="flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
                  activeClassName="bg-sidebar-accent text-sidebar-accent-foreground font-medium"
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  {!collapsed && <span>{item.label}</span>}
                </NavLink>
              );
            })}
          </nav>

          <div className="p-2 border-t border-sidebar-border">
            {!collapsed && user && (
              <div className="px-2.5 py-1.5 mb-1">
                <p className="text-[10px] text-sidebar-foreground/60 uppercase tracking-wider">Signed in</p>
                <p className="text-xs text-sidebar-accent-foreground truncate">{user.email}</p>
              </div>
            )}
            <div className="mb-1">
              <ThemeToggle collapsed={collapsed} />
            </div>
            <button
              onClick={handleSignOut}
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-md text-sm text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
            >
              <LogOut className="w-4 h-4 shrink-0" />
              {!collapsed && <span>Sign out</span>}
            </button>
          </div>
        </aside>
      )}

      <main className="flex-1 flex flex-col overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
