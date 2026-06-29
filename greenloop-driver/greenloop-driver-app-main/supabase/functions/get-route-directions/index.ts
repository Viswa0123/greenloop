import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface Coordinate {
  lat: number;
  lng: number;
}

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { coordinates } = await req.json() as { coordinates: Coordinate[] };

    if (!coordinates || coordinates.length < 2) {
      console.error('Invalid coordinates provided:', coordinates);
      return new Response(
        JSON.stringify({ error: 'At least 2 coordinates are required' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`Fetching route for ${coordinates.length} waypoints`);

    // Format coordinates for OSRM: lng,lat;lng,lat;...
    const coordString = coordinates
      .map(c => `${c.lng},${c.lat}`)
      .join(';');

    // Call OSRM public API
    const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson&steps=true&annotations=true`;
    
    console.log('Calling OSRM API...');
    const response = await fetch(osrmUrl);
    
    if (!response.ok) {
      console.error('OSRM API error:', response.status, response.statusText);
      throw new Error(`OSRM API error: ${response.status}`);
    }

    const data = await response.json();
    
    if (data.code !== 'Ok') {
      console.error('OSRM returned error code:', data.code);
      throw new Error(`OSRM error: ${data.code}`);
    }

    const route = data.routes[0];
    const legs = route.legs;

    // Extract turn-by-turn directions
    const directions = [];
    let stepNumber = 1;

    for (let legIndex = 0; legIndex < legs.length; legIndex++) {
      const leg = legs[legIndex];
      
      for (const step of leg.steps) {
        if (step.maneuver.type === 'arrive' && legIndex < legs.length - 1) {
          // This is a waypoint arrival, not the final destination
          directions.push({
            step: stepNumber++,
            instruction: `Arrive at stop ${legIndex + 1}`,
            distance: 0,
            duration: 0,
            type: 'waypoint',
            modifier: step.maneuver.modifier || '',
            location: step.maneuver.location,
          });
        } else {
          directions.push({
            step: stepNumber++,
            instruction: formatInstruction(step),
            distance: Math.round(step.distance),
            duration: Math.round(step.duration),
            type: step.maneuver.type,
            modifier: step.maneuver.modifier || '',
            location: step.maneuver.location,
            name: step.name || '',
          });
        }
      }
    }

    const result = {
      totalDistance: Math.round(route.distance),
      totalDuration: Math.round(route.duration),
      geometry: route.geometry,
      directions: directions.filter(d => d.type !== 'depart' || d.step === 1),
    };

    console.log(`Route calculated: ${result.totalDistance}m, ${result.totalDuration}s, ${result.directions.length} steps`);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error getting route directions:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

function formatInstruction(step: any): string {
  const type = step.maneuver.type;
  const modifier = step.maneuver.modifier || '';
  const name = step.name || 'the road';

  const modifierMap: Record<string, string> = {
    'left': 'left',
    'right': 'right',
    'slight left': 'slight left',
    'slight right': 'slight right',
    'sharp left': 'sharp left',
    'sharp right': 'sharp right',
    'straight': 'straight',
    'uturn': 'U-turn',
  };

  const direction = modifierMap[modifier] || modifier;

  switch (type) {
    case 'depart':
      return `Start on ${name}`;
    case 'arrive':
      return 'Arrive at destination';
    case 'turn':
      return `Turn ${direction} onto ${name}`;
    case 'new name':
      return `Continue onto ${name}`;
    case 'merge':
      return `Merge ${direction} onto ${name}`;
    case 'on ramp':
      return `Take the ramp ${direction}`;
    case 'off ramp':
      return `Take the exit ${direction}`;
    case 'fork':
      return `Take the ${direction} fork onto ${name}`;
    case 'end of road':
      return `Turn ${direction} at the end onto ${name}`;
    case 'continue':
      return `Continue ${direction} on ${name}`;
    case 'roundabout':
      return `Enter the roundabout and take exit onto ${name}`;
    case 'rotary':
      return `Enter the rotary and take exit onto ${name}`;
    case 'roundabout turn':
      return `At the roundabout, take the ${direction} exit onto ${name}`;
    case 'notification':
      return step.name || 'Continue';
    default:
      return direction ? `Go ${direction} on ${name}` : `Continue on ${name}`;
  }
}
