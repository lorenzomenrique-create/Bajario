import type { StyleProp, ViewStyle } from 'react-native';

export interface MapPoint { latitude: number; longitude: number }
export interface MapMarker extends MapPoint { id: string; name: string }

export interface OsmMapHandle { center: (point: MapPoint, zoom?: number) => void }

export interface OsmMapProps {
  initialCenter?: MapPoint; initialZoom?: number; markers?: MapMarker[]; editable?: boolean;
  style?: StyleProp<ViewStyle>;
  onTap?: (point: MapPoint) => void;
  onLongPress?: (point: MapPoint) => void;
  onSelect?: (id: string) => void;
}
