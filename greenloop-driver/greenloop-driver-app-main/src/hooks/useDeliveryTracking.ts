import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useDeliveryPartner } from './useDeliveryPartner';
import { useToast } from './use-toast';

interface Location {
  lat: number;
  lng: number;
  accuracy?: number;
  timestamp: number;
}

export function useDeliveryTracking() {
  const { data: partner } = useDeliveryPartner();
  const { toast } = useToast();
  const [isTracking, setIsTracking] = useState(false);
  const [currentLocation, setCurrentLocation] = useState<Location | null>(null);
  const [watchId, setWatchId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const startTracking = useCallback(() => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser');
      toast({
        title: 'Location Error',
        description: 'Geolocation is not supported by your browser',
        variant: 'destructive',
      });
      return;
    }

    setError(null);
    setIsTracking(true);

    const id = navigator.geolocation.watchPosition(
      (position) => {
        const newLocation: Location = {
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy: position.coords.accuracy,
          timestamp: Date.now(),
        };
        setCurrentLocation(newLocation);

        // Broadcast location via Supabase Realtime
        if (partner) {
          supabase.channel(`delivery-partner-${partner.id}`)
            .send({
              type: 'broadcast',
              event: 'location-update',
              payload: {
                partnerId: partner.id,
                location: newLocation,
              },
            });
        }
      },
      (err) => {
        console.error('Geolocation error:', err);
        setError(getLocationErrorMessage(err));
        toast({
          title: 'Location Error',
          description: getLocationErrorMessage(err),
          variant: 'destructive',
        });
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
        maximumAge: 5000,
      }
    );

    setWatchId(id);
  }, [partner, toast]);

  const stopTracking = useCallback(() => {
    if (watchId !== null) {
      navigator.geolocation.clearWatch(watchId);
      setWatchId(null);
    }
    setIsTracking(false);
  }, [watchId]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [watchId]);

  return {
    isTracking,
    currentLocation,
    error,
    startTracking,
    stopTracking,
  };
}

// Hook to subscribe to other delivery partners' locations (for admin view)
export function useDeliveryPartnerLocations(partnerIds: string[]) {
  const [locations, setLocations] = useState<Map<string, Location>>(new Map());

  useEffect(() => {
    if (partnerIds.length === 0) return;

    const channels = partnerIds.map(partnerId => {
      return supabase
        .channel(`delivery-partner-${partnerId}`)
        .on('broadcast', { event: 'location-update' }, ({ payload }) => {
          setLocations(prev => {
            const newMap = new Map(prev);
            newMap.set(payload.partnerId, payload.location);
            return newMap;
          });
        })
        .subscribe();
    });

    return () => {
      channels.forEach(channel => {
        supabase.removeChannel(channel);
      });
    };
  }, [partnerIds]);

  return locations;
}

function getLocationErrorMessage(error: GeolocationPositionError): string {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'Location permission denied. Please enable location access.';
    case error.POSITION_UNAVAILABLE:
      return 'Location information is unavailable.';
    case error.TIMEOUT:
      return 'Location request timed out.';
    default:
      return 'An unknown error occurred while getting your location.';
  }
}
