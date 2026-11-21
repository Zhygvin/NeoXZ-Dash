import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  APIProvider,
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiIsLoaded,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  AlertTriangle,
  Bookmark,
  Compass,
  ExternalLink,
  Layers,
  LocateFixed,
  MapPin,
  Navigation,
  RefreshCw,
  Route as RouteIcon,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { collection, deleteDoc, doc, onSnapshot, query, setDoc, where } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import type {
  ComputedRouteSummary,
  DiscoveredPlacePin,
  GeoWaypointCategory,
  GeoWaypointRecord,
  MapsTravelMode,
} from '../types/maps';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
const DEFAULT_CENTER: google.maps.LatLngLiteral = { lat: 14.5995, lng: 120.9842 }; // Metro Manila, PH
const ATTRIBUTION_IDS = ['gmp_mcp_codeassist_v1_aistudio'];
const AUTHORIZED_EMAIL = 'neilbalog07@gmail.com';

interface ActivePinDescriptor {
  id: string;
  label: string;
  formattedAddress: string;
  placeId: string;
  location: { lat: number; lng: number };
  source: 'search' | 'saved' | 'user';
}

function useAutocompleteSuggestions(inputString: string) {
  const placesLib = useMapsLibrary('places');
  const sessionTokenRef = useRef<google.maps.places.AutocompleteSessionToken | null>(null);
  const [suggestions, setSuggestions] = useState<google.maps.places.AutocompleteSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (!placesLib) return;
    const trimmed = inputString.trim();
    if (!trimmed) {
      setSuggestions([]);
      return;
    }

    const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
    if (!sessionTokenRef.current) {
      sessionTokenRef.current = new AutocompleteSessionToken();
    }

    let cancelled = false;
    setIsLoading(true);

    AutocompleteSuggestion.fetchAutocompleteSuggestions({
      input: trimmed,
      sessionToken: sessionTokenRef.current,
    })
      .then((res) => {
        if (!cancelled) {
          setSuggestions(res.suggestions || []);
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSuggestions([]);
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, inputString]);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    setSuggestions([]);
  }, []);

  return { suggestions, isLoading, resetSession };
}

interface InteractivePinProps {
  pin: ActivePinDescriptor;
  isSelected: boolean;
  onSelect: (pin: ActivePinDescriptor) => void;
  onCloseInfo: () => void;
  onSetOrigin: (pin: ActivePinDescriptor) => void;
  onSetDestination: (pin: ActivePinDescriptor) => void;
  onSaveWaypoint: (pin: ActivePinDescriptor) => void;
}

