import { DeliveryLayout } from '@/components/delivery/DeliveryLayout';
import { StatCard } from '@/components/delivery/StatCard';
import { QuickAction } from '@/components/delivery/QuickAction';
import { AnalyticsCharts } from '@/components/delivery/AnalyticsCharts';
import { usePickupStats, useAssignedPickups } from '@/hooks/useDeliveryPartner';
import { usePickupNotifications } from '@/hooks/usePickupNotifications';
import { ClipboardList, Map, History, User, Truck, Package, CheckCircle, Route } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function DeliveryDashboard() {
  const { data: stats, isLoading: statsLoading } = usePickupStats();
  const { data: pickups } = useAssignedPickups();
  
  // Enable push notifications
  usePickupNotifications();
  
  const pendingCount = pickups?.filter(p => p.status === 'pending' || p.status === 'accepted').length || 0;

  return (
    <DeliveryLayout>
      <div className="space-y-6 pb-20 md:pb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">Welcome back, partner!</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 gap-4">
          {statsLoading ? (
            <>
              <Skeleton className="h-28 rounded-xl" />
              <Skeleton className="h-28 rounded-xl" />
              <Skeleton className="h-28 rounded-xl" />
              <Skeleton className="h-28 rounded-xl" />
            </>
          ) : (
            <>
              <StatCard
                icon={<Truck className="h-5 w-5" />}
                label="Today's Pickups"
                value={stats?.today || 0}
                variant="primary"
              />
              <StatCard
                icon={<Package className="h-5 w-5" />}
                label="Pending"
                value={stats?.pending || 0}
                variant="warning"
              />
              <StatCard
                icon={<CheckCircle className="h-5 w-5" />}
                label="Completed"
                value={stats?.completed || 0}
                variant="success"
              />
              <StatCard
                icon={<Route className="h-5 w-5" />}
                label="Distance"
                value={`${stats?.distance || 0} km`}
                subtext="Estimated"
              />
            </>
          )}
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">Quick Actions</h2>
          <div className="grid grid-cols-2 gap-4">
            <QuickAction
              icon={ClipboardList}
              label="Assigned Pickups"
              to="/delivery/pickups"
              badge={pendingCount}
              variant="primary"
            />
            <QuickAction
              icon={Map}
              label="Map View"
              to="/delivery/map"
            />
            <QuickAction
              icon={History}
              label="Pickup History"
              to="/delivery/history"
            />
            <QuickAction
              icon={User}
              label="Profile"
              to="/delivery/profile"
            />
          </div>
        </div>

        {/* Performance Analytics */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">Performance Analytics</h2>
          <AnalyticsCharts />
        </div>
      </div>
    </DeliveryLayout>
  );
}
