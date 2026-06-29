import { ReactNode, forwardRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useDeliveryPartner } from '@/hooks/useDeliveryPartner';
import { cn } from '@/lib/utils';
import { 
  LayoutDashboard, 
  ClipboardList, 
  Map, 
  History, 
  User,
  LogOut,
  Menu,
  X
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import greenLoopLogo from '@/assets/green-loop-logo.jpg';

interface DeliveryLayoutProps {
  children: ReactNode;
}

const navItems = [
  { path: '/delivery', icon: LayoutDashboard, label: 'Dashboard' },
  { path: '/delivery/pickups', icon: ClipboardList, label: 'Assigned Pickups' },
  { path: '/delivery/map', icon: Map, label: 'Map View' },
  { path: '/delivery/history', icon: History, label: 'Pickup History' },
  { path: '/delivery/profile', icon: User, label: 'Profile' },
];

export const DeliveryLayout = forwardRef<HTMLDivElement, DeliveryLayoutProps>(
  function DeliveryLayout({ children }, ref) {
    const location = useLocation();
    const navigate = useNavigate();
    const { signOut } = useAuth();
    const { data: partner } = useDeliveryPartner();
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

    const handleSignOut = async () => {
      await signOut();
      navigate('/auth');
    };

    return (
      <div ref={ref} className="min-h-screen bg-background">
        {/* Header */}
        <header className="gradient-header text-primary-foreground sticky top-0 z-50 shadow-lg">
          <div className="container mx-auto px-4">
            <div className="flex items-center justify-between h-16">
              {/* Left section - Mobile menu button and Logo */}
              <div className="flex items-center gap-2">
                {/* Mobile menu button - Now on the left */}
                <Button
                  variant="ghost"
                  size="icon"
                  className="md:hidden text-white hover:bg-white/10"
                  onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                >
                  {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
                </Button>

                {/* Logo */}
                <Link to="/delivery" className="flex items-center gap-3">
                  <img 
                    src={greenLoopLogo} 
                    alt="Green Loop" 
                    className="h-10 w-10 rounded-full object-cover bg-white p-0.5"
                  />
                  <div className="hidden sm:block">
                    <h1 className="font-semibold text-lg">Green Loop</h1>
                    <p className="text-xs opacity-80">Delivery Partner</p>
                  </div>
                </Link>
              </div>

              {/* Desktop Nav */}
              <nav className="hidden md:flex items-center gap-1">
                {navItems.map((item) => (
                  <Link
                    key={item.path}
                    to={item.path}
                    className={cn(
                      "flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all",
                      location.pathname === item.path
                        ? "bg-white/20 text-white"
                        : "text-white/80 hover:bg-white/10 hover:text-white"
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                ))}
              </nav>

              {/* User Actions */}
              <div className="flex items-center gap-3">
                {partner?.is_online && (
                  <div className="hidden sm:flex items-center gap-2 bg-white/20 px-3 py-1 rounded-full">
                    <span className="h-2 w-2 rounded-full bg-green-400 animate-pulse" />
                    <span className="text-sm">Online</span>
                  </div>
                )}
                
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleSignOut}
                  className="text-white hover:bg-white/10"
                >
                  <LogOut className="h-5 w-5" />
                </Button>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden fixed inset-0 top-16 z-40 bg-background animate-fade-in">
            <nav className="container mx-auto px-4 py-4 space-y-2">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "flex items-center gap-3 px-4 py-3 rounded-xl text-base font-medium transition-all",
                    location.pathname === item.path
                      ? "bg-primary text-primary-foreground"
                      : "text-foreground hover:bg-secondary"
                  )}
                >
                  <item.icon className="h-5 w-5" />
                  <span>{item.label}</span>
                </Link>
              ))}
            </nav>
          </div>
        )}

        {/* Main Content */}
        <main className="container mx-auto px-4 py-6 animate-fade-in">
          {children}
        </main>

        {/* Bottom Navigation for Mobile */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-card border-t border-border z-40">
          <div className="flex items-center justify-around py-2">
            {navItems.slice(0, 4).map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className={cn(
                  "flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all",
                  location.pathname === item.path
                    ? "text-primary"
                    : "text-muted-foreground"
                )}
              >
                <item.icon className="h-5 w-5" />
                <span className="text-xs">{item.label.split(' ')[0]}</span>
              </Link>
            ))}
            <Link
              to="/delivery/profile"
              className={cn(
                "flex flex-col items-center gap-1 px-3 py-2 rounded-lg transition-all",
                location.pathname === '/delivery/profile'
                  ? "text-primary"
                  : "text-muted-foreground"
              )}
            >
              <User className="h-5 w-5" />
              <span className="text-xs">Profile</span>
            </Link>
          </div>
        </nav>
      </div>
    );
  }
);
