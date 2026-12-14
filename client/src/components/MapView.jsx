
import { useEffect, useRef, useState } from 'react';
import { GoogleMap, MarkerF, useJsApiLoader } from '@react-google-maps/api';

const KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY;

function LiveMap({ center, markers = [], route, height, onMarkerClick, onRoute }) {
  const { isLoaded, loadError } = useJsApiLoader({
    googleMapsApiKey: KEY,
    id: 'annsetu-maps'
  });

  const mapRef = useRef(null);
  const linesRef = useRef([]);
  const [mapReady, setMapReady] = useState(false);
  const [routeError, setRouteError] = useState('');

  useEffect(() => {
    if (!isLoaded || !mapReady || !mapRef.current || !route) return;

    let cancelled = false;

    const drawRoute = async () => {
      try {
        setRouteError('');

        linesRef.current.forEach(line => line.setMap(null));
        linesRef.current = [];

        const origin = route.origin;
        const destination = route.destination;

        if (
          !origin || !destination ||
          !Number.isFinite(Number(origin.lat)) ||
          !Number.isFinite(Number(origin.lng)) ||
          !Number.isFinite(Number(destination.lat)) ||
          !Number.isFinite(Number(destination.lng))
        ) {
          throw new Error('Pickup or drop coordinates are missing or invalid.');
        }

        console.log('Pickup coordinates:', origin);
        console.log('Drop coordinates:', destination);

        const { Route } =
          await window.google.maps.importLibrary('routes');

        const { routes } = await Route.computeRoutes({
          origin: {
            lat: Number(origin.lat),
            lng: Number(origin.lng)
          },
          destination: {
            lat: Number(destination.lat),
            lng: Number(destination.lng)
          },
          travelMode: 'DRIVING',
          fields: [
            'path',
            'viewport',
            'distanceMeters',
            'durationMillis'
          ]
        });

        if (cancelled) return;

        if (!routes || routes.length === 0) {
          throw new Error('No driving route found.');
        }

        const result = routes[0];

        linesRef.current = result.createPolylines();

        linesRef.current.forEach(line => {
          line.setMap(mapRef.current);
        });

        if (result.viewport) {
          mapRef.current.fitBounds(result.viewport);
        } else {
          const bounds = new window.google.maps.LatLngBounds();
          result.path.forEach(point => bounds.extend(point));
          mapRef.current.fitBounds(bounds);
        }

        console.log('Route successfully displayed:', result);

        onRoute?.({
          distance: (result.distanceMeters / 1000).toFixed(1) + ' km',
          duration: Math.round(result.durationMillis / 60000) + ' min'
        });

      } catch (error) {
        console.error('Route error:', error);

        if (!cancelled) {
          setRouteError(error.message);
          onRoute?.(null);
        }
      }
    };

    drawRoute();

    return () => {
      cancelled = true;
      linesRef.current.forEach(line => line.setMap(null));
      linesRef.current = [];
    };
  }, [
    isLoaded,
    mapReady,
    route?.origin?.lat,
    route?.origin?.lng,
    route?.destination?.lat,
    route?.destination?.lng
  ]);

  if (loadError) {
    return <p className="card text-chilli">Google Maps failed to load. Check your API key.</p>;
  }

  if (!isLoaded) {
    return <div className="card">Loading map...</div>;
  }

  return (
    <>
      <GoogleMap
        mapContainerStyle={{
          height: height || 360,
          width: '100%',
          borderRadius: 12
        }}
        center={center}
        zoom={12}
        onLoad={map => {
          mapRef.current = map;
          setMapReady(true);
        }}
        onUnmount={() => {
          mapRef.current = null;
          setMapReady(false);
        }}
      >
        {markers.map(m => (
          <MarkerF
            key={m.id}
            position={m.position}
            title={m.title}
            onClick={() => onMarkerClick?.(m)}
          />
        ))}

        {route && (
          <>
            <MarkerF position={route.origin} title="Pickup Location" />
            <MarkerF position={route.destination} title="Drop Location" />
          </>
        )}
      </GoogleMap>

      {routeError && (
        <p className="mt-2 text-sm text-red-600">
          Route error: {routeError}
        </p>
      )}
    </>
  );
}

export default function MapView(props) {
  if (!KEY) {
    return (
      <div className="card bg-saffron-soft">
        <p className="font-bold">Map is switched off</p>
        <p className="text-sm">
          Add VITE_GOOGLE_MAPS_KEY to client/.env
        </p>
      </div>
    );
  }

  return (
    <LiveMap
      {...props}
      height={props.height || 360}
    />
  );
}
