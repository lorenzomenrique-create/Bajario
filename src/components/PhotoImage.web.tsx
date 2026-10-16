import { useEffect, useState } from 'react';
import { Image, type ImageResizeMode, type StyleProp, type ImageStyle } from 'react-native';
import { isStoredPhoto, loadPhotoUrl } from '../services/photos';

interface Props {
  uri: string | null;
  label?: string;
  style?: StyleProp<ImageStyle>;
  resizeMode?: ImageResizeMode;
  onError?: () => void;
}

export function PhotoImage({ uri, label, style, resizeMode = 'cover', onError }: Props) {
  const [stored, setStored] = useState<{ key: string; url: string | null } | null>(null);

  useEffect(() => {
    // A freshly picked photo is already a blob/data URL; only stored photos
    // need an IndexedDB lookup, which has to finish asynchronously.
    if (!uri || !isStoredPhoto(uri)) return;
    let active = true;
    loadPhotoUrl(uri)
      .then((url) => {
        if (active) setStored({ key: uri, url });
      })
      .catch(() => {
        if (active) setStored({ key: uri, url: null });
      });
    return () => {
      active = false;
    };
  }, [uri]);

  // The visible URL is derived during render, so the previous photo never stays
  // on screen while the next one is being resolved.
  const target = !uri ? null : isStoredPhoto(uri) ? (stored?.key === uri ? stored.url : null) : uri;
  if (!target) return null;
  return (
    <Image
      accessibilityLabel={label}
      source={{ uri: target }}
      style={style}
      resizeMode={resizeMode}
      onError={onError}
    />
  );
}
