
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MediaPoster } from '@/components/media-poster';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Spacing } from '@/constants/theme';
import {
  deleteLibraryEntry,
  getLibraryEntryById,
  LibraryEntryWithMedia,
} from '@/database/database';

export default function DetailsScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();

  const [entry, setEntry] = useState<LibraryEntryWithMedia | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadEntry = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getLibraryEntryById(id);

      if (!data) {
        setError('This title could not be found.');
        setEntry(null);
        return;
      }

      setEntry(data);
    } catch (err) {
      console.error('Failed to load title details:', err);
      setError('Could not load title details. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      loadEntry();
    }, [loadEntry])
  );

  function handleDelete() {
    if (!entry || deleting) {
      return;
    }

    Alert.alert(
      'Delete title',
      `Are you sure you want to remove "${entry.title}" from your Library?`,
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              setDeleting(true);

              await deleteLibraryEntry(entry.libraryEntryId);

              router.replace('/tabs/library');
            } catch (err) {
              console.error('Failed to delete title:', err);

              Alert.alert(
                'Error',
                'Could not delete this title. Please try again.'
              );
            } finally {
              setDeleting(false);
            }
          },
        },
      ]
    );
  }

  if (loading) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.centerState}>
          <ActivityIndicator
            size="large"
            color={Colors.dark.accent}
          />
        </SafeAreaView>
      </ThemedView>
    );
  }

  if (error || !entry) {
    return (
      <ThemedView style={styles.container}>
        <SafeAreaView style={styles.centerState}>
          <ThemedText type="subtitle">
            {error ?? 'Title not found.'}
          </ThemedText>

          <Pressable
            style={styles.secondaryButton}
            onPress={() => router.back()}
          >
            <ThemedText style={styles.buttonText}>
              Go back
            </ThemedText>
          </Pressable>
        </SafeAreaView>
      </ThemedView>
    );
  }

  const releaseDate =
    entry.type === 'movie'
      ? entry.releaseDate
      : entry.firstAirDate;

  const genres = (() => {
    try {
      return entry.genres ? JSON.parse(entry.genres) as string[] : [];
    } catch {
      return [];
    }
  })();

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <Pressable onPress={() => router.back()}>
            <ThemedText style={styles.backButton}>
              ‹ Back
            </ThemedText>
          </Pressable>

          <ThemedText style={styles.headerLabel}>
            TITLE DETAILS
          </ThemedText>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <MediaPoster
            posterPath={entry.posterPath}
            style={styles.poster}
          />

          <View style={styles.titleSection}>
            <ThemedText type="title" style={styles.title}>
              {entry.title}
            </ThemedText>

            {entry.originalTitle &&
              entry.originalTitle !== entry.title && (
                <ThemedText style={styles.originalTitle}>
                  {entry.originalTitle}
                </ThemedText>
              )}

            <ThemedText style={styles.type}>
              {entry.type === 'movie' ? 'Movie' : 'TV Series'}
              {releaseDate ? `  •  ${releaseDate}` : ''}
            </ThemedText>
          </View>

          <View style={styles.infoRow}>
            <View style={styles.infoCard}>
              <ThemedText style={styles.infoLabel}>
                STATUS
              </ThemedText>
              <ThemedText style={styles.infoValue}>
                {entry.status.charAt(0).toUpperCase() +
                  entry.status.slice(1)}
              </ThemedText>
            </View>

            <View style={styles.infoCard}>
              <ThemedText style={styles.infoLabel}>
                MY RATING
              </ThemedText>
              <ThemedText style={styles.infoValue}>
                {entry.rating !== null
                  ? `${entry.rating.toFixed(1)} / 10`
                  : 'Not rated'}
              </ThemedText>
            </View>
          </View>

          {genres.length > 0 && (
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>
                Genres
              </ThemedText>

              <View style={styles.genreList}>
                {genres.map((genre, index) => (
                  <View key={`${genre}-${index}`} style={styles.genreBadge}>
                    <ThemedText style={styles.genreText}>
                      {genre}
                    </ThemedText>
                  </View>
                ))}
              </View>
            </View>
          )}

          {entry.overview && (
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>
                Overview
              </ThemedText>

              <ThemedText style={styles.description}>
                {entry.overview}
              </ThemedText>
            </View>
          )}

          {entry.type === 'movie' && entry.runtime !== null && (
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>
                Runtime
              </ThemedText>
              <ThemedText style={styles.description}>
                {entry.runtime} minutes
              </ThemedText>
            </View>
          )}

          {entry.type === 'series' && (
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>
                Series information
              </ThemedText>

              <ThemedText style={styles.description}>
                {entry.numberOfSeasons !== null
                  ? `${entry.numberOfSeasons} seasons`
                  : 'Seasons not specified'}
              </ThemedText>

              <ThemedText style={styles.description}>
                {entry.numberOfEpisodes !== null
                  ? `${entry.numberOfEpisodes} episodes`
                  : 'Episodes not specified'}
              </ThemedText>
            </View>
          )}

          <View style={styles.section}>
            <ThemedText style={styles.sectionTitle}>
              My Notes
            </ThemedText>

            <ThemedText style={styles.description}>
              {entry.personalNote || 'No personal notes yet.'}
            </ThemedText>
          </View>

          {(entry.startedAt || entry.completedAt) && (
            <View style={styles.section}>
              <ThemedText style={styles.sectionTitle}>
                My Dates
              </ThemedText>

              {entry.startedAt && (
                <ThemedText style={styles.description}>
                  Started: {entry.startedAt}
                </ThemedText>
              )}

              {entry.completedAt && (
                <ThemedText style={styles.description}>
                  Completed: {entry.completedAt}
                </ThemedText>
              )}
            </View>
          )}

          <View style={styles.actions}>
            <Pressable
              style={styles.editButton}
              onPress={() =>
                router.push({
                  pathname: '/add',
                  params: { editId: entry.libraryEntryId },
                })
              }
            >
              <ThemedText style={styles.editButtonText}>
                Edit Title
              </ThemedText>
            </Pressable>

            <Pressable
              style={styles.deleteButton}
              onPress={handleDelete}
              disabled={deleting}
            >
              <ThemedText style={styles.deleteButtonText}>
                {deleting ? 'Deleting...' : 'Delete from Library'}
              </ThemedText>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.three,
  },
  backButton: {
    color: Colors.dark.accent,
    fontSize: 16,
    fontWeight: '700',
  },
  headerLabel: {
    color: Colors.dark.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.5,
  },
  content: {
    alignItems: 'center',
    paddingBottom: 40,
    gap: Spacing.three,
  },
  poster: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 16,
    backgroundColor: Colors.dark.surface,
  },
  titleSection: {
    width: '100%',
    alignItems: 'center',
    gap: Spacing.two,
  },
  title: {
    color: Colors.dark.text,
    fontSize: 27,
    lineHeight: 34,
    textAlign: 'center',
  },
  originalTitle: {
    color: Colors.dark.textSecondary,
    fontSize: 14,
    textAlign: 'center',
  },
  type: {
    color: Colors.dark.muted,
    fontSize: 13,
  },
  infoRow: {
    width: '100%',
    flexDirection: 'row',
    gap: Spacing.two,
  },
  infoCard: {
    flex: 1,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 12,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  infoLabel: {
    color: Colors.dark.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1,
  },
  infoValue: {
    color: Colors.dark.text,
    fontSize: 15,
    fontWeight: '700',
  },
  section: {
    width: '100%',
    gap: Spacing.two,
  },
  sectionTitle: {
    color: Colors.dark.text,
    fontSize: 17,
    fontWeight: '700',
  },
  description: {
    color: Colors.dark.textSecondary,
    fontSize: 14,
    lineHeight: 22,
  },
  genreList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  genreBadge: {
    backgroundColor: Colors.dark.accentDim,
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  genreText: {
    color: Colors.dark.text,
    fontSize: 12,
    fontWeight: '600',
  },
  actions: {
    width: '100%',
    marginTop: Spacing.three,
    gap: Spacing.two,
  },
  editButton: {
    backgroundColor: Colors.dark.accentDim,
    borderWidth: 1,
    borderColor: Colors.dark.accent,
    borderRadius: 12,
    padding: Spacing.three,
    alignItems: 'center',
  },
  editButtonText: {
    color: Colors.dark.text,
    fontSize: 14,
    fontWeight: '700',
  },
  deleteButton: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: '#A94444',
    borderRadius: 12,
    padding: Spacing.three,
    alignItems: 'center',
  },
  deleteButtonText: {
    color: '#E47777',
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryButton: {
    backgroundColor: Colors.dark.accentDim,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  buttonText: {
    color: Colors.dark.text,
    fontWeight: '700',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
});
