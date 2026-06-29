import { useEffect, useState, useCallback } from 'react';
import { DeliveryLayout } from '@/components/delivery/DeliveryLayout';
import { useAssignedPickups, Pickup } from '@/hooks/useDeliveryPartner';
import { useRouteOptimization, useCurrentLocation } from '@/hooks/useRouteOptimization';
import { useDeliveryTracking } from '@/hooks/useDeliveryTracking';
import { useRouteDirections } from '@/hooks/useRouteDirections';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  MapPin, 
  Navigation, 
  AlertCircle, 
  ExternalLink, 
  Route, 
  Clock, 
  Locate,
  LocateFixed,
  TrendingDown,
  List,
  X,
  ChevronRight
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix default marker icons for Leaflet
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
});

const statusColors: Record<string, string> = {
  pending: '#f59e0b',
  accepted: '#0ea5e9',
  picked: '#00897b',
  delivered: '#10b981',
  cancelled: '#ef4444',
};

const wasteTypeIcons: Record<string, string> = {
  plastic: '♻️',
  paper: '📄',
  glass: '🥛',
  metal: '🔩',
  organic: '🌱',
  e_waste: '🔌',
  mixed: '📦',
};

// Custom numbered marker icon
const createNumberedIcon = (number: number, color: string) => {
  return L.divIcon({
    className: 'custom-marker',
    html: `<div style="
      background-color: ${color};
      color: white;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-weight: bold;
      font-size: 14px;
      border: 3px solid white;
      box-shadow: 0 2px 6px rgba(0,0,0,0.3);
    ">${number}</div>`,
    iconSize: [32, 32],
    iconAnchor: [16, 16],
  });
};

// Current location marker icon
const currentLocationIcon = L.divIcon({
  className: 'current-location-marker',
  html: `<div style="
    background-color: #3b82f6;
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 4px solid white;
    box-shadow: 0 2px 8px rgba(59, 130, 246, 0.5);
  "></div>`,
  iconSize: [20, 20],
  iconAnchor: [10, 10],
});

// Component to fit map bounds
function FitBounds({ bounds }: { bounds: L.LatLngBounds | null }) {
  const map = useMap();
  
  useEffect(() => {
    if (bounds && bounds.isValid()) {
      map.fitBounds(bounds, { padding: [30, 30] });
    }
  }, [map, bounds]);
  
  return null;
}

