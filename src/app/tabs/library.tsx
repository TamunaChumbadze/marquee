import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Spacing } from '@/constants/theme';
import {
  getLibraryEntries,
  LibraryEntryWithMedia,
} from '@/database/database';

export default function LibraryScreen() {
  const router = useRouter();

  const [entries, setEntries] = useState<LibraryEntryWithMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadLibrary = useCallback(async () => {
    try {
      setError(null);
      const data = await getLibraryEntries();
      setEntries(data);
    } catch (err) {
      console.error('Failed to load Library:', err);
      setError('Could not load your library. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadLibrary();
    }, [loadLibrary])
  );

  function renderEntry({ item }: { item: LibraryEntryWithMedia }) {
    return (
      <View style={styles.entryCard}>
        <View style={styles.entryHeader}>
          <View style={styles.entryTitleContainer}>
            <ThemedText style={styles.entryTitle}>
              {item.title}
            </ThemedText>

            <ThemedText style={styles.entryType}>
              {item.type === 'movie' ? 'Movie' : 'Series'}
            </ThemedText>
          </View>

          {item.rating !== null && (
            <View style={styles.ratingBadge}>
              <ThemedText style={styles.ratingText}>
                ★ {item.rating.toFixed(1)}
              </ThemedText>
            </View>
          )}
        </View>

        {item.releaseDate && (
          <ThemedText style={styles.entryDate}>
            {item.releaseDate}
          </ThemedText>
        )}

        <View style={styles.entryFooter}>
          <View style={styles.statusBadge}>
            <ThemedText style={styles.statusText}>
              {item.status.charAt(0).toUpperCase() +
                item.status.slice(1)}
            </ThemedText>
          </View>
        </View>
      </View>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <View style={styles.headerTop}>
            <ThemedText type="title" style={styles.title}>
              Library
            </ThemedText>

            <Pressable
              style={styles.addButton}
              onPress={() => router.push('/add')}
            >
              <ThemedText style={styles.addButtonText}>
                + Add
              </ThemedText>
            </Pressable>
          </View>

          <ThemedText themeColor="textSecondary">
            Your personal collection of films and series.
          </ThemedText>
        </View>

        {loading ? (
          <View style={styles.centerState}>
            <ActivityIndicator
              size="large"
              color={Colors.dark.accent}
            />
          </View>
        ) : error ? (
          <View style={styles.centerState}>
            <ThemedText style={styles.errorText}>
              {error}
            </ThemedText>

            <Pressable
              style={styles.emptyAddButton}
              onPress={loadLibrary}
            >
              <ThemedText style={styles.emptyAddButtonText}>
                Try again
              </ThemedText>
            </Pressable>
          </View>
        ) : entries.length === 0 ? (
          <View style={styles.emptyState}>
            <ThemedText style={styles.emptyIcon}>
              ▤
            </ThemedText>

            <ThemedText type="subtitle" style={styles.emptyTitle}>
              Your library is empty
            </ThemedText>

            <ThemedText
              themeColor="textSecondary"
              style={styles.emptyDescription}
            >
              The films and series you add will appear here.
            </ThemedText>

            <Pressable
              style={styles.emptyAddButton}
              onPress={() => router.push('/add')}
            >
              <ThemedText style={styles.emptyAddButtonText}>
                + Add your first title
              </ThemedText>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={entries}
            renderItem={renderEntry}
            keyExtractor={(item) => item.libraryEntryId}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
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
    gap: Spacing.five,
  },
  header: {
    gap: Spacing.two,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 34,
    lineHeight: 42,
    color: Colors.dark.text,
  },
  addButton: {
    backgroundColor: Colors.dark.accent,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  addButtonText: {
    color: Colors.dark.text,
    fontSize: 15,
    fontWeight: '700',
  },
  centerState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  emptyState: {
    flex: 1,
    maxHeight: 340,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  emptyIcon: {
    fontSize: 36,
    color: Colors.dark.accent,
  },
  emptyTitle: {
    fontSize: 22,
    textAlign: 'center',
  },
  emptyDescription: {
    textAlign: 'center',
    lineHeight: 22,
  },
  emptyAddButton: {
    backgroundColor: Colors.dark.accentDim,
    borderWidth: 1,
    borderColor: Colors.dark.accent,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 12,
    marginTop: 8,
  },
  emptyAddButtonText: {
    color: Colors.dark.text,
    fontSize: 14,
    fontWeight: '600',
  },
  listContent: {
    paddingBottom: 32,
    gap: 12,
  },
  entryCard: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 16,
    padding: 16,
    gap: 12,
  },
  entryHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  entryTitleContainer: {
    flex: 1,
    gap: 5,
  },
  entryTitle: {
    color: Colors.dark.text,
    fontSize: 18,
    fontWeight: '700',
  },
  entryType: {
    color: Colors.dark.muted,
    fontSize: 13,
  },
  entryDate: {
    color: Colors.dark.muted,
    fontSize: 13,
  },
  ratingBadge: {
    backgroundColor: Colors.dark.accentDim,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  ratingText: {
    color: Colors.dark.text,
    fontSize: 13,
    fontWeight: '700',
  },
  entryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusBadge: {
    backgroundColor: Colors.dark.surface2,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  statusText: {
    color: Colors.dark.teal,
    fontSize: 12,
    fontWeight: '600',
  },
  errorText: {
    color: Colors.dark.text,
    textAlign: 'center',
  },
});