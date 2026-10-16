import { Image, type ImageResizeMode, type StyleProp, type ImageStyle } from 'react-native';
import { photoUri } from '../services/photos';

interface Props {
  uri: string | null;
  label?: string;
  style?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  onError?: () => void;
}

export function PhotoImage({ uri, label, style, resizeMode = 'cover', onError }: Props) {
  if (!uri) return null;
  return (
    <Image
      accessibilityLabel={label}
      source={{ uri: photoUri(uri) }}
      style={style}
      resizeMode={resizeMode}
      onError={onError}
    />
  );
}