export default function MapView() {
  const { data: pickups, isLoading } = useAssignedPickups();
  const [selectedPickup, setSelectedPickup] = useState<Pickup | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [mapBounds, setMapBounds] = useState<L.LatLngBounds | null>(null);
  const [showDirections, setShowDirections] = useState(false);
  const [routeGeometry, setRouteGeometry] = useState<[number, number][] | null>(null);
  
  const { getCurrentLocation } = useCurrentLocation();
  const { isTracking, currentLocation, startTracking, stopTracking, error: trackingError } = useDeliveryTracking();
  const { 
    isLoading: isLoadingDirections, 
    error: directionsError, 
    routeData, 
    getDirections, 
    clearRoute,
    formatDistance,
    formatDuration,
    getDirectionIcon
  } = useRouteDirections();
  
  const activePickups = pickups?.filter(p => p.status !== 'delivered' && p.status !== 'cancelled') || [];
  
  // Use optimized route
  const { 
    optimizedRoute, 
    totalDistance, 
    estimatedTime, 
    distanceSaved 
  } = useRouteOptimization(activePickups, userLocation || undefined);

  // Get user location on mount
  useEffect(() => {
    getCurrentLocation().then(loc => {
      if (loc) setUserLocation(loc);
    });
  }, [getCurrentLocation]);

  // Calculate map bounds
  useEffect(() => {
    if (optimizedRoute.length === 0) return;
    
    const bounds = L.latLngBounds([]);
    
    if (userLocation) {
      bounds.extend([userLocation.lat, userLocation.lng]);
    }
    
    optimizedRoute.forEach(pickup => {
      if (pickup.latitude && pickup.longitude) {
        bounds.extend([Number(pickup.latitude), Number(pickup.longitude)]);
      }
    });
    
    if (bounds.isValid()) {
      setMapBounds(bounds);
    }
  }, [optimizedRoute, userLocation]);

  // Fetch turn-by-turn directions
  const fetchDirections = useCallback(async () => {
    const coordinates: { lat: number; lng: number }[] = [];
    
    if (userLocation) {
      coordinates.push(userLocation);
    }
    
    optimizedRoute
      .filter(p => p.latitude && p.longitude)
      .forEach(p => {
        coordinates.push({ lat: Number(p.latitude), lng: Number(p.longitude) });
      });
    
    if (coordinates.length < 2) return;
    
    const result = await getDirections(coordinates);
    
    if (result?.geometry?.coordinates) {
      // Convert from [lng, lat] to [lat, lng] for Leaflet
      const leafletCoords = result.geometry.coordinates.map(
        (coord: [number, number]) => [coord[1], coord[0]] as [number, number]
      );
      setRouteGeometry(leafletCoords);
    }
    
    setShowDirections(true);
  }, [userLocation, optimizedRoute, getDirections]);

  // Build simple route coordinates for polyline (when no directions loaded)
  const simpleRouteCoords: [number, number][] = [];
  if (userLocation) {
    simpleRouteCoords.push([userLocation.lat, userLocation.lng]);
  }
  optimizedRoute
    .filter(p => p.latitude && p.longitude)
    .forEach(p => {
      simpleRouteCoords.push([Number(p.latitude), Number(p.longitude)]);
    });

  // Open in Google Maps for navigation with full optimized route
  const openOptimizedRoute = () => {
    if (optimizedRoute.length === 0) return;

    const waypoints = optimizedRoute
      .filter(p => p.latitude && p.longitude)
      .slice(0, -1)
      .map(p => `${p.latitude},${p.longitude}`)
      .join('/');

    const destination = optimizedRoute
      .filter(p => p.latitude && p.longitude)
      .slice(-1)[0];

    if (destination) {
      const url = waypoints
        ? `https://www.google.com/maps/dir/${waypoints}/${destination.latitude},${destination.longitude}`
        : `https://www.google.com/maps/dir/?api=1&destination=${destination.latitude},${destination.longitude}`;
      window.open(url, '_blank');
    }
  };

  const openInGoogleMaps = (pickup: Pickup) => {
    if (pickup.latitude && pickup.longitude) {
      window.open(
        `https://www.google.com/maps/dir/?api=1&destination=${pickup.latitude},${pickup.longitude}`,
        '_blank'
      );
    }
  };

  const defaultCenter: [number, number] = userLocation 
    ? [userLocation.lat, userLocation.lng] 
    : [19.0760, 72.8777]; // Mumbai as default

  return (
    <DeliveryLayout>
      <div className="space-y-4 pb-20 md:pb-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Map View</h1>
            <p className="text-muted-foreground">{activePickups.length} active pickups</p>
          </div>
          
          {/* Live Tracking Toggle */}
          <Button
            variant={isTracking ? 'default' : 'outline'}
            size="sm"
            onClick={isTracking ? stopTracking : startTracking}
            className="gap-2"
          >
            {isTracking ? (
              <>
                <LocateFixed className="h-4 w-4 animate-pulse" />
                Live Tracking
              </>
            ) : (
              <>
                <Locate className="h-4 w-4" />
                Start Tracking
              </>
            )}
          </Button>
        </div>

        {/* Route Stats */}
        {activePickups.length > 0 && (
          <div className="grid grid-cols-3 gap-3">
            <Card className="bg-primary/10">
              <CardContent className="p-3 flex items-center gap-2">
                <Route className="h-5 w-5 text-primary" />
                <div>
                  <p className="text-xs text-muted-foreground">Distance</p>
                  <p className="font-semibold text-sm">
                    {routeData ? formatDistance(routeData.totalDistance) : `${totalDistance} km`}
                  </p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-info/10">
              <CardContent className="p-3 flex items-center gap-2">
                <Clock className="h-5 w-5 text-info" />
                <div>
                  <p className="text-xs text-muted-foreground">Est. Time</p>
                  <p className="font-semibold text-sm">
                    {routeData ? formatDuration(routeData.totalDuration) : `${estimatedTime} min`}
                  </p>
                </div>
              </CardContent>
            </Card>
            {distanceSaved > 0 && (
              <Card className="bg-success/10">
                <CardContent className="p-3 flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-success" />
                  <div>
                    <p className="text-xs text-muted-foreground">Saved</p>
                    <p className="font-semibold text-sm">{distanceSaved} km</p>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        )}

        {/* Tracking Status */}
        {isTracking && currentLocation && (
          <Card className="bg-primary/5 border-primary/20">
            <CardContent className="p-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-3 w-3 bg-primary rounded-full animate-pulse" />
                <span className="text-sm font-medium">Live tracking active</span>
              </div>
              <span className="text-xs text-muted-foreground">
                Accuracy: ±{Math.round(currentLocation.accuracy || 0)}m
              </span>
            </CardContent>
          </Card>
        )}

        {(trackingError || directionsError) && (
          <Card className="bg-destructive/10 border-destructive/20">
            <CardContent className="p-3 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-destructive" />
              <span className="text-sm text-destructive">{trackingError || directionsError}</span>
            </CardContent>
          </Card>
        )}

        {/* Map Container */}
        <Card className="overflow-hidden">
          <CardContent className="p-0">
            {isLoading ? (
              <Skeleton className="h-[400px] w-full" />
            ) : activePickups.length === 0 ? (
              <div className="h-[400px] flex flex-col items-center justify-center bg-muted/30">
                <MapPin className="h-12 w-12 text-muted-foreground mb-4" />
                <p className="text-muted-foreground">No active pickups to display</p>
              </div>
            ) : (
              <MapContainer
                center={defaultCenter}
                zoom={12}
                style={{ height: '400px', width: '100%' }}
                className="z-0"
              >
                <TileLayer
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                />
                
                <FitBounds bounds={mapBounds} />
                
                {/* Current location marker */}
                {(currentLocation || userLocation) && (
                  <Marker 
                    position={[
                      currentLocation?.lat || userLocation!.lat, 
                      currentLocation?.lng || userLocation!.lng
                    ]}
                    icon={currentLocationIcon}
                  >
                    <Popup>Your current location</Popup>
                  </Marker>
                )}
                
                {/* Route line - use actual route geometry if available, otherwise simple line */}
                {routeGeometry && routeGeometry.length > 1 ? (
                  <Polyline
                    positions={routeGeometry}
                    color="#00897b"
                    weight={5}
                    opacity={0.9}
                  />
                ) : simpleRouteCoords.length > 1 ? (
                  <Polyline
                    positions={simpleRouteCoords}
                    color="#00897b"
                    weight={4}
                    opacity={0.8}
                    dashArray="10, 5"
                  />
                ) : null}
                
                {/* Pickup markers */}
                {optimizedRoute.map((pickup, index) => {
                  if (!pickup.latitude || !pickup.longitude) return null;
                  
                  const color = statusColors[pickup.status || 'pending'];
                  
                  return (
                    <Marker
                      key={pickup.id}
                      position={[Number(pickup.latitude), Number(pickup.longitude)]}
                      icon={createNumberedIcon(index + 1, color)}
                      eventHandlers={{
                        click: () => setSelectedPickup(pickup),
                      }}
                    >
                      <Popup>
                        <div className="text-sm">
                          <strong>{pickup.pickup_id}</strong>
                          <br />
                          {wasteTypeIcons[pickup.waste_type]} {pickup.waste_type}
                          <br />
                          {pickup.address}
                        </div>
                      </Popup>
                    </Marker>
                  );
                })}
              </MapContainer>
            )}
          </CardContent>
        </Card>

        {/* Action Buttons */}
        {optimizedRoute.length > 1 && (
          <div className="grid grid-cols-2 gap-3">
            <Button 
              variant="outline"
              className="gap-2" 
              onClick={fetchDirections}
              disabled={isLoadingDirections}
            >
              <List className="h-4 w-4" />
              {isLoadingDirections ? 'Loading...' : 'Get Directions'}
            </Button>
            <Button 
              className="gap-2" 
              onClick={openOptimizedRoute}
            >
              <Navigation className="h-4 w-4" />
              Open in Maps
            </Button>
          </div>
        )}

        {/* Turn-by-Turn Directions Panel */}
        {showDirections && routeData && (
          <Card className="animate-fade-in">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Navigation className="h-5 w-5 text-primary" />
                  <h3 className="font-semibold">Turn-by-Turn Directions</h3>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={() => { setShowDirections(false); clearRoute(); setRouteGeometry(null); }}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
              
              <div className="flex items-center gap-4 mb-4 text-sm text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Route className="h-4 w-4" />
                  {formatDistance(routeData.totalDistance)}
                </span>
                <span className="flex items-center gap-1">
                  <Clock className="h-4 w-4" />
                  {formatDuration(routeData.totalDuration)}
                </span>
              </div>

              <ScrollArea className="h-[300px] pr-4">
                <div className="space-y-1">
                  {routeData.directions.map((direction, index) => (
                    <div 
                      key={index}
                      className={cn(
                        "flex items-start gap-3 p-3 rounded-lg transition-colors",
                        direction.type === 'arrive' && "bg-success/10",
                        direction.type === 'waypoint' && "bg-warning/10",
                        direction.type !== 'arrive' && direction.type !== 'waypoint' && "hover:bg-muted/50"
                      )}
                    >
                      <div className="flex-shrink-0 w-8 h-8 rounded-full bg-muted flex items-center justify-center text-lg">
                        {getDirectionIcon(direction.type, direction.modifier)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">{direction.instruction}</p>
                        {direction.distance > 0 && (
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {formatDistance(direction.distance)} · {formatDuration(direction.duration)}
                          </p>
                        )}
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground flex-shrink-0 mt-1" />
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        )}

        {/* Selected Pickup Details */}
        {selectedPickup && !showDirections && (
          <Card className="animate-fade-in">
            <CardContent className="p-4">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{wasteTypeIcons[selectedPickup.waste_type]}</span>
                  <div>
                    <p className="font-semibold">{selectedPickup.pickup_id}</p>
                    <p className="text-sm text-muted-foreground truncate max-w-[200px]">
                      {selectedPickup.address}
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button 
                    size="sm" 
                    variant="outline"
                    onClick={() => openInGoogleMaps(selectedPickup)}
                  >
                    <Navigation className="h-4 w-4 mr-1" />
                    Navigate
                  </Button>
                  <Button size="sm" asChild>
                    <Link to={`/delivery/pickups/${selectedPickup.id}`}>
                      <ExternalLink className="h-4 w-4 mr-1" />
                      Details
                    </Link>
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Optimized Pickup List */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-lg font-semibold">Optimized Route</h2>
            <Badge variant="secondary" className="gap-1">
              <Route className="h-3 w-3" />
              AI Optimized
            </Badge>
          </div>
          <div className="space-y-2">
            {optimizedRoute.map((pickup, index) => (
              <Card 
                key={pickup.id} 
                className={cn(
                  "cursor-pointer transition-all hover:bg-secondary/50",
                  selectedPickup?.id === pickup.id && "ring-2 ring-primary"
                )}
                onClick={() => setSelectedPickup(pickup)}
              >
                <CardContent className="p-3">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-sm",
                      pickup.status === 'pending' && "bg-warning",
                      pickup.status === 'accepted' && "bg-info",
                      pickup.status === 'picked' && "bg-primary"
                    )}>
                      {index + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-lg">{wasteTypeIcons[pickup.waste_type]}</span>
                        <span className="font-medium truncate">{pickup.pickup_id}</span>
                        <Badge variant="outline" className="text-xs capitalize">
                          {pickup.status}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground truncate">
                        {pickup.address}
                      </p>
                    </div>
                    <Button 
                      size="icon" 
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        openInGoogleMaps(pickup);
                      }}
                    >
                      <Navigation className="h-4 w-4" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </DeliveryLayout>
  );
}
