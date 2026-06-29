import { DeliveryLayout } from '@/components/delivery/DeliveryLayout';
import { PickupCard } from '@/components/delivery/PickupCard';
import { usePickupHistory } from '@/hooks/useDeliveryPartner';
import { Skeleton } from '@/components/ui/skeleton';
import { History } from 'lucide-react';

export default function PickupHistoryPage() {
  const { data: pickups, isLoading } = usePickupHistory();

  return (
    <DeliveryLayout>
      <div className="space-y-6 pb-20 md:pb-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Pickup History</h1>
          <p className="text-muted-foreground">{pickups?.length || 0} completed pickups</p>
        </div>

        {isLoading ? (
          <div className="space-y-4">
            <Skeleton className="h-48 rounded-xl" />
            <Skeleton className="h-48 rounded-xl" />
          </div>
        ) : pickups?.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <div className="bg-secondary rounded-full p-6 mb-4">
              <History className="h-12 w-12 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground">No History Yet</h3>
            <p className="text-muted-foreground mt-1">Completed pickups will appear here</p>
          </div>
        ) : (
          <div className="space-y-4">
            {pickups?.map((pickup) => (
              <PickupCard key={pickup.id} pickup={pickup} showActions={false} />
            ))}
          </div>
        )}
      </div>
    </DeliveryLayout>
  );
}
