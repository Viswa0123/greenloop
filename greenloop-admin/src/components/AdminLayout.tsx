import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import {
  LayoutDashboard,
  Package,
  Truck,
  Building2,
  BarChart3,
  Users,
  UserCog,
  LogOut,
  Menu,
  X,
  Bell,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { cn } from '@/lib/utils';
import greenLoopLogo from '@/assets/green-loop-logo.jpg';

const navItems = [
  { path: '/admin', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { path: '/admin/pickups', icon: Package, label: 'Pickup Management' },
  { path: '/admin/assign-partner', icon: Truck, label: 'Assign Partner' },
  { path: '/admin/recycling-companies', icon: Building2, label: 'Recycling Companies' },
  { path: '/admin/analytics', icon: BarChart3, label: 'Analytics' },
  { path: '/admin/users', icon: Users, label: 'User Activity' },
  { path: '/admin/partners', icon: UserCog, label: 'Partner Management' },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { signOut, user } = useAuth();
  const location = useLocation();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path: string, exact?: boolean) => {
    if (exact) {
      return location.pathname === path;
    }
    return location.pathname.startsWith(path);
  };

  const handleSignOut = async () => {
    await signOut();
  };

  const currentPageTitle = navItems.find(item => 
    item.exact ? location.pathname === item.path : location.pathname.startsWith(item.path)
  )?.label || 'Dashboard';

  return (
    <div className="min-h-screen w-screen max-w-full overflow-x-hidden bg-background flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-72 gradient-primary flex-col fixed h-screen shadow-xl">
        {/* Logo Section */}
        <div className="p-6 border-b border-primary-foreground/10">
          <div className="flex items-center gap-3">
            <div className="relative">
              <img 
                src={greenLoopLogo} 
                alt="Green Loop" 
                className="w-12 h-12 rounded-xl object-cover ring-2 ring-primary-foreground/20"
              />
              <div className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-success rounded-full ring-2 ring-primary" />
            </div>
            <div>
              <h1 className="font-bold text-xl text-primary-foreground tracking-tight">Green Loop</h1>
              <p className="text-xs text-primary-foreground/60 font-medium">Admin Portal</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 px-4 py-6 space-y-1.5 overflow-y-auto">
          <p className="text-xs font-semibold text-primary-foreground/40 uppercase tracking-wider px-3 mb-3">
            Main Menu
          </p>
          {navItems.map((item, index) => (
            <NavLink
              key={item.path}
              to={item.path}
              end={item.exact}
              className={cn(
                'group flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200',
                isActive(item.path, item.exact)
                  ? 'bg-primary-foreground text-primary shadow-md'
                  : 'text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground'
              )}
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <item.icon className={cn(
                "w-5 h-5 transition-transform duration-200",
                !isActive(item.path, item.exact) && "group-hover:scale-110"
              )} />
              <span className="text-sm font-medium">{item.label}</span>
              {isActive(item.path, item.exact) && (
                <div className="ml-auto w-1.5 h-1.5 rounded-full bg-primary animate-pulse-slow" />
              )}
            </NavLink>
          ))}
        </nav>

        {/* User Section */}
        <div className="p-4 border-t border-primary-foreground/10">
          <div className="flex items-center gap-3 px-3 py-2 mb-3">
            <div className="w-9 h-9 rounded-full bg-primary-foreground/20 flex items-center justify-center">
              <span className="text-sm font-semibold text-primary-foreground">
                {user?.email?.charAt(0).toUpperCase() || 'A'}
              </span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-primary-foreground truncate">Admin</p>
              <p className="text-xs text-primary-foreground/50 truncate">{user?.email || 'admin@greenloop.com'}</p>
            </div>
          </div>
          <Button
            variant="ghost"
            className="w-full justify-start gap-3 text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/10 rounded-xl py-3"
            onClick={handleSignOut}
          >
            <LogOut className="w-5 h-5" />
            <span className="font-medium">Sign Out</span>
          </Button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="lg:hidden fixed top-0 left-0 right-0 z-50 gradient-primary px-4 py-3 flex items-center justify-between shadow-lg">
        <div className="flex items-center gap-3">
          <img 
            src={greenLoopLogo} 
            alt="Green Loop" 
            className="w-9 h-9 rounded-lg object-cover ring-2 ring-primary-foreground/20"
          />
          <div>
            <span className="font-bold text-primary-foreground">Green Loop</span>
            <p className="text-[10px] text-primary-foreground/60">Admin</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="ghost"
            size="icon"
            className="text-primary-foreground hover:bg-primary-foreground/10"
          >
            <Bell className="w-5 h-5" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-primary-foreground hover:bg-primary-foreground/10"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          >
            {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </Button>
        </div>
      </div>

      {/* Mobile Menu Overlay */}
      {mobileMenuOpen && (
        <div 
          className="lg:hidden fixed inset-0 z-40 bg-foreground/60 backdrop-blur-sm animate-fade-in" 
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="absolute left-0 top-14 bottom-0 w-80 gradient-primary p-4 animate-slide-in-left shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <nav className="space-y-1.5 mt-4">
              {navItems.map((item, index) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  end={item.exact}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    'flex items-center gap-3 px-4 py-3.5 rounded-xl transition-all duration-200 animate-fade-in-up',
                    isActive(item.path, item.exact)
                      ? 'bg-primary-foreground text-primary shadow-md'
                      : 'text-primary-foreground/70 hover:bg-primary-foreground/10 hover:text-primary-foreground'
                  )}
                  style={{ animationDelay: `${index * 0.05}s` }}
                >
                  <item.icon className="w-5 h-5" />
                  <span className="text-sm font-medium">{item.label}</span>
                </NavLink>
              ))}
            </nav>

            <div className="absolute bottom-6 left-4 right-4">
              <Button
                variant="ghost"
                className="w-full justify-start gap-3 text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/10 rounded-xl py-3"
                onClick={handleSignOut}
              >
                <LogOut className="w-5 h-5" />
                <span className="font-medium">Sign Out</span>
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 lg:ml-72 pt-16 lg:pt-0">
        {/* Desktop Header */}
        <header className="hidden lg:flex items-center justify-between px-8 py-5 border-b border-border bg-card/50 backdrop-blur-sm sticky top-0 z-30">
          <div>
            <h1 className="text-xl font-bold text-foreground">{currentPageTitle}</h1>
            <p className="text-sm text-muted-foreground">Manage your waste collection operations</p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" size="icon" className="rounded-xl">
              <Search className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="icon" className="rounded-xl relative">
              <Bell className="w-4 h-4" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-destructive rounded-full ring-2 ring-card" />
            </Button>
          </div>
        </header>

        <div className="p-3 sm:p-4 lg:p-8 w-full max-w-full overflow-x-hidden">
          {children}
        </div>
      </main>
    </div>
  );
}
