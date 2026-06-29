import { DeliveryLayout } from '@/components/delivery/DeliveryLayout';
import { PickupCard } from '@/components/delivery/PickupCard';
import { useAssignedPickups, useUpdatePickupStatus } from '@/hooks/useDeliveryPartner';
import { Skeleton } from '@/components/ui/skeleton';
import { Package } from 'lucide-react';

export default function AssignedPickups() {
  const { data: pickups, isLoading } = useAssignedPickups();
  const updateStatus = useUpdatePickupStatus();
  
  const activePickups = pickups?.filter(p => p.status !== 'delivered' && p.status !== 'cancelled') || [];

  return (
    <DeliveryLayout>
      <div className="space-y-6 pb-20 md:pb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Assigned Pickups</h1>
          <p className="text-muted-foreground">{activePickups.length} active pickups</p>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-48 rounded-xl" />
            <Skeleton className="h-48 rounded-xl" />
          </div>
        ) : activePickups.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="bg-secondary rounded-full p-6 mb-4">
              <Package className="h-12 w-12 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">No Active Pickups</h3>
            <p className="text-muted-foreground mt-1">New assignments will appear here</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activePickups.map((pickup) => (
              <PickupCard
                key={pickup.id}
                pickup={pickup}
                onAccept={() => updateStatus.mutate({ pickupId: pickup.id, status: 'accepted' })}
                onMarkPicked={() => updateStatus.mutate({ pickupId: pickup.id, status: 'picked' })}
                onMarkDelivered={() => updateStatus.mutate({ pickupId: pickup.id, status: 'delivered' })}
                isLoading={updateStatus.isPending}
              />
            ))}
          </div>
        )}
      </div>
    </DeliveryLayout>
  );
}
