import { Pickup, PickupStatus, WasteType } from '@/hooks/useDeliveryPartner';
import { cn } from '@/lib/utils';
import { 
  MapPin, 
  Package, 
  Scale, 
  Clock,
  ChevronRight,
  Phone,
  Recycle
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Link } from 'react-router-dom';

interface PickupCardProps {
  pickup: Pickup;
  showActions?: boolean;
  onAccept?: () => void;
  onMarkPicked?: () => void;
  onMarkDelivered?: () => void;
  isLoading?: boolean;
}

const statusConfig: Record<PickupStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'status-pending' },
  accepted: { label: 'Accepted', className: 'status-accepted' },
  picked: { label: 'Picked Up', className: 'status-picked' },
  delivered: { label: 'Delivered', className: 'status-delivered' },
  cancelled: { label: 'Cancelled', className: 'status-cancelled' },
};

const wasteTypeLabels: Record<WasteType, string> = {
  plastic: 'Plastic',
  paper: 'Paper',
  glass: 'Glass',
  metal: 'Metal',
  organic: 'Organic',
  e_waste: 'E-Waste',
  mixed: 'Mixed',
};

const wasteTypeIcons: Record<WasteType, string> = {
  plastic: '♻️',
  paper: '📄',
  glass: '🥛',
  metal: '🔩',
  organic: '🌱',
  e_waste: '🔌',
  mixed: '📦',
};

export function PickupCard({
  pickup,
  showActions = true,
  onAccept,
  onMarkPicked,
  onMarkDelivered,
  isLoading,
}: PickupCardProps) {
  const status = statusConfig[pickup.status];
  
  return (
    <div className="bg-card rounded-xl border border-border shadow-card card-hover overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
        <div className="flex items-center gap-3">
          <span className="text-2xl">{wasteTypeIcons[pickup.waste_type]}</span>
          <div>
            <p className="font-semibold text-foreground">{pickup.pickup_id}</p>
            <p className="text-sm text-muted-foreground">
              {pickup.user_profile?.full_name || 'Customer'}
            </p>
          </div>
        </div>
        <Badge className={cn("font-medium", status.className)}>
          {status.label}
        </Badge>
      </div>

      {/* Content */}
      <div className="p-4 space-y-3">
        <div className="flex items-start gap-3">
          <MapPin className="h-4 w-4 text-primary mt-0.5 flex-shrink-0" />
          <p className="text-sm text-foreground">{pickup.address}</p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-2">
            <Package className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              {wasteTypeLabels[pickup.waste_type]}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              ~{pickup.estimated_weight || 0} kg
            </span>
          </div>
        </div>

        {pickup.scheduled_date && (
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              {new Date(pickup.scheduled_date).toLocaleDateString()} 
              {pickup.scheduled_time_slot && ` • ${pickup.scheduled_time_slot}`}
            </span>
          </div>
        )}

        {pickup.recycling_company && (
          <div className="flex items-center gap-2">
            <Recycle className="h-4 w-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">
              {pickup.recycling_company.name}
            </span>
          </div>
        )}
      </div>

      {/* Actions */}
      {showActions && (
        <div className="p-4 pt-0 space-y-2">
          <div className="flex gap-2">
            {pickup.status === 'pending' && onAccept && (
              <Button 
                onClick={onAccept} 
                disabled={isLoading}
                className="flex-1"
              >
                Accept Pickup
              </Button>
            )}
            {pickup.status === 'accepted' && onMarkPicked && (
              <Button 
                onClick={onMarkPicked} 
                disabled={isLoading}
                className="flex-1"
              >
                Mark as Picked
              </Button>
            )}
            {pickup.status === 'picked' && onMarkDelivered && (
              <Button 
                onClick={onMarkDelivered} 
                disabled={isLoading}
                className="flex-1 bg-success hover:bg-success/90"
              >
                Mark as Delivered
              </Button>
            )}
            
            <Link to={`/delivery/pickups/${pickup.id}`}>
              <Button variant="outline" size="icon">
                <ChevronRight className="h-4 w-4" />
              </Button>
            </Link>
          </div>
          
          {pickup.user_profile?.phone && (
            <Button 
              variant="outline" 
              className="w-full"
              asChild
            >
              <a href={`tel:${pickup.user_profile.phone}`}>
                <Phone className="h-4 w-4 mr-2" />
                Call Customer
              </a>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
