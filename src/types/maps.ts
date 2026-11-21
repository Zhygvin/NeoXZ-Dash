export type GeoWaypointCategory = 'operations' | 'datacenter' | 'waypoint' | 'hq';

export interface GeoWaypointRecord {
  id: string;
  label: string;
  placeId: string;
  formattedAddress: string;
  lat: number;
  lng: number;
  category: GeoWaypointCategory;
  enforcedBy: string;
  createdAt: string;
  updatedAt: string;
}

export type MapsTravelMode = 'DRIVING' | 'WALKING' | 'BICYCLING' | 'TWO_WHEELER' | 'TRANSIT';

export interface ComputedRouteSummary {
  distanceMeters: number;
  durationMillis: number;
  travelMode: MapsTravelMode;
  originLabel: string;
  destinationLabel: string;
}

export interface DiscoveredPlacePin {
  id: string;
  displayName: string;
  formattedAddress: string;
  location: { lat: number; lng: number };
  rating?: number;
  userRatingCount?: number;
  iconBackgroundColor?: string;
  svgIconMaskURI?: string;
}
