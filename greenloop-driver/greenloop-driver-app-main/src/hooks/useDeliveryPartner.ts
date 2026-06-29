import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { useEffect } from 'react';

export type PickupStatus = 'pending' | 'accepted' | 'picked' | 'delivered' | 'cancelled';
export type WasteType = 'plastic' | 'paper' | 'glass' | 'metal' | 'organic' | 'e_waste' | 'mixed';

export interface Pickup {
  id: string;
  pickup_id: string;
  user_id: string;
  delivery_partner_id: string | null;
  recycling_company_id: string | null;
  address: string;
  city: string | null;
  latitude: number | null;
  longitude: number | null;
  waste_type: WasteType;
  estimated_weight: number | null;
  actual_weight: number | null;
  status: PickupStatus;
  scheduled_date: string | null;
  scheduled_time_slot: string | null;
  picked_at: string | null;
  delivered_at: string | null;
  delivery_notes: string | null;
  issue_reported: string | null;
  created_at: string;
  updated_at: string;
  // Joined data
  user_profile?: {
    full_name: string | null;
    email: string;
    phone: string | null;
  };
  recycling_company?: {
    name: string;
    address: string | null;
  };
}

export function useDeliveryPartner() {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['delivery-partner', user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      const { data, error } = await supabase
        .from('delivery_partners')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (error) throw error;
      return data;
    },
    enabled: !!user,
  });
}

export function useAssignedPickups() {
  const { data: partner } = useDeliveryPartner();
  const queryClient = useQueryClient();
  
  const query = useQuery({
    queryKey: ['assigned-pickups', partner?.id],
    queryFn: async () => {
      if (!partner) return [];
      
      const { data, error } = await supabase
        .from('pickups')
        .select('*')
        .eq('delivery_partner_id', partner.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      
      return (data || []) as Pickup[];
    },
    enabled: !!partner,
  });

  // Set up realtime subscription
  useEffect(() => {
    if (!partner) return;

    const channel = supabase
      .channel('pickups-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'pickups',
          filter: `delivery_partner_id=eq.${partner.id}`,
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['assigned-pickups', partner.id] });
          queryClient.invalidateQueries({ queryKey: ['pickup-stats', partner.id] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [partner, queryClient]);

  return query;
}

export function usePickupStats() {
  const { data: partner } = useDeliveryPartner();
  
  return useQuery({
    queryKey: ['pickup-stats', partner?.id],
    queryFn: async () => {
      if (!partner) return { today: 0, pending: 0, completed: 0, distance: 0 };
      
      const today = new Date().toISOString().split('T')[0];
      
      const { data: allPickups, error } = await supabase
        .from('pickups')
        .select('status, scheduled_date, latitude, longitude')
        .eq('delivery_partner_id', partner.id);
      
      if (error) throw error;
      
      const pickups = allPickups || [];
      const todayPickups = pickups.filter(p => p.scheduled_date === today);
      const pending = pickups.filter(p => p.status === 'pending' || p.status === 'accepted');
      const completed = pickups.filter(p => p.status === 'delivered');
      
      // Estimate distance (simplified)
      const estimatedDistance = completed.length * 5; // 5km average per pickup
      
      return {
        today: todayPickups.length,
        pending: pending.length,
        completed: completed.length,
        distance: estimatedDistance,
      };
    },
    enabled: !!partner,
  });
}

export function useUpdatePickupStatus() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { data: partner } = useDeliveryPartner();
  
  return useMutation({
    mutationFn: async ({ pickupId, status, notes }: { pickupId: string; status: PickupStatus; notes?: string }) => {
      const updateData: Record<string, unknown> = { status };
      
      if (status === 'picked') {
        updateData.picked_at = new Date().toISOString();
      } else if (status === 'delivered') {
        updateData.delivered_at = new Date().toISOString();
      }
      
      if (notes) {
        updateData.delivery_notes = notes;
      }
      
      const { error } = await supabase
        .from('pickups')
        .update(updateData)
        .eq('id', pickupId);
      
      if (error) throw error;
      
      // Update delivery partner stats if completed
      if (status === 'delivered' && partner) {
        await supabase
          .from('delivery_partners')
          .update({ 
            total_pickups_completed: (partner.total_pickups_completed || 0) + 1 
          })
          .eq('id', partner.id);
      }
    },
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ['assigned-pickups'] });
      queryClient.invalidateQueries({ queryKey: ['pickup-stats'] });
      queryClient.invalidateQueries({ queryKey: ['delivery-partner'] });
      
      const statusMessages: Record<PickupStatus, string> = {
        pending: 'Pickup marked as pending',
        accepted: 'Pickup accepted successfully',
        picked: 'Pickup marked as collected',
        delivered: 'Pickup delivered successfully',
        cancelled: 'Pickup cancelled',
      };
      
      toast({
        title: 'Status Updated',
        description: statusMessages[variables.status],
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
}

export function useReportIssue() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  return useMutation({
    mutationFn: async ({ pickupId, issue }: { pickupId: string; issue: string }) => {
      const { error } = await supabase
        .from('pickups')
        .update({ issue_reported: issue })
        .eq('id', pickupId);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assigned-pickups'] });
      toast({
        title: 'Issue Reported',
        description: 'The issue has been reported to the admin.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
}

export function useUpdateDeliveryPartner() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (data: Partial<{
      is_online: boolean;
      notification_preferences: Record<string, boolean>;
    }>) => {
      if (!user) throw new Error('Not authenticated');
      
      const { error } = await supabase
        .from('delivery_partners')
        .update(data)
        .eq('user_id', user.id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-partner'] });
      toast({
        title: 'Settings Updated',
        description: 'Your settings have been saved.',
      });
    },
    onError: (error) => {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive',
      });
    },
  });
}

export function usePickupHistory() {
  const { data: partner } = useDeliveryPartner();
  
  return useQuery({
    queryKey: ['pickup-history', partner?.id],
    queryFn: async () => {
      if (!partner) return [];
      
      const { data, error } = await supabase
        .from('pickups')
        .select('*')
        .eq('delivery_partner_id', partner.id)
        .eq('status', 'delivered')
        .order('delivered_at', { ascending: false });
      
      if (error) throw error;
      
      return (data || []) as Pickup[];
    },
    enabled: !!partner,
  });
}
