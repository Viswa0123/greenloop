import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { DashboardStats, Pickup } from '@/types/database';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import {
  Package,
  Clock,
  CheckCircle2,
  Truck,
  Scale,
  ArrowRight,
  TrendingUp,
  Building2,
  BarChart3,
} from 'lucide-react';

export default function AdminDashboard() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats>({
    totalPickups: 0,
    pendingPickups: 0,
    completedPickups: 0,
    activePartners: 0,
    totalWasteCollected: 0,
  });
  const [recentPickups, setRecentPickups] = useState<Pickup[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
    
    // Set up real-time subscription for pickups
    const channel = supabase
      .channel('dashboard-pickups')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'pickups' },
        () => {
          fetchDashboardData();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchDashboardData = async () => {
    try {
      // Fetch pickup stats
      const { data: pickups, error: pickupsError } = await supabase
        .from('pickups')
        .select('*');

      if (pickupsError) throw pickupsError;

      // Fetch active delivery partners
      const { data: partners, error: partnersError } = await supabase
        .from('delivery_partners')
        .select('*')
        .eq('is_active', true);

      if (partnersError) throw partnersError;

      // Calculate stats
      const totalPickups = pickups?.length || 0;
      const pendingPickups = pickups?.filter((p) => p.status === 'pending').length || 0;
      const completedPickups = pickups?.filter((p) => p.status === 'delivered').length || 0;
      const totalWasteCollected = pickups?.reduce((sum, p) => sum + (Number(p.actual_weight) || Number(p.estimated_weight) || 0), 0) || 0;
      const activePartners = partners?.filter((p) => p.status === 'available').length || 0;

      setStats({
        totalPickups,
        pendingPickups,
        completedPickups,
        activePartners,
        totalWasteCollected,
      });

      // Get recent pickups
      const { data: recent } = await supabase
        .from('pickups')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(5);

      setRecentPickups((recent as Pickup[]) || []);
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const statCards = [
    {
      title: 'Total Pickups',
      value: stats.totalPickups,
      icon: Package,
      gradient: 'from-primary/20 to-primary/5',
      iconBg: 'bg-primary/15',
      iconColor: 'text-primary',
      trend: '+12%',
      trendUp: true,
    },
    {
      title: 'Pending',
      value: stats.pendingPickups,
      icon: Clock,
      gradient: 'from-warning/20 to-warning/5',
      iconBg: 'bg-warning/15',
      iconColor: 'text-warning',
      trend: stats.pendingPickups > 0 ? 'Action needed' : 'All clear',
      trendUp: stats.pendingPickups === 0,
    },
    {
      title: 'Completed',
      value: stats.completedPickups,
      icon: CheckCircle2,
      gradient: 'from-success/20 to-success/5',
      iconBg: 'bg-success/15',
      iconColor: 'text-success',
      trend: '+8%',
      trendUp: true,
    },
    {
      title: 'Active Partners',
      value: stats.activePartners,
      icon: Truck,
      gradient: 'from-info/20 to-info/5',
      iconBg: 'bg-info/15',
      iconColor: 'text-info',
      trend: 'Online',
      trendUp: true,
    },
    {
      title: 'Waste Collected',
      value: `${stats.totalWasteCollected.toFixed(1)} kg`,
      icon: Scale,
      gradient: 'from-primary/20 to-primary/5',
      iconBg: 'bg-primary/15',
      iconColor: 'text-primary',
      trend: '+15%',
      trendUp: true,
    },
  ];

  const actionButtons = [
    { label: 'Manage Pickups', icon: Package, path: '/admin/pickups', color: 'hover:border-primary hover:bg-primary/5' },
    { label: 'Assign Partner', icon: Truck, path: '/admin/assign-partner', color: 'hover:border-info hover:bg-info/5' },
    { label: 'Companies', icon: Building2, path: '/admin/recycling-companies', color: 'hover:border-success hover:bg-success/5' },
    { label: 'Analytics', icon: BarChart3, path: '/admin/analytics', color: 'hover:border-warning hover:bg-warning/5' },
  ];

  if (isLoading) {
    return (
      <div className="space-y-8">
        <div className="space-y-2">
          <div className="h-8 w-48 bg-muted rounded-lg animate-pulse" />
          <div className="h-4 w-72 bg-muted rounded animate-pulse" />
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-36 bg-muted rounded-2xl animate-pulse" style={{ animationDelay: `${i * 0.1}s` }} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 sm:space-y-8 w-full max-w-full overflow-x-hidden">
      {/* Welcome Section */}
      <div className="animate-fade-in-up">
        <h1 className="text-2xl lg:text-3xl font-bold text-foreground">
          Welcome back! 👋
        </h1>
        <p className="text-muted-foreground mt-1">Here's what's happening with your waste management today.</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {statCards.map((stat, index) => (
          <Card
            key={stat.title}
            className={cn(
              "relative overflow-hidden border-0 shadow-card card-interactive animate-fade-in-up",
              `stagger-${index + 1}`
            )}
          >
            <div className={cn("absolute inset-0 bg-gradient-to-br opacity-60", stat.gradient)} />
            <CardContent className="relative p-5">
              <div className={cn("icon-container mb-4", stat.iconBg)}>
                <stat.icon className={cn("w-5 h-5", stat.iconColor)} />
              </div>
              <p className="text-2xl lg:text-3xl font-bold text-foreground">{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-1 font-medium">{stat.title}</p>
              <div className={cn(
                "flex items-center gap-1 mt-3 text-xs font-medium",
                stat.trendUp ? "text-success" : "text-warning"
              )}>
                <TrendingUp className={cn("w-3 h-3", !stat.trendUp && "rotate-180")} />
                <span>{stat.trend}</span>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <div className="animate-fade-in-up stagger-3">
        <h2 className="text-lg font-semibold mb-4">Quick Actions</h2>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          {actionButtons.map((action, index) => (
            <Button
              key={action.label}
              variant="outline"
              className={cn(
                "h-auto py-5 flex-col gap-3 border-2 rounded-xl transition-all duration-300",
                action.color
              )}
              onClick={() => navigate(action.path)}
            >
              <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                <action.icon className="w-5 h-5 text-foreground" />
              </div>
              <span className="text-sm font-semibold">{action.label}</span>
            </Button>
          ))}
        </div>
      </div>

      {/* Recent Pickups */}
      <Card className="shadow-card border-0 overflow-hidden animate-fade-in-up stagger-4">
        <CardContent className="p-0">
          <div className="flex items-center justify-between p-6 border-b border-border">
            <div>
              <h2 className="text-lg font-semibold">Recent Pickups</h2>
              <p className="text-sm text-muted-foreground">Latest waste collection requests</p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-primary hover:text-primary gap-1 font-medium"
              onClick={() => navigate('/admin/pickups')}
            >
              View All
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>

          {recentPickups.length === 0 ? (
            <div className="text-center py-16 px-6">
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <Package className="w-8 h-8 text-muted-foreground/50" />
              </div>
              <h3 className="font-semibold text-foreground mb-1">No pickups yet</h3>
              <p className="text-sm text-muted-foreground">Pickup requests will appear here</p>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {recentPickups.map((pickup, index) => (
                <div
                  key={pickup.id}
                  className={cn(
                    "flex items-center justify-between p-4 hover:bg-muted/50 transition-colors animate-fade-in",
                    `stagger-${index + 1}`
                  )}
                >
                  <div className="flex items-center gap-4">
                    <div className="icon-container bg-primary/10">
                      <Package className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-semibold text-sm capitalize">{pickup.waste_type.replace('_', ' ')}</p>
                      <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                        <span className="truncate max-w-[120px] sm:max-w-[200px]">{pickup.address}</span>
                      </p>
                    </div>
                  </div>
                  <div className="text-right flex flex-col items-end gap-1">
                    <span
                      className={cn(
                        "status-badge",
                        pickup.status === 'pending' && 'bg-warning/10 text-warning',
                        pickup.status === 'delivered' && 'bg-success/10 text-success',
                        pickup.status === 'assigned' && 'bg-info/10 text-info',
                        pickup.status === 'picked' && 'bg-primary/10 text-primary',
                        !['pending', 'delivered', 'assigned', 'picked'].includes(pickup.status) && 'bg-muted text-muted-foreground'
                      )}
                    >
                      {pickup.status}
                    </span>
                    <p className="text-xs text-muted-foreground font-medium">{pickup.estimated_weight} kg</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
