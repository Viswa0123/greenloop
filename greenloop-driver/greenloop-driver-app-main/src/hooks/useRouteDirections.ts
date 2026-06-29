import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

interface Coordinate {
  lat: number;
  lng: number;
}

interface Direction {
  step: number;
  instruction: string;
  distance: number;
  duration: number;
  type: string;
  modifier: string;
  location: [number, number];
  name?: string;
}

interface RouteResult {
  totalDistance: number;
  totalDuration: number;
  geometry: {
    type: string;
    coordinates: [number, number][];
  };
  directions: Direction[];
}

export function useRouteDirections() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [routeData, setRouteData] = useState<RouteResult | null>(null);

  const getDirections = useCallback(async (coordinates: Coordinate[]) => {
    if (coordinates.length < 2) {
      setError('At least 2 coordinates are required');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const { data, error: fnError } = await supabase.functions.invoke('get-route-directions', {
        body: { coordinates },
      });

      if (fnError) {
        throw new Error(fnError.message);
      }

      if (data.error) {
        throw new Error(data.error);
      }

      setRouteData(data);
      return data as RouteResult;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to get directions';
      setError(message);
      console.error('Route directions error:', err);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearRoute = useCallback(() => {
    setRouteData(null);
    setError(null);
  }, []);

  const formatDistance = (meters: number): string => {
    if (meters >= 1000) {
      return `${(meters / 1000).toFixed(1)} km`;
    }
    return `${meters} m`;
  };

  const formatDuration = (seconds: number): string => {
    if (seconds >= 3600) {
      const hours = Math.floor(seconds / 3600);
      const mins = Math.round((seconds % 3600) / 60);
      return `${hours}h ${mins}m`;
    }
    if (seconds >= 60) {
      return `${Math.round(seconds / 60)} min`;
    }
    return `${seconds}s`;
  };

  const getDirectionIcon = (type: string, modifier: string): string => {
    if (type === 'arrive') return '🏁';
    if (type === 'depart') return '🚗';
    if (type === 'waypoint') return '📍';
    
    if (modifier.includes('left')) return '↰';
    if (modifier.includes('right')) return '↱';
    if (modifier === 'straight') return '↑';
    if (modifier === 'uturn') return '↩';
    
    if (type === 'roundabout' || type === 'rotary') return '🔄';
    if (type === 'merge') return '↗';
    if (type === 'fork') return '⑂';
    
    return '→';
  };

  return {
    isLoading,
    error,
    routeData,
    getDirections,
    clearRoute,
    formatDistance,
    formatDuration,
    getDirectionIcon,
  };
}