const InteractiveAdvancedPin: React.FC<InteractivePinProps> = ({
  pin,
  isSelected,
  onSelect,
  onCloseInfo,
  onSetOrigin,
  onSetDestination,
  onSaveWaypoint,
}) => {
  const [markerRef, marker] = useAdvancedMarkerRef();

  const pinPalette = useMemo(() => {
    if (pin.source === 'saved') {
      return { background: '#10b981', borderColor: '#065f46', glyphColor: '#ffffff' };
    }
    if (pin.source === 'user') {
      return { background: '#38bdf8', borderColor: '#0369a1', glyphColor: '#ffffff' };
    }
    return { background: '#f59e0b', borderColor: '#b45309', glyphColor: '#111827' };
  }, [pin.source]);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={pin.location}
        title={pin.label}
        onClick={() => onSelect(pin)}
      >
        <Pin
          background={pinPalette.background}
          borderColor={pinPalette.borderColor}
          glyphColor={pinPalette.glyphColor}
        />
      </AdvancedMarker>

      {isSelected && marker && (
        <InfoWindow anchor={marker} maxWidth={280} onCloseClick={onCloseInfo}>
          <div className="text-slate-900 space-y-2 p-1">
            <div>
              <p className="font-semibold text-sm leading-tight">{pin.label}</p>
              {pin.formattedAddress && (
                <p className="text-xs text-slate-600 mt-0.5">{pin.formattedAddress}</p>
              )}
              <p className="text-[11px] font-mono text-slate-500 mt-1">
                {pin.location.lat.toFixed(5)}, {pin.location.lng.toFixed(5)}
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-1 border-t border-slate-200">
              <button
                type="button"
                onClick={() => onSetOrigin(pin)}
                className="px-2 py-1 text-[11px] font-medium rounded bg-slate-900 text-white hover:bg-slate-800"
              >
                Set Origin
              </button>
              <button
                type="button"
                onClick={() => onSetDestination(pin)}
                className="px-2 py-1 text-[11px] font-medium rounded bg-emerald-600 text-white hover:bg-emerald-700"
              >
                Set Destination
              </button>
              {pin.source !== 'saved' && (
                <button
                  type="button"
                  onClick={() => onSaveWaypoint(pin)}
                  className="px-2 py-1 text-[11px] font-medium rounded bg-amber-500 text-slate-950 hover:bg-amber-400"
                >
                  Save Waypoint
                </button>
              )}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

interface RouteOverlayProps {
  origin: { label: string; location: google.maps.LatLngLiteral } | null;
  destination: { label: string; location: google.maps.LatLngLiteral } | null;
  travelMode: MapsTravelMode;
  onRouteComputed: (summary: ComputedRouteSummary | null) => void;
  onRouteError: (msg: string | null) => void;
}

const RouteOverlay: React.FC<RouteOverlayProps> = ({
  origin,
  destination,
  travelMode,
  onRouteComputed,
  onRouteError,
}) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');
  const polylinesRef = useRef<google.maps.Polyline[]>([]);

  useEffect(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    if (!routesLib || !map || !origin || !destination) {
      onRouteComputed(null);
      return;
    }

    let cancelled = false;
    onRouteError(null);

    const request = {
      origin: origin.location,
      destination: destination.location,
      travelMode,
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport', 'legs'],
    };

    (routesLib.Route as any)
      .computeRoutes(request)
      .then(({ routes }: { routes: any[] }) => {
        if (cancelled) return;
        if (!routes || routes.length === 0) {
          onRouteError('No route found between the selected locations.');
          onRouteComputed(null);
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines: google.maps.Polyline[] = primaryRoute.createPolylines();
        newPolylines.forEach((polyline) => {
          polyline.setOptions({
            strokeColor: '#10b981',
            strokeWeight: 5,
            strokeOpacity: 0.9,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport);
        }

        onRouteComputed({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
          travelMode,
          originLabel: origin.label,
          destinationLabel: destination.label,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        console.error('Route calculation error:', err);
        onRouteError(
          'Unable to load route data. Please check your network, API key restrictions, or Cloud billing quota.'
        );
        onRouteComputed(null);
      });

    return () => {
      cancelled = true;
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [routesLib, map, origin, destination, travelMode, onRouteComputed, onRouteError]);

  return null;
};

interface MapsWorkspaceProps {
  waypoints: GeoWaypointRecord[];
  onSaveWaypoint: (pin: ActivePinDescriptor, category?: GeoWaypointCategory) => Promise<void>;
  onDeleteWaypoint: (id: string) => Promise<void>;
  onRefreshWaypoint: (wp: GeoWaypointRecord, place: google.maps.places.Place) => Promise<void>;
}

const MapsWorkspace: React.FC<MapsWorkspaceProps> = ({
  waypoints,
  onSaveWaypoint,
  onDeleteWaypoint,
  onRefreshWaypoint,
}) => {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const isLoaded = useApiIsLoaded();
  const loadingStatus = useApiLoadingStatus();

  const [searchInput, setSearchInput] = useState('');
  const [textQuery, setTextQuery] = useState('');
  const [discoveredPins, setDiscoveredPins] = useState<DiscoveredPlacePin[]>([]);
  const [selectedPin, setSelectedPin] = useState<ActivePinDescriptor | null>(null);
  const [userLocationPin, setUserLocationPin] = useState<ActivePinDescriptor | null>(null);

  const [originPoint, setOriginPoint] = useState<{
    label: string;
    location: google.maps.LatLngLiteral;
  } | null>(null);
  const [destinationPoint, setDestinationPoint] = useState<{
    label: string;
    location: google.maps.LatLngLiteral;
  } | null>(null);
  const [travelMode, setTravelMode] = useState<MapsTravelMode>('DRIVING');
  const [routeSummary, setRouteSummary] = useState<ComputedRouteSummary | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [isSearchingText, setIsSearchingText] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<GeoWaypointCategory>('operations');

  const { suggestions, isLoading: isAutocompleting, resetSession } =
    useAutocompleteSuggestions(searchInput);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: [
            'id',
            'displayName',
            'formattedAddress',
            'location',
            'viewport',
            'svgIconMaskURI',
            'iconBackgroundColor',
          ],
        });

        const loc = place.location;
        if (!loc) return;

        const latLng = { lat: loc.lat(), lng: loc.lng() };
        const pin: DiscoveredPlacePin = {
          id: place.id || `place_${Date.now()}`,
          displayName: place.displayName || 'Selected Place',
          formattedAddress: place.formattedAddress || '',
          location: latLng,
          iconBackgroundColor: place.iconBackgroundColor || undefined,
          svgIconMaskURI: place.svgIconMaskURI || undefined,
        };

        setDiscoveredPins((prev) => [pin, ...prev.filter((item) => item.id !== pin.id)].slice(0, 12));
        setSelectedPin({
          id: pin.id,
          label: pin.displayName,
          formattedAddress: pin.formattedAddress,
          placeId: pin.id,
          location: pin.location,
          source: 'search',
        });

        if (map) {
          if (place.viewport) {
            map.fitBounds(place.viewport);
          } else {
            map.setCenter(latLng);
            map.setZoom(14);
          }
        }

        setSearchInput('');
        resetSession();
      } catch (err) {
        console.error('Place detail fetch error:', err);
        setStatusNotice(
          'Unable to retrieve place details. Please verify network connectivity or Places API (New) access.'
        );
      }
    },
    [placesLib, map, resetSession]
  );

  const handleTextSearch = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!placesLib || !textQuery.trim()) return;

      setIsSearchingText(true);
      setStatusNotice(null);
      try {
        const bounds = map?.getBounds()?.toJSON();
        const { places } = await placesLib.Place.searchByText({
          textQuery: textQuery.trim(),
          fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating', 'userRatingCount'],
          locationBias: bounds || { center: DEFAULT_CENTER, radius: 15000 },
          maxResultCount: 8,
        });

        const mapped: DiscoveredPlacePin[] = (places || [])
          .filter((p) => Boolean(p.location))
          .map((p) => ({
            id: p.id,
            displayName: p.displayName || 'Place',
            formattedAddress: p.formattedAddress || '',
            location: { lat: p.location!.lat(), lng: p.location!.lng() },
            rating: typeof p.rating === 'number' ? p.rating : undefined,
            userRatingCount: typeof p.userRatingCount === 'number' ? p.userRatingCount : undefined,
          }));

        setDiscoveredPins(mapped);
        if (mapped.length > 0 && map) {
          map.setCenter(mapped[0].location);
          map.setZoom(13);
        } else {
          setStatusNotice('No matching places found in the current search region.');
        }
      } catch (err) {
        console.error('Places searchByText error:', err);
        setStatusNotice(
          'Unable to complete Places search. Please verify Places API (New) is enabled on your Cloud project.'
        );
      } finally {
        setIsSearchingText(false);
      }
    },
    [placesLib, textQuery, map]
  );

  const handleLocateMe = useCallback(() => {
    if (!navigator.geolocation) {
      setStatusNotice('Browser geolocation is unavailable in this runtime.');
      return;
    }
    setStatusNotice(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        const pin: ActivePinDescriptor = {
          id: 'current-user-location',
          label: 'Operator Current Location',
          formattedAddress: 'Browser Geolocation (Consent Granted)',
          placeId: '',
          location: coords,
          source: 'user',
        };
        setUserLocationPin(pin);
        setSelectedPin(pin);
        if (map) {
          map.setCenter(coords);
          map.setZoom(14);
        }
      },
      (err) => {
        setStatusNotice(`Location permission declined or unavailable (${err.message}).`);
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }, [map]);

  const handleRefreshWaypointFromPlaces = useCallback(
    async (wp: GeoWaypointRecord) => {
      if (!placesLib || !wp.placeId) return;
      try {
        const place = new placesLib.Place({ id: wp.placeId });
        await place.fetchFields({ fields: ['id', 'displayName', 'formattedAddress', 'location'] });
        await onRefreshWaypoint(wp, place);
        setStatusNotice(`Refreshed "${wp.label}" from Places API (New).`);
      } catch (err) {
        console.error('Failed to refresh waypoint:', err);
        setStatusNotice('Unable to refresh cached Place details. Check API configuration.');
      }
    },
    [placesLib, onRefreshWaypoint]
  );

  const allPins = useMemo<ActivePinDescriptor[]>(() => {
    const items: ActivePinDescriptor[] = waypoints.map((wp) => ({
      id: `wp_${wp.id}`,
      label: wp.label,
      formattedAddress: wp.formattedAddress,
      placeId: wp.placeId,
      location: { lat: wp.lat, lng: wp.lng },
      source: 'saved',
    }));

    discoveredPins.forEach((p) => {
      items.push({
        id: p.id,
        label: p.displayName,
        formattedAddress: p.formattedAddress,
        placeId: p.id,
        location: p.location,
        source: 'search',
      });
    });

    if (userLocationPin) {
      items.push(userLocationPin);
    }
    return items;
  }, [waypoints, discoveredPins, userLocationPin]);

  const hasApiFailure =
    loadingStatus === APILoadingStatus.AUTH_FAILURE || loadingStatus === APILoadingStatus.FAILED;

  return (
    <div className="space-y-6">
      {hasApiFailure && (
        <div className="p-4 rounded-xl bg-rose-950/50 border border-rose-500/40 flex items-start gap-3 text-rose-200 text-sm">
          <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-rose-100">Google Maps Platform Authentication / Load Error</p>
            <p className="text-xs text-rose-200/80 mt-1">
              Unable to load Google Maps Platform services. Please check your network, API key HTTP
              referrer restrictions, or Google Cloud billing configuration.
            </p>
          </div>
        </div>
      )}

      {statusNotice && (
        <div className="p-3 rounded-xl bg-amber-950/40 border border-amber-500/30 text-amber-200 text-xs flex items-center justify-between">
          <span>{statusNotice}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            className="text-amber-300 hover:text-white underline ml-4"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Controls Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3 relative">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
              <Compass className="w-4 h-4" /> Places API (New) Autocomplete
            </h3>
            <span className="text-[11px] text-slate-400 font-mono">Session-Token Bundled</span>
          </div>
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search address, facility, or city..."
              className="w-full pl-9 pr-4 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-emerald-500"
            />
            {isAutocompleting && (
              <span className="absolute right-3 top-2.5 text-[11px] text-slate-400">Loading...</span>
            )}
          </div>
          {suggestions.length > 0 && (
            <ul className="bg-slate-950 border border-slate-700 rounded-lg divide-y divide-slate-800 max-h-52 overflow-y-auto">
              {suggestions.map((s, idx) => (
                <li key={s.placePrediction?.placeId || idx}>
                  <button
                    type="button"
                    onClick={() => handleSelectSuggestion(s)}
                    className="w-full text-left px-3 py-2 text-xs text-slate-200 hover:bg-slate-800/80 flex items-center gap-2"
                  >
                    <MapPin className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span className="truncate">{s.placePrediction?.text.text}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <form
          onSubmit={handleTextSearch}
          className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-sky-400 flex items-center gap-2">
              <Layers className="w-4 h-4" /> Viewport Text Search (Place.searchByText)
            </h3>
            <button
              type="button"
              onClick={handleLocateMe}
              className="text-xs text-sky-300 hover:text-sky-200 flex items-center gap-1"
            >
              <LocateFixed className="w-3.5 h-3.5" /> Locate Me
            </button>
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={textQuery}
              onChange={(e) => setTextQuery(e.target.value)}
              placeholder="e.g., data center, port terminal, cloud hub..."
              className="flex-1 px-3 py-2 bg-slate-950 border border-slate-700 rounded-lg text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-sky-500"
            />
            <button
              type="submit"
              disabled={!isLoaded || isSearchingText}
              className="px-4 py-2 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white text-xs font-semibold rounded-lg"
            >
              {isSearchingText ? 'Searching...' : 'Search Area'}
            </button>
          </div>
          <div className="flex items-center justify-between text-[11px] text-slate-400">
            <span>SDK Status: {isLoaded ? 'Maps JS Ready' : 'Initializing...'}</span>
            <span>Active Pins: {allPins.length}</span>
          </div>
        </form>
      </div>

      {/* Map + Side Telemetry & Routing Panel */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-slate-900/80 border border-slate-800 rounded-xl overflow-hidden">
          <div className="w-full h-[540px] relative">
            <GoogleMap
              mapId="DEMO_MAP_ID"
              defaultCenter={DEFAULT_CENTER}
              defaultZoom={11}
              gestureHandling="greedy"
              internalUsageAttributionIds={ATTRIBUTION_IDS}
              onClick={() => setSelectedPin(null)}
              style={{ width: '100%', height: '100%' }}
            >
              {allPins.map((pin) => (
                <InteractiveAdvancedPin
                  key={pin.id}
                  pin={pin}
                  isSelected={selectedPin?.id === pin.id}
                  onSelect={setSelectedPin}
                  onCloseInfo={() => setSelectedPin(null)}
                  onSetOrigin={(p) =>
                    setOriginPoint({ label: p.label, location: p.location })
                  }
                  onSetDestination={(p) =>
                    setDestinationPoint({ label: p.label, location: p.location })
                  }
                  onSaveWaypoint={(p) => onSaveWaypoint(p, selectedCategory)}
                />
              ))}

              <RouteOverlay
                origin={originPoint}
                destination={destinationPoint}
                travelMode={travelMode}
                onRouteComputed={setRouteSummary}
                onRouteError={setRouteError}
              />
            </GoogleMap>
          </div>
        </div>

        {/* Right Side Control Column: Routes API + Firestore Saved Waypoints */}
        <div className="space-y-4">
          {/* Routes API Card */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                <RouteIcon className="w-4 h-4" /> Routes API (Route.computeRoutes)
              </h3>
              {(originPoint || destinationPoint) && (
                <button
                  type="button"
                  onClick={() => {
                    setOriginPoint(null);
                    setDestinationPoint(null);
                    setRouteSummary(null);
                    setRouteError(null);
                  }}
                  className="text-[11px] text-slate-400 hover:text-white"
                >
                  Clear
                </button>
              )}
            </div>

            <div className="space-y-2 text-xs">
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block text-[11px]">Origin</span>
                <span className="text-slate-100 font-medium">
                  {originPoint ? originPoint.label : 'Click any map marker -> Set Origin'}
                </span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800">
                <span className="text-slate-400 block text-[11px]">Destination</span>
                <span className="text-slate-100 font-medium">
                  {destinationPoint ? destinationPoint.label : 'Click any map marker -> Set Destination'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-slate-400 text-[11px]" htmlFor="gmp-travel-mode">
                  Mode:
                </label>
                <select
                  id="gmp-travel-mode"
                  value={travelMode}
                  onChange={(e) => setTravelMode(e.target.value as MapsTravelMode)}
                  className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                >
                  <option value="DRIVING">DRIVING</option>
                  <option value="WALKING">WALKING</option>
                  <option value="BICYCLING">BICYCLING</option>
                  <option value="TWO_WHEELER">TWO_WHEELER</option>
                  <option value="TRANSIT">TRANSIT</option>
                </select>
              </div>
            </div>

            {routeError && (
              <div className="p-2.5 rounded-lg bg-rose-950/40 border border-rose-500/30 text-rose-200 text-xs">
                {routeError}
              </div>
            )}

            {routeSummary && (
              <div className="p-3 rounded-lg bg-emerald-950/30 border border-emerald-500/30 grid grid-cols-2 gap-2 text-xs">
                <div>
                  <span className="text-emerald-300/80 block text-[11px]">Distance</span>
                  <span className="text-white font-semibold text-sm">
                    {(routeSummary.distanceMeters / 1000).toFixed(2)} km
                  </span>
                </div>
                <div>
                  <span className="text-emerald-300/80 block text-[11px]">Est. Duration</span>
                  <span className="text-white font-semibold text-sm">
                    {Math.max(1, Math.round(routeSummary.durationMillis / 60000))} mins
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Firestore Waypoints Card */}
          <div className="bg-slate-900/70 border border-slate-800 rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-amber-400 flex items-center gap-2">
                <Bookmark className="w-4 h-4" /> Firestore GeoWaypoints ({waypoints.length})
              </h3>
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value as GeoWaypointCategory)}
                className="bg-slate-950 border border-slate-700 rounded px-2 py-1 text-[11px] text-slate-200"
                aria-label="Waypoint Category"
              >
                <option value="operations">operations</option>
                <option value="datacenter">datacenter</option>
                <option value="hq">hq</option>
                <option value="waypoint">waypoint</option>
              </select>
            </div>

            <p className="text-[11px] text-slate-400 leading-relaxed">
              Persisted to project <span className="font-mono text-slate-300">neoxz-core-alpha-v16-pro</span>.
              Place IDs are durable; refresh cached coordinates within 30 consecutive days per Google Maps
              Service Specific Terms.
            </p>

            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {waypoints.length === 0 ? (
                <div className="text-xs text-slate-500 py-4 text-center border border-dashed border-slate-800 rounded-lg">
                  Search for a place and select &ldquo;Save Waypoint&rdquo; on its marker InfoWindow.
                </div>
              ) : (
                waypoints.map((wp) => (
                  <div
                    key={wp.id}
                    className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 flex items-start justify-between gap-2"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (map) {
                          map.setCenter({ lat: wp.lat, lng: wp.lng });
                          map.setZoom(14);
                        }
                        setSelectedPin({
                          id: `wp_${wp.id}`,
                          label: wp.label,
                          formattedAddress: wp.formattedAddress,
                          placeId: wp.placeId,
                          location: { lat: wp.lat, lng: wp.lng },
                          source: 'saved',
                        });
                      }}
                      className="text-left flex-1 min-w-0"
                    >
                      <p className="text-xs font-semibold text-slate-100 truncate">{wp.label}</p>
                      <p className="text-[11px] text-slate-400 truncate">{wp.formattedAddress}</p>
                      <span className="inline-block mt-1 px-1.5 py-0.5 text-[10px] font-mono rounded bg-slate-800 text-emerald-300">
                        {wp.category}
                      </span>
                    </button>
                    <div className="flex items-center gap-1 shrink-0">
                      {wp.placeId && (
                        <button
                          type="button"
                          onClick={() => handleRefreshWaypointFromPlaces(wp)}
                          title="Refresh place coordinates (30-day Terms compliance)"
                          className="p-1 text-slate-400 hover:text-sky-400"
                        >
                          <RefreshCw className="w-3.5 h-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDeleteWaypoint(wp.id)}
                        title="Delete waypoint"
                        className="p-1 text-slate-400 hover:text-rose-400"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export const GoogleMapsTab: React.FC = () => {
  const [waypoints, setWaypoints] = useState<GeoWaypointRecord[]>([]);
  const [firestoreFeedback, setFirestoreFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!auth.currentUser) return;
    const waypointsRef = collection(db, 'geoWaypoints');
    const q = query(waypointsRef, where('enforcedBy', '==', AUTHORIZED_EMAIL));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const rows: GeoWaypointRecord[] = snapshot.docs.map((d) => d.data() as GeoWaypointRecord);
        rows.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
        setWaypoints(rows);
      },
      (error) => {
        try {
          handleFirestoreError(error, OperationType.GET, 'geoWaypoints');
        } catch (wrapped: any) {
          setFirestoreFeedback(wrapped?.message || 'Unable to sync geoWaypoints from Firestore.');
        }
      }
    );

    return () => unsubscribe();
  }, []);

  const handleSaveWaypoint = useCallback(
    async (pin: ActivePinDescriptor, category: GeoWaypointCategory = 'operations') => {
      const safeId = (pin.placeId || pin.id || `wp_${Date.now()}`)
        .replace(/[^a-zA-Z0-9_-]/g, '_')
        .slice(0, 128);
      const now = new Date().toISOString();
      const payload: GeoWaypointRecord = {
        id: safeId,
        label: pin.label.trim().slice(0, 160) || 'Sovereign Waypoint',
        placeId: (pin.placeId || '').slice(0, 256),
        formattedAddress: (pin.formattedAddress || '').slice(0, 512),
        lat: Number(pin.location.lat),
        lng: Number(pin.location.lng),
        category,
        enforcedBy: AUTHORIZED_EMAIL,
        createdAt: now,
        updatedAt: now,
      };

      try {
        await setDoc(doc(db, 'geoWaypoints', safeId), payload);
        setFirestoreFeedback(`Waypoint "${payload.label}" persisted to Firestore (geoWaypoints/${safeId}).`);
      } catch (error) {
        try {
          handleFirestoreError(error, OperationType.WRITE, `geoWaypoints/${safeId}`);
        } catch (wrapped: any) {
          setFirestoreFeedback(wrapped?.message || 'Failed to save waypoint.');
        }
      }
    },
    []
  );

  const handleRefreshWaypoint = useCallback(
    async (wp: GeoWaypointRecord, place: google.maps.places.Place) => {
      const loc = place.location;
      const payload: GeoWaypointRecord = {
        ...wp,
        label: (place.displayName || wp.label).slice(0, 160),
        formattedAddress: (place.formattedAddress || wp.formattedAddress).slice(0, 512),
        lat: loc ? loc.lat() : wp.lat,
        lng: loc ? loc.lng() : wp.lng,
        updatedAt: new Date().toISOString(),
      };
      try {
        await setDoc(doc(db, 'geoWaypoints', wp.id), payload);
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, `geoWaypoints/${wp.id}`);
      }
    },
    []
  );

  const handleDeleteWaypoint = useCallback(async (id: string) => {
    try {
      await deleteDoc(doc(db, 'geoWaypoints', id));
      setFirestoreFeedback(`Waypoint ${id} removed from Firestore.`);
    } catch (error) {
      try {
        handleFirestoreError(error, OperationType.DELETE, `geoWaypoints/${id}`);
      } catch (wrapped: any) {
        setFirestoreFeedback(wrapped?.message || 'Failed to delete waypoint.');
      }
    }
  }, []);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold uppercase tracking-wider">
            <Navigation className="w-4 h-4" /> Google Maps Platform — Zero-Legacy Geospatial Command
          </div>
          <h2 className="text-2xl font-bold text-white mt-1">
            Geospatial Operations &amp; Route Telemetry
          </h2>
          <p className="text-sm text-slate-400 mt-1 max-w-3xl">
            Powered by <span className="text-slate-200 font-mono">@vis.gl/react-google-maps</span>,{' '}
            <span className="text-slate-200">AdvancedMarkerElement</span>,{' '}
            <span className="text-slate-200">Places API (New)</span>, and{' '}
            <span className="text-slate-200">Routes API</span> synchronized with Firestore{' '}
            <span className="font-mono text-emerald-300">geoWaypoints</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="px-3 py-1.5 rounded-lg bg-emerald-950/60 border border-emerald-500/30 text-emerald-300 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" /> Single-Principal Lock
          </span>
          <a
            href="https://cloud.google.com/maps-platform/terms?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
            target="_blank"
            rel="noopener noreferrer"
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center gap-1.5"
          >
            GMP Terms <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>
      </div>

      {firestoreFeedback && (
        <div className="p-3 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-200 flex items-center justify-between">
          <span className="font-mono break-all">{firestoreFeedback}</span>
          <button
            type="button"
            onClick={() => setFirestoreFeedback(null)}
            className="text-slate-400 hover:text-white ml-4 shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {!MAPS_API_KEY ? (
        <div className="bg-slate-900/80 border border-amber-500/30 rounded-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-2">
              <h3 className="text-base font-semibold text-white">
                Google Maps API Key Configuration Required (`VITE_GOOGLE_MAPS_API_KEY`)
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Select a billed Google Cloud project in the <strong>Google Maps Settings</strong> panel
                or configure <code className="text-amber-300">VITE_GOOGLE_MAPS_API_KEY</code> in your
                environment secrets to activate interactive map rendering, Places API (New) autocomplete,
                and Routes API polyline calculation.
              </p>
              <div className="pt-2 flex flex-wrap gap-3 text-xs">
                <a
                  href="https://docs.cloud.google.com/api-keys/docs/add-restrictions-api-keys?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-lg bg-amber-500/15 border border-amber-500/40 text-amber-200 hover:bg-amber-500/25 inline-flex items-center gap-1.5"
                >
                  API Key Restriction Guide <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <a
                  href="https://maps.google.com/help/terms_maps/?utm_campaign=gmp_mcp_codeassist_v1_aistudio"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 inline-flex items-center gap-1.5"
                >
                  Google Maps End User Terms <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Saved Firestore Waypoints remain accessible even before Maps JS key is set */}
          <div className="border-t border-slate-800 pt-4">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
              Persisted Firestore GeoWaypoints ({waypoints.length})
            </h4>
            {waypoints.length === 0 ? (
              <p className="text-xs text-slate-500">
                No saved waypoints in <span className="font-mono">geoWaypoints</span> yet.
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {waypoints.map((wp) => (
                  <div
                    key={wp.id}
                    className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs flex items-start justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">{wp.label}</p>
                      <p className="text-slate-400 truncate">{wp.formattedAddress}</p>
                      <p className="text-[11px] font-mono text-emerald-400 mt-1">
                        {wp.lat.toFixed(5)}, {wp.lng.toFixed(5)}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteWaypoint(wp.id)}
                      className="text-slate-500 hover:text-rose-400 p-1"
                      title="Delete waypoint"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <APIProvider
          apiKey={MAPS_API_KEY}
          libraries={['places', 'routes', 'marker']}
          language="en"
          region="PH"
        >
          <MapsWorkspace
            waypoints={waypoints}
            onSaveWaypoint={handleSaveWaypoint}
            onDeleteWaypoint={handleDeleteWaypoint}
            onRefreshWaypoint={handleRefreshWaypoint}
          />
        </APIProvider>
      )}
    </div>
  );
};

export default GoogleMapsTab;
