import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { DeliveryLayout } from '@/components/delivery/DeliveryLayout';
import { useAssignedPickups, useUpdatePickupStatus, useReportIssue, PickupStatus } from '@/hooks/useDeliveryPartner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  ArrowLeft, 
  MapPin, 
  Package, 
  Scale, 
  Clock, 
  Phone, 
  User,
  Building2,
  AlertTriangle,
  CheckCircle,
  Truck,
  FileText
} from 'lucide-react';
import { cn } from '@/lib/utils';

const statusConfig: Record<PickupStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'status-pending' },
  accepted: { label: 'Accepted', className: 'status-accepted' },
  picked: { label: 'Picked Up', className: 'status-picked' },
  delivered: { label: 'Delivered', className: 'status-delivered' },
  cancelled: { label: 'Cancelled', className: 'status-cancelled' },
};

const wasteTypeLabels: Record<string, { label: string; icon: string }> = {
  plastic: { label: 'Plastic', icon: '♻️' },
  paper: { label: 'Paper', icon: '📄' },
  glass: { label: 'Glass', icon: '🥛' },
  metal: { label: 'Metal', icon: '🔩' },
  organic: { label: 'Organic', icon: '🌱' },
  e_waste: { label: 'E-Waste', icon: '🔌' },
  mixed: { label: 'Mixed', icon: '📦' },
};

export default function PickupDetails() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: pickups, isLoading } = useAssignedPickups();
  const updateStatus = useUpdatePickupStatus();
  const reportIssue = useReportIssue();
  
  const [notes, setNotes] = useState('');
  const [issueText, setIssueText] = useState('');
  const [issueDialogOpen, setIssueDialogOpen] = useState(false);

  const pickup = pickups?.find(p => p.id === id);

  const handleStatusUpdate = (status: PickupStatus) => {
    if (!pickup) return;
    updateStatus.mutate({ 
      pickupId: pickup.id, 
      status,
      notes: notes || undefined
    });
  };

  const handleReportIssue = () => {
    if (!pickup || !issueText.trim()) return;
    reportIssue.mutate({ pickupId: pickup.id, issue: issueText });
    setIssueDialogOpen(false);
    setIssueText('');
  };

  if (isLoading) {
    return (
      <DeliveryLayout>
        <div className="space-y-4 pb-20 md:pb-6">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-48 rounded-xl" />
        </div>
      </DeliveryLayout>
    );
  }

  if (!pickup) {
    return (
      <DeliveryLayout>
        <div className="flex flex-col items-center justify-center py-16 text-center">
          <Package className="h-16 w-16 text-muted-foreground mb-4" />
          <h2 className="text-xl font-semibold">Pickup Not Found</h2>
          <Button variant="outline" className="mt-4" onClick={() => navigate('/delivery/pickups')}>
            Back to Pickups
          </Button>
        </div>
      </DeliveryLayout>
    );
  }

  const status = statusConfig[pickup.status];
  const wasteInfo = wasteTypeLabels[pickup.waste_type] || { label: pickup.waste_type, icon: '📦' };

  return (
    <DeliveryLayout>
      <div className="space-y-6 pb-20 md:pb-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-foreground">{pickup.pickup_id}</h1>
            <Badge className={cn("mt-1", status.className)}>{status.label}</Badge>
          </div>
        </div>

        {/* Pickup Info */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <span className="text-2xl">{wasteInfo.icon}</span>
              {wasteInfo.label} Pickup
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-start gap-3">
              <MapPin className="h-5 w-5 text-primary mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm font-medium">Pickup Address</p>
                <p className="text-sm text-muted-foreground">{pickup.address}</p>
                {pickup.city && <p className="text-sm text-muted-foreground">{pickup.city}</p>}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center gap-3">
                <Scale className="h-5 w-5 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Estimated Weight</p>
                  <p className="text-sm font-medium">{pickup.estimated_weight || 0} kg</p>
                </div>
              </div>
              
              {pickup.scheduled_date && (
                <div className="flex items-center gap-3">
                  <Clock className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Scheduled</p>
                    <p className="text-sm font-medium">
                      {new Date(pickup.scheduled_date).toLocaleDateString()}
                    </p>
                    {pickup.scheduled_time_slot && (
                      <p className="text-xs text-muted-foreground">{pickup.scheduled_time_slot}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Customer Info */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-5 w-5" />
              Customer Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium">{pickup.user_profile?.full_name || 'Customer'}</p>
                <p className="text-xs text-muted-foreground">{pickup.user_profile?.email}</p>
              </div>
              {pickup.user_profile?.phone && (
                <Button variant="outline" size="sm" asChild>
                  <a href={`tel:${pickup.user_profile.phone}`}>
                    <Phone className="h-4 w-4 mr-2" />
                    Call
                  </a>
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Recycling Company */}
        {pickup.recycling_company && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Delivery Destination
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm font-medium">{pickup.recycling_company.name}</p>
              {pickup.recycling_company.address && (
                <p className="text-sm text-muted-foreground mt-1">{pickup.recycling_company.address}</p>
              )}
            </CardContent>
          </Card>
        )}

        {/* Delivery Notes */}
        {pickup.status !== 'delivered' && pickup.status !== 'cancelled' && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Delivery Notes
              </CardTitle>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="Add notes about this pickup (optional)..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </CardContent>
          </Card>
        )}

        {/* Existing Notes */}
        {pickup.delivery_notes && (
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Previous Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">{pickup.delivery_notes}</p>
            </CardContent>
          </Card>
        )}

        {/* Issue Reported */}
        {pickup.issue_reported && (
          <Card className="border-destructive/50 bg-destructive/5">
            <CardHeader className="pb-3">
              <CardTitle className="text-base flex items-center gap-2 text-destructive">
                <AlertTriangle className="h-5 w-5" />
                Issue Reported
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">{pickup.issue_reported}</p>
            </CardContent>
          </Card>
        )}

        {/* Actions */}
        {pickup.status !== 'delivered' && pickup.status !== 'cancelled' && (
          <div className="space-y-3">
            {pickup.status === 'pending' && (
              <Button 
                className="w-full" 
                onClick={() => handleStatusUpdate('accepted')}
                disabled={updateStatus.isPending}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Accept Pickup
              </Button>
            )}
            
            {pickup.status === 'accepted' && (
              <Button 
                className="w-full" 
                onClick={() => handleStatusUpdate('picked')}
                disabled={updateStatus.isPending}
              >
                <Truck className="h-4 w-4 mr-2" />
                Mark as Picked Up
              </Button>
            )}
            
            {pickup.status === 'picked' && (
              <Button 
                className="w-full bg-success hover:bg-success/90" 
                onClick={() => handleStatusUpdate('delivered')}
                disabled={updateStatus.isPending}
              >
                <CheckCircle className="h-4 w-4 mr-2" />
                Mark as Delivered
              </Button>
            )}

            <Dialog open={issueDialogOpen} onOpenChange={setIssueDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="w-full text-destructive hover:text-destructive">
                  <AlertTriangle className="h-4 w-4 mr-2" />
                  Report Issue
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Report an Issue</DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <Textarea
                    placeholder="Describe the issue..."
                    value={issueText}
                    onChange={(e) => setIssueText(e.target.value)}
                    rows={4}
                  />
                  <Button 
                    onClick={handleReportIssue} 
                    disabled={!issueText.trim() || reportIssue.isPending}
                    className="w-full"
                  >
                    Submit Report
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        )}
      </div>
    </DeliveryLayout>
  );
}
