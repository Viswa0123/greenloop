import { DeliveryLayout } from '@/components/delivery/DeliveryLayout';
import { useDeliveryPartner, useUpdateDeliveryPartner } from '@/hooks/useDeliveryPartner';
import { useAuth } from '@/contexts/AuthContext';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { User, MapPin, Star, Package, Bell } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

export default function DeliveryProfile() {
  const { user } = useAuth();
  const { data: partner, isLoading } = useDeliveryPartner();
  const updatePartner = useUpdateDeliveryPartner();

  const handleOnlineToggle = (checked: boolean) => {
    updatePartner.mutate({ is_online: checked });
  };

  if (isLoading) {
    return (
      <DeliveryLayout>
        <div className="space-y-4 pb-20 md:pb-6">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </DeliveryLayout>
    );
  }

  return (
    <DeliveryLayout>
      <div className="space-y-6 pb-20 md:pb-6">
        <h1 className="text-2xl font-bold text-foreground">Profile</h1>

        {/* Profile Card */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="h-16 w-16 rounded-full bg-primary flex items-center justify-center">
                <User className="h-8 w-8 text-primary-foreground" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">{user?.email}</h3>
                <p className="text-sm text-muted-foreground">Delivery Partner</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Stats */}
        <div className="grid grid-cols-2 gap-4">
          <Card>
            <CardContent className="pt-4 text-center">
              <Package className="h-6 w-6 mx-auto text-primary mb-2" />
              <p className="text-2xl font-bold">{partner?.total_pickups_completed || 0}</p>
              <p className="text-xs text-muted-foreground">Total Pickups</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-4 text-center">
              <Star className="h-6 w-6 mx-auto text-warning mb-2" />
              <p className="text-2xl font-bold">{partner?.rating || '5.0'}</p>
              <p className="text-xs text-muted-foreground">Rating</p>
            </CardContent>
          </Card>
        </div>

        {/* Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Settings</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <MapPin className="h-5 w-5 text-muted-foreground" />
                <Label>Service Area</Label>
              </div>
              <span className="text-sm text-muted-foreground">{partner?.service_area || 'Not set'}</span>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Bell className="h-5 w-5 text-muted-foreground" />
                <Label htmlFor="online">Availability</Label>
              </div>
              <Switch
                id="online"
                checked={partner?.is_online || false}
                onCheckedChange={handleOnlineToggle}
              />
            </div>
          </CardContent>
        </Card>
      </div>
    </DeliveryLayout>
  );
}
