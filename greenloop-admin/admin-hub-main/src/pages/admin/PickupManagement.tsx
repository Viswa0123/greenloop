import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Pickup } from '@/types/database';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Package, MapPin, Scale, DollarSign, Calendar, Filter, RefreshCw } from 'lucide-react';
import { cn } from '@/lib/utils';

const statusConfig: Record<string, { bg: string; text: string; dot: string }> = {
  pending: { bg: 'bg-warning/10', text: 'text-warning', dot: 'bg-warning' },
  assigned: { bg: 'bg-info/10', text: 'text-info', dot: 'bg-info' },
  picked: { bg: 'bg-primary/10', text: 'text-primary', dot: 'bg-primary' },
  delivered: { bg: 'bg-success/10', text: 'text-success', dot: 'bg-success' },
  cancelled: { bg: 'bg-destructive/10', text: 'text-destructive', dot: 'bg-destructive' },
};

export default function PickupManagement() {
  const [pickups, setPickups] = useState<Pickup[]>([]);
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchPickups();
    const channel = supabase
      .channel('pickups-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'pickups' }, () => fetchPickups())
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, []);

  const fetchPickups = async () => {
    const { data, error } = await supabase.from('pickups').select('*').order('created_at', { ascending: false });
    if (!error) setPickups((data as Pickup[]) || []);
    setIsLoading(false);
    setIsRefreshing(false);
  };

  const handleRefresh = () => {
    setIsRefreshing(true);
    fetchPickups();
  };

  const updateStatus = async (id: string, status: string) => {
    const updates: Record<string, unknown> = { status };
    if (status === 'picked') updates.picked_at = new Date().toISOString();
    if (status === 'delivered') updates.delivered_at = new Date().toISOString();
    
    const { error } = await supabase.from('pickups').update(updates).eq('id', id);
    if (error) {
      toast({ title: 'Error', description: 'Failed to update status', variant: 'destructive' });
    } else {
      toast({ title: 'Success', description: 'Pickup status updated' });
    }
  };

  const filteredPickups = filterStatus === 'all' ? pickups : pickups.filter(p => p.status === filterStatus);

  const statusCounts = {
    all: pickups.length,
    pending: pickups.filter(p => p.status === 'pending').length,
    assigned: pickups.filter(p => p.status === 'assigned').length,
    picked: pickups.filter(p => p.status === 'picked').length,
    delivered: pickups.filter(p => p.status === 'delivered').length,
  };

  return (
    <div className="space-y-4 sm:space-y-6 w-screen max-w-[280px] sm:max-w-full mx-auto overflow-x-hidden px-1 sm:px-0">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 animate-fade-in-up">
        <div>
          <h1 className="text-2xl font-bold">Pickup Management</h1>
          <p className="text-muted-foreground">Manage and track all pickup requests</p>
        </div>
        <div className="flex items-center gap-3">
          <Button 
            variant="outline" 
            size="icon" 
            className="rounded-xl"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCw className={cn("w-4 h-4", isRefreshing && "animate-spin")} />
          </Button>
          <Select value={filterStatus} onValueChange={setFilterStatus}>
            <SelectTrigger className="w-44 rounded-xl">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status ({statusCounts.all})</SelectItem>
              <SelectItem value="pending">Pending ({statusCounts.pending})</SelectItem>
              <SelectItem value="assigned">Assigned ({statusCounts.assigned})</SelectItem>
              <SelectItem value="picked">Picked ({statusCounts.picked})</SelectItem>
              <SelectItem value="delivered">Delivered ({statusCounts.delivered})</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Status Pills */}
      <div className="flex flex-wrap gap-2 animate-fade-in-up stagger-1">
        {Object.entries(statusCounts).map(([status, count]) => (
          <button
            key={status}
            onClick={() => setFilterStatus(status)}
            className={cn(
              "px-4 py-2 rounded-full text-sm font-medium transition-all duration-200",
              filterStatus === status
                ? "bg-primary text-primary-foreground shadow-md"
                : "bg-muted text-muted-foreground hover:bg-muted/80"
            )}
          >
            {status.charAt(0).toUpperCase() + status.slice(1)} ({count})
          </button>
        ))}
      </div>

      {/* Pickups List */}
      <div className="grid gap-4">
        {isLoading ? (
          [...Array(3)].map((_, i) => (
            <div key={i} className="h-32 bg-muted rounded-2xl animate-pulse" style={{ animationDelay: `${i * 0.1}s` }} />
          ))
        ) : filteredPickups.length === 0 ? (
          <Card className="border-0 shadow-card animate-fade-in-up">
            <CardContent className="py-16 text-center">
              <div className="w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mx-auto mb-4">
                <Package className="w-8 h-8 text-muted-foreground/50" />
              </div>
              <h3 className="font-semibold text-foreground mb-1">No pickups found</h3>
              <p className="text-sm text-muted-foreground">
                {filterStatus === 'all' ? 'No pickup requests yet' : `No ${filterStatus} pickups`}
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredPickups.map((pickup, index) => {
            const config = statusConfig[pickup.status] || statusConfig.pending;
            return (
              <Card 
                key={pickup.id} 
                className={cn(
                  "border-0 shadow-card card-interactive animate-fade-in-up",
                  `stagger-${Math.min(index + 1, 6)}`
                )}
              >
                <CardContent className="p-5">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className="icon-container-lg bg-primary/10 flex-shrink-0">
                        <Package className="w-6 h-6 text-primary" />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-3 flex-wrap">
                          <span className="font-semibold text-base capitalize">{pickup.waste_type.replace('_', ' ')}</span>
                          <span className={cn(
                            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold",
                            config.bg, config.text
                          )}>
                            <span className={cn("w-1.5 h-1.5 rounded-full", config.dot)} />
                            {pickup.status}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1.5">
                            <MapPin className="w-3.5 h-3.5" />
                            <span className="truncate max-w-[250px]">{pickup.address}</span>
                          </span>
                          <span className="flex items-center gap-1.5">
                            <Scale className="w-3.5 h-3.5" />
                            {pickup.estimated_weight} kg
                          </span>
                          {pickup.ai_estimated_price && (
                            <span className="flex items-center gap-1.5">
                              <DollarSign className="w-3.5 h-3.5" />
                              ₹{pickup.ai_estimated_price}
                            </span>
                          )}
                          {pickup.scheduled_date && (
                            <span className="flex items-center gap-1.5">
                              <Calendar className="w-3.5 h-3.5" />
                              {new Date(pickup.scheduled_date).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <Select value={pickup.status} onValueChange={(v) => updateStatus(pickup.id, v)}>
                      <SelectTrigger className="w-40 rounded-xl">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="assigned">Assigned</SelectItem>
                        <SelectItem value="picked">Picked</SelectItem>
                        <SelectItem value="delivered">Delivered</SelectItem>
                        <SelectItem value="cancelled">Cancelled</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
