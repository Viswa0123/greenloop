import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Pickup, DeliveryPartner } from '@/types/database';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Package, MapPin, Scale, Truck, CheckCircle2, User } from 'lucide-react';

export default function AssignPartner() {
  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [partners, setPartners] = useState<DeliveryPartner[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [assigningId, setAssigningId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchData();

    const channel = supabase
      .channel('assign-partner-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pickups' }, () => fetchData())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchData = async () => {
    const [pickupsRes, partnersRes] = await Promise.all([
      supabase
        .from('pickups')
        .select('*')
        .in('status', ['pending', 'assigned'])
        .order('created_at', { ascending: false }),
      supabase
        .from('delivery_partners')
        .select('*')
        .eq('is_active', true)
        .eq('status', 'available'),
    ]);

    if (!pickupsRes.error) setPickups((pickupsRes.data as Pickup[]) || []);
    if (!partnersRes.error) setPartners((partnersRes.data as DeliveryPartner[]) || []);
    setIsLoading(false);
  };

  const assignPartner = async (pickupId: string, partnerId: string) => {
    setAssigningId(pickupId);

    // Update pickup with partner and change status
    const { error: pickupError } = await supabase
      .from('pickups')
      .update({
        delivery_partner_id: partnerId,
        status: 'assigned',
      })
      .eq('id', pickupId);

    if (pickupError) {
      toast({ title: 'Error', description: 'Failed to assign partner', variant: 'destructive' });
      setAssigningId(null);
      return;
    }

    // Update partner status to busy
    await supabase
      .from('delivery_partners')
      .update({ status: 'busy' })
      .eq('id', partnerId);

    // Create notification for the user
    const pickup = pickups.find((p) => p.id === pickupId);
    if (pickup) {
      await supabase.from('notifications').insert({
        user_id: pickup.user_id,
        title: 'Partner Assigned',
        message: 'A delivery partner has been assigned to your pickup request.',
        type: 'info',
      });
    }

    toast({ title: 'Success', description: 'Partner assigned successfully' });
    setAssigningId(null);
    fetchData();
  };

  const unassignPartner = async (pickupId: string, partnerId: string | null) => {
    setAssigningId(pickupId);

    const { error } = await supabase
      .from('pickups')
      .update({
        delivery_partner_id: null,
        status: 'pending',
      })
      .eq('id', pickupId);

    if (!error && partnerId) {
      await supabase
        .from('delivery_partners')
        .update({ status: 'available' })
        .eq('id', partnerId);
    }

    toast({ title: 'Unassigned', description: 'Partner has been unassigned' });
    setAssigningId(null);
    fetchData();
  };

  const getPartnerForPickup = (partnerId: string | null) => {
    if (!partnerId) return null;
    return partners.find((p) => p.id === partnerId) || null;
  };

  const pendingPickups = pickups.filter((p) => p.status === 'pending');
  const assignedPickups = pickups.filter((p) => p.status === 'assigned');

  return (
    <div className="space-y-4 sm:space-y-6 w-screen max-w-[280px] sm:max-w-full mx-auto overflow-x-hidden animate-fade-in px-1 sm:px-0">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold">Assign Delivery Partner</h1>
        <p className="text-sm text-muted-foreground">Assign partners to pickup requests</p>
      </div>

      {/* Available Partners Count */}
      <Card className="border-0 shadow-card bg-primary/5">
        <CardContent className="p-3 sm:p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
              <Truck className="w-4 h-4 sm:w-5 sm:h-5 text-primary" />
            </div>
            <div>
              <p className="font-semibold text-sm sm:text-base">{partners.length} Partners Available</p>
              <p className="text-xs sm:text-sm text-muted-foreground">Ready to be assigned</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Pending Pickups */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <Package className="w-5 h-5 text-warning" />
          Pending Pickups ({pendingPickups.length})
        </h2>
        
        {isLoading ? (
          <div className="space-y-3">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 bg-muted rounded-xl animate-pulse" />
            ))}
          </div>
        ) : pendingPickups.length === 0 ? (
          <Card className="border-0 shadow-card">
            <CardContent className="py-8 text-center text-muted-foreground">
              <CheckCircle2 className="w-10 h-10 mx-auto mb-2 text-success/50" />
              <p>All pickups have been assigned!</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {pendingPickups.map((pickup) => (
              <Card key={pickup.id} className="border-0 shadow-card">
                <CardContent className="p-4">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start gap-3">
                      <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-warning/10 flex items-center justify-center flex-shrink-0">
                        <Package className="w-4 h-4 sm:w-5 sm:h-5 text-warning" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold text-sm sm:text-base capitalize">{pickup.waste_type.replace('_', ' ')}</p>
                        <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1">
                          <MapPin className="w-3 h-3 flex-shrink-0" />
                          <span className="truncate">{pickup.address}</span>
                        </p>
                        <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1">
                          <Scale className="w-3 h-3 flex-shrink-0" />
                          {pickup.estimated_weight} kg
                        </p>
                      </div>
                    </div>

                    <Select
                      onValueChange={(partnerId) => assignPartner(pickup.id, partnerId)}
                      disabled={assigningId === pickup.id || partners.length === 0}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select partner..." />
                      </SelectTrigger>
                      <SelectContent>
                        {partners.map((partner) => (
                          <SelectItem key={partner.id} value={partner.id}>
                            <div className="flex items-center gap-2">
                              <User className="w-3 h-3" />
                              {partner.name}
                              <span className="text-xs text-muted-foreground">
                                ({partner.vehicle_type})
                              </span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {/* Assigned Pickups */}
      <div>
        <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-info" />
          Assigned Pickups ({assignedPickups.length})
        </h2>

        {assignedPickups.length === 0 ? (
          <Card className="border-0 shadow-card">
            <CardContent className="py-8 text-center text-muted-foreground">
              <p>No assigned pickups</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {assignedPickups.map((pickup) => {
              const partner = getPartnerForPickup(pickup.delivery_partner_id);
              return (
                <Card key={pickup.id} className="border-0 shadow-card border-l-4 border-l-info">
                  <CardContent className="p-4">
                    <div className="flex flex-col gap-4">
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-info/10 flex items-center justify-center flex-shrink-0">
                          <Package className="w-4 h-4 sm:w-5 sm:h-5 text-info" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-sm sm:text-base capitalize">{pickup.waste_type.replace('_', ' ')}</p>
                          <p className="text-xs sm:text-sm text-muted-foreground truncate">{pickup.address}</p>
                          {partner && (
                            <p className="text-xs sm:text-sm text-info flex items-center gap-1 mt-1">
                              <Truck className="w-3 h-3 flex-shrink-0" />
                              Assigned to: {partner.name}
                            </p>
                          )}
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        className="w-full sm:w-auto sm:self-end"
                        onClick={() => unassignPartner(pickup.id, pickup.delivery_partner_id)}
                        disabled={assigningId === pickup.id}
                      >
                        Unassign
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
