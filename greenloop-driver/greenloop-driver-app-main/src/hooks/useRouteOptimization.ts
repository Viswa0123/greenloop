import { useMemo } from 'react';
import { Pickup } from './useDeliveryPartner';

interface Coordinates {
  lat: number;
  lng: number;
}

// Calculate distance between two points using Haversine formula
function calculateDistance(point1: Coordinates, point2: Coordinates): number {
  const R = 6371; // Earth's radius in km
  const dLat = (point2.lat - point1.lat) * Math.PI / 180;
  const dLng = (point2.lng - point1.lng) * Math.PI / 180;
  const a = 
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

// Nearest neighbor algorithm for route optimization
function optimizeRoute(pickups: Pickup[], startLocation?: Coordinates): Pickup[] {
  if (pickups.length <= 1) return pickups;

  const validPickups = pickups.filter(p => p.latitude && p.longitude);
  if (validPickups.length === 0) return pickups;

  const unvisited = [...validPickups];
  const route: Pickup[] = [];
  
  // Start from the first pickup or provided location
  let currentLocation: Coordinates = startLocation || {
    lat: Number(unvisited[0].latitude),
    lng: Number(unvisited[0].longitude),
  };

  while (unvisited.length > 0) {
    // Find nearest unvisited pickup
    let nearestIndex = 0;
    let nearestDistance = Infinity;

    unvisited.forEach((pickup, index) => {
      const distance = calculateDistance(currentLocation, {
        lat: Number(pickup.latitude),
        lng: Number(pickup.longitude),
      });
      if (distance < nearestDistance) {
        nearestDistance = distance;
        nearestIndex = index;
      }
    });

    const nearest = unvisited[nearestIndex];
    route.push(nearest);
    currentLocation = {
      lat: Number(nearest.latitude),
      lng: Number(nearest.longitude),
    };
    unvisited.splice(nearestIndex, 1);
  }

  // Add pickups without valid coordinates at the end
  const invalidPickups = pickups.filter(p => !p.latitude || !p.longitude);
  return [...route, ...invalidPickups];
}

// Calculate total route distance
function calculateTotalDistance(pickups: Pickup[]): number {
  const validPickups = pickups.filter(p => p.latitude && p.longitude);
  if (validPickups.length <= 1) return 0;

  let total = 0;
  for (let i = 0; i < validPickups.length - 1; i++) {
    total += calculateDistance(
      { lat: Number(validPickups[i].latitude), lng: Number(validPickups[i].longitude) },
      { lat: Number(validPickups[i + 1].latitude), lng: Number(validPickups[i + 1].longitude) }
    );
  }
  return total;
}

// Calculate estimated time based on distance (assuming avg speed 25 km/h in city)
function calculateEstimatedTime(distanceKm: number): number {
  const avgSpeedKmH = 25;
  const pickupTimeMinutes = 10; // Average time per pickup
  return (distanceKm / avgSpeedKmH) * 60 + pickupTimeMinutes;
}

export function useRouteOptimization(pickups: Pickup[], currentLocation?: Coordinates) {
  return useMemo(() => {
    const activePickups = pickups.filter(
      p => p.status !== 'delivered' && p.status !== 'cancelled'
    );

    const optimizedRoute = optimizeRoute(activePickups, currentLocation);
    const totalDistance = calculateTotalDistance(optimizedRoute);
    const estimatedTime = calculateEstimatedTime(totalDistance) * optimizedRoute.length;

    // Compare with original order
    const originalDistance = calculateTotalDistance(activePickups);
    const distanceSaved = Math.max(0, originalDistance - totalDistance);

    return {
      optimizedRoute,
      totalDistance: Math.round(totalDistance * 10) / 10, // Round to 1 decimal
      estimatedTime: Math.round(estimatedTime),
      distanceSaved: Math.round(distanceSaved * 10) / 10,
      pickupCount: optimizedRoute.length,
    };
  }, [pickups, currentLocation]);
}

export function useCurrentLocation() {
  return {
    getCurrentLocation: (): Promise<Coordinates | null> => {
      return new Promise((resolve) => {
        if (!navigator.geolocation) {
          resolve(null);
          return;
        }

        navigator.geolocation.getCurrentPosition(
          (position) => {
            resolve({
              lat: position.coords.latitude,
              lng: position.coords.longitude,
            });
          },
          () => resolve(null),
          { enableHighAccuracy: true, timeout: 10000 }
        );
      });
    },
  };
}
