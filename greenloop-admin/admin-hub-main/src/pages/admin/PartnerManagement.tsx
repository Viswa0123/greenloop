import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { DeliveryPartner, PartnerStatus } from '@/types/database';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { UserCog, Plus, Phone, Truck, Star, Package, Power, PowerOff, Trash2 } from 'lucide-react';

const statusColors: Record<PartnerStatus, string> = {
  available: 'bg-success/10 text-success',
  busy: 'bg-warning/10 text-warning',
  offline: 'bg-muted text-muted-foreground',
};

export default function PartnerManagement() {
  const [partners, setPartners] = useState<DeliveryPartner[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    phone: '',
    vehicle_type: '',
    license_number: '',
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchPartners();
  }, []);

  const fetchPartners = async () => {
    const { data, error } = await supabase
      .from('delivery_partners')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching partners:', error);
    } else {
      setPartners((data as DeliveryPartner[]) || []);
    }
    setIsLoading(false);
  };

  const handleSubmit = async () => {
    if (!formData.name || !formData.phone) {
      toast({ title: 'Error', description: 'Please fill required fields', variant: 'destructive' });
      return;
    }

    const { error } = await supabase.from('delivery_partners').insert({
      name: formData.name,
      phone: formData.phone,
      vehicle_type: formData.vehicle_type || null,
      license_number: formData.license_number || null,
      status: 'available' as PartnerStatus,
    });

    if (error) {
      console.error('Error creating partner:', error);
      toast({ title: 'Error', description: 'Failed to create partner', variant: 'destructive' });
    } else {
      toast({ title: 'Success', description: 'Partner created successfully' });
      setDialogOpen(false);
      setFormData({ name: '', phone: '', vehicle_type: '', license_number: '' });
      fetchPartners();
    }
  };

  const toggleActive = async (partner: DeliveryPartner) => {
    const { error } = await supabase
      .from('delivery_partners')
      .update({ is_active: !partner.is_active })
      .eq('id', partner.id);

    if (!error) {
      toast({
        title: partner.is_active ? 'Deactivated' : 'Activated',
        description: `${partner.name} has been ${partner.is_active ? 'deactivated' : 'activated'}`,
      });
      fetchPartners();
    }
  };

  const updateStatus = async (id: string, status: PartnerStatus) => {
    const { error } = await supabase
      .from('delivery_partners')
      .update({ status })
      .eq('id', id);

    if (!error) {
      toast({ title: 'Updated', description: 'Partner status updated' });
      fetchPartners();
    }
  };

  const deletePartner = async (id: string) => {
    const { error } = await supabase.from('delivery_partners').delete().eq('id', id);
    if (!error) {
      toast({ title: 'Deleted', description: 'Partner removed' });
      fetchPartners();
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 w-full max-w-full overflow-x-hidden animate-fade-in">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold">Partner Management</h1>
          <p className="text-sm text-muted-foreground">Create and manage delivery partner accounts</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="w-full sm:w-auto">
              <Plus className="w-4 h-4 mr-2" />
              Add Partner
            </Button>
          </DialogTrigger>
          <DialogContent className="mx-4 sm:mx-auto max-w-lg">
            <DialogHeader>
              <DialogTitle>Add Delivery Partner</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Name *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) => setFormData((p) => ({ ...p, name: e.target.value }))}
                  placeholder="Partner's full name"
                />
              </div>
              <div>
                <Label>Phone *</Label>
                <Input
                  value={formData.phone}
                  onChange={(e) => setFormData((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="+91-9876543210"
                />
              </div>
              <div>
                <Label>Vehicle Type</Label>
                <Select
                  value={formData.vehicle_type}
                  onValueChange={(v) => setFormData((p) => ({ ...p, vehicle_type: v }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select vehicle type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Two-Wheeler">Two-Wheeler</SelectItem>
                    <SelectItem value="Three-Wheeler">Three-Wheeler</SelectItem>
                    <SelectItem value="Mini Truck">Mini Truck</SelectItem>
                    <SelectItem value="Truck">Truck</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>License Number</Label>
                <Input
                  value={formData.license_number}
                  onChange={(e) => setFormData((p) => ({ ...p, license_number: e.target.value }))}
                  placeholder="MH01AB1234"
                />
              </div>
              <Button onClick={handleSubmit} className="w-full">
                Create Partner
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3 sm:gap-4">
        <Card className="border-0 shadow-card">
          <CardContent className="p-3 sm:p-4 text-center">
            <p className="text-xl sm:text-2xl font-bold text-success">{partners.filter((p) => p.status === 'available').length}</p>
            <p className="text-xs text-muted-foreground">Available</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-card">
          <CardContent className="p-3 sm:p-4 text-center">
            <p className="text-xl sm:text-2xl font-bold text-warning">{partners.filter((p) => p.status === 'busy').length}</p>
            <p className="text-xs text-muted-foreground">Busy</p>
          </CardContent>
        </Card>
        <Card className="border-0 shadow-card">
          <CardContent className="p-3 sm:p-4 text-center">
            <p className="text-xl sm:text-2xl font-bold text-muted-foreground">{partners.filter((p) => p.status === 'offline').length}</p>
            <p className="text-xs text-muted-foreground">Offline</p>
          </CardContent>
        </Card>
      </div>

      {/* Partners List */}
      <div className="grid gap-4 sm:grid-cols-2">
        {isLoading ? (
          [...Array(4)].map((_, i) => <div key={i} className="h-40 bg-muted rounded-xl animate-pulse" />)
        ) : partners.length === 0 ? (
          <Card className="border-0 shadow-card sm:col-span-2">
            <CardContent className="py-12 text-center text-muted-foreground">
              <UserCog className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>No partners yet</p>
            </CardContent>
          </Card>
        ) : (
          partners.map((partner) => (
            <Card
              key={partner.id}
              className={`border-0 shadow-card transition-all ${!partner.is_active ? 'opacity-60' : ''}`}
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-start gap-3 min-w-0">
                    <div className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <UserCog className="w-5 h-5 sm:w-6 sm:h-6 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-semibold text-sm sm:text-base truncate">{partner.name}</h3>
                      <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1">
                        <Phone className="w-3 h-3 flex-shrink-0" />
                        <span className="truncate">{partner.phone}</span>
                      </p>
                      {partner.vehicle_type && (
                        <p className="text-xs sm:text-sm text-muted-foreground flex items-center gap-1">
                          <Truck className="w-3 h-3 flex-shrink-0" />
                          {partner.vehicle_type}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className={`text-xs px-2 py-1 rounded-full flex-shrink-0 ${statusColors[partner.status]}`}>
                    {partner.status}
                  </span>
                </div>

                <div className="flex items-center gap-4 text-xs sm:text-sm text-muted-foreground mb-3">
                  <span className="flex items-center gap-1">
                    <Star className="w-3 h-3 text-warning" />
                    {partner.rating}
                  </span>
                  <span className="flex items-center gap-1">
                    <Package className="w-3 h-3" />
                    {partner.total_pickups} pickups
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <Select
                    value={partner.status}
                    onValueChange={(v) => updateStatus(partner.id, v as PartnerStatus)}
                  >
                    <SelectTrigger className="flex-1 h-9 text-xs sm:text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="available">Available</SelectItem>
                      <SelectItem value="busy">Busy</SelectItem>
                      <SelectItem value="offline">Offline</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 flex-shrink-0"
                    onClick={() => toggleActive(partner)}
                  >
                    {partner.is_active ? (
                      <PowerOff className="w-4 h-4 text-destructive" />
                    ) : (
                      <Power className="w-4 h-4 text-success" />
                    )}
                  </Button>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-9 w-9 text-destructive flex-shrink-0"
                    onClick={() => deletePartner(partner.id)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
