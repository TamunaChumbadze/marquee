
import { useEffect, useState } from 'react';
import {
    Image,
    StyleSheet,
    View,
    type ImageStyle,
    type StyleProp,
    type ViewStyle,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Colors } from '@/constants/theme';

interface MediaPosterProps {
  posterPath: string | null;
  style?: StyleProp<ViewStyle>;
  imageStyle?: StyleProp<ImageStyle>;
}

function getPosterUri(posterPath: string): string {
  const path = posterPath.trim();

  if (
    path.startsWith('http://') ||
    path.startsWith('https://') ||
    path.startsWith('file://') ||
    path.startsWith('content://') ||
    path.startsWith('data:')
  ) {
    return path;
  }

  return `https://image.tmdb.org/t/p/w500/${path.replace(/^\/+/, '')}`;
}

export function MediaPoster({
  posterPath,
  style,
  imageStyle,
}: MediaPosterProps) {
  const [imageError, setImageError] = useState(false);

  useEffect(() => {
    setImageError(false);
  }, [posterPath]);

  const posterUri = posterPath?.trim()
    ? getPosterUri(posterPath)
    : null;

  if (!posterUri || imageError) {
    return (
      <View style={[styles.container, styles.placeholder, style]}>
        <ThemedText style={styles.placeholderText}>
          MARQUEE
        </ThemedText>
      </View>
    );
  }

  return (
    <View style={[styles.container, style]}>
      <Image
        source={{ uri: posterUri }}
        style={[styles.image, imageStyle]}
        resizeMode="cover"
        onError={() => setImageError(true)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    aspectRatio: 2 / 3,
    overflow: 'hidden',
    borderRadius: 12,
    backgroundColor: Colors.dark.surface,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  placeholder: {
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    color: Colors.dark.accent,
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2,
  },
});
