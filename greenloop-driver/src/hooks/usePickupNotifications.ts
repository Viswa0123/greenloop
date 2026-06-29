import { useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useDeliveryPartner } from './useDeliveryPartner';
import { useToast } from './use-toast';

export function usePickupNotifications() {
  const { data: partner } = useDeliveryPartner();
  const { toast } = useToast();
  const permissionGranted = useRef(false);

  // Request notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().then((permission) => {
        permissionGranted.current = permission === 'granted';
      });
    } else if ('Notification' in window) {
      permissionGranted.current = Notification.permission === 'granted';
    }
  }, []);

  // Listen for new pickup assignments
  useEffect(() => {
    if (!partner) return;

    const channel = supabase
      .channel('new-pickup-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'pickups',
          filter: `delivery_partner_id=eq.${partner.id}`,
        },
        (payload) => {
          const pickup = payload.new as { pickup_id: string; address: string; waste_type: string };
          
          // Show toast notification
          toast({
            title: '🚚 New Pickup Assigned!',
            description: `Pickup ${pickup.pickup_id} at ${pickup.address}`,
          });

          // Show browser push notification
          if ('Notification' in window && Notification.permission === 'granted') {
            new Notification('New Pickup Assigned!', {
              body: `Pickup ${pickup.pickup_id} - ${pickup.waste_type} at ${pickup.address}`,
              icon: '/favicon.ico',
              tag: pickup.pickup_id,
            });
          }
        }
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'pickups',
          filter: `delivery_partner_id=eq.${partner.id}`,
        },
        (payload) => {
          const oldData = payload.old as { delivery_partner_id: string | null };
          const newData = payload.new as { pickup_id: string; address: string; waste_type: string; delivery_partner_id: string };
          
          // Check if this is a new assignment (old didn't have this partner, new does)
          if (oldData.delivery_partner_id !== partner.id && newData.delivery_partner_id === partner.id) {
            toast({
              title: '🚚 New Pickup Assigned!',
              description: `Pickup ${newData.pickup_id} at ${newData.address}`,
            });

            if ('Notification' in window && Notification.permission === 'granted') {
              new Notification('New Pickup Assigned!', {
                body: `Pickup ${newData.pickup_id} - ${newData.waste_type} at ${newData.address}`,
                icon: '/favicon.ico',
                tag: newData.pickup_id,
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [partner, toast]);

  return {
    requestPermission: async () => {
      if ('Notification' in window) {
        const permission = await Notification.requestPermission();
        permissionGranted.current = permission === 'granted';
        return permission === 'granted';
      }
      return false;
    },
    isSupported: 'Notification' in window,
    hasPermission: permissionGranted.current,
  };
}
