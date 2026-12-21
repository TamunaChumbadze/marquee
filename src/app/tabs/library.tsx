
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MediaPoster } from '@/components/media-poster';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Spacing } from '@/constants/theme';
import {
  getLibraryEntries,
  LibraryEntryWithMedia,
  LibraryStatus,
  MediaType,
} from '@/database/database';

type StatusFilter = 'all' | LibraryStatus;
type TypeFilter = 'all' | MediaType;

const statusFilters: { label: string; value: StatusFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Planned', value: 'planned' },
  { label: 'Watching', value: 'watching' },
  { label: 'Completed', value: 'completed' },
  { label: 'Paused', value: 'paused' },
  { label: 'Dropped', value: 'dropped' },
];

const typeFilters: { label: string; value: TypeFilter }[] = [
  { label: 'All', value: 'all' },
  { label: 'Movies', value: 'movie' },
  { label: 'Series', value: 'series' },
];

export default function LibraryScreen() {
  const router = useRouter();

  const [entries, setEntries] = useState<LibraryEntryWithMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedStatus, setSelectedStatus] =
    useState<StatusFilter>('all');
  const [selectedType, setSelectedType] =
    useState<TypeFilter>('all');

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

  const filteredEntries = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return entries.filter((item) => {
      const matchesSearch = item.title.toLowerCase().includes(query);
      const matchesStatus =
        selectedStatus === 'all' || item.status === selectedStatus;
      const matchesType =
        selectedType === 'all' || item.type === selectedType;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [entries, searchQuery, selectedStatus, selectedType]);

  function renderEntry({ item }: { item: LibraryEntryWithMedia }) {
    const releaseDate =
      item.type === 'movie' ? item.releaseDate : item.firstAirDate;

    const releaseYear = releaseDate
      ? releaseDate.slice(0, 4)
      : null;

    return (
      <Pressable
        style={styles.entryCard}
        onPress={() =>
          router.push({
            pathname: '/details/[id]',
            params: { id: item.libraryEntryId },
          })
        }
      >
        <MediaPoster
          posterPath={item.posterPath}
          style={styles.poster}
        />

        <View style={styles.entryContent}>
          <View style={styles.entryMain}>
            <ThemedText
              style={styles.entryTitle}
              numberOfLines={2}
            >
              {item.title}
            </ThemedText>

            {item.originalTitle &&
              item.originalTitle !== item.title && (
                <ThemedText
                  style={styles.originalTitle}
                  numberOfLines={1}
                >
                  {item.originalTitle}
                </ThemedText>
              )}

            <ThemedText style={styles.entryType}>
              {item.type === 'movie' ? 'Movie' : 'TV Series'}
              {releaseYear ? `  •  ${releaseYear}` : ''}
            </ThemedText>
          </View>

          <View style={styles.entryFooter}>
            <View style={styles.statusBadge}>
              <ThemedText style={styles.statusText}>
                {item.status.charAt(0).toUpperCase() +
                  item.status.slice(1)}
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
        </View>
      </Pressable>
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

        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder="Search your library..."
          placeholderTextColor={Colors.dark.muted}
          style={styles.searchInput}
          autoCapitalize="none"
          autoCorrect={false}
        />

        <View style={styles.filterSection}>
          <ThemedText style={styles.filterLabel}>
            STATUS
          </ThemedText>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filterList}
          >
            {statusFilters.map((filter) => {
              const isSelected = selectedStatus === filter.value;

              return (
                <Pressable
                  key={filter.value}
                  onPress={() => setSelectedStatus(filter.value)}
                  style={[
                    styles.filterButton,
                    isSelected && styles.selectedFilterButton,
                  ]}
                >
                  <ThemedText
                    style={[
                      styles.filterButtonText,
                      isSelected && styles.selectedFilterText,
                    ]}
                  >
                    {filter.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <View style={styles.filterSection}>
          <ThemedText style={styles.filterLabel}>
            TYPE
          </ThemedText>

          <View style={styles.typeFilters}>
            {typeFilters.map((filter) => {
              const isSelected = selectedType === filter.value;

              return (
                <Pressable
                  key={filter.value}
                  onPress={() => setSelectedType(filter.value)}
                  style={[
                    styles.filterButton,
                    isSelected && styles.selectedFilterButton,
                  ]}
                >
                  <ThemedText
                    style={[
                      styles.filterButtonText,
                      isSelected && styles.selectedFilterText,
                    ]}
                  >
                    {filter.label}
                  </ThemedText>
                </Pressable>
              );
            })}
          </View>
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
              ◈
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
        ) : filteredEntries.length === 0 ? (
          <View style={styles.centerState}>
            <ThemedText type="subtitle">
              No titles found
            </ThemedText>

            <ThemedText
              themeColor="textSecondary"
              style={styles.emptyDescription}
            >
              Try changing your search or filters.
            </ThemedText>

            <Pressable
              onPress={() => {
                setSearchQuery('');
                setSelectedStatus('all');
                setSelectedType('all');
              }}
              style={styles.emptyAddButton}
            >
              <ThemedText style={styles.emptyAddButtonText}>
                Clear filters
              </ThemedText>
            </Pressable>
          </View>
        ) : (
          <FlatList
            data={filteredEntries}
            renderItem={renderEntry}
            keyExtractor={(item) => item.libraryEntryId}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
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
    gap: Spacing.three,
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
  searchInput: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 12,
    paddingHorizontal: Spacing.four,
    paddingVertical: 13,
    color: Colors.dark.text,
    fontSize: 14,
  },
  filterSection: {
    gap: Spacing.two,
  },
  filterLabel: {
    color: Colors.dark.muted,
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  filterList: {
    gap: Spacing.two,
    paddingRight: Spacing.two,
  },
  typeFilters: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  filterButton: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 20,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  selectedFilterButton: {
    backgroundColor: Colors.dark.accentDim,
    borderColor: Colors.dark.accent,
  },
  filterButtonText: {
    color: Colors.dark.textSecondary,
    fontSize: 12,
    fontWeight: '600',
  },
  selectedFilterText: {
    color: Colors.dark.text,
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
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 16,
    padding: 12,
    gap: 14,
    minHeight: 174,
  },
  poster: {
    width: 100,
    aspectRatio: 2 / 3,
    alignSelf: 'center',
  },
  entryContent: {
    flex: 1,
    justifyContent: 'space-between',
    paddingVertical: 3,
    gap: 12,
  },
  entryMain: {
    gap: 7,
  },
  entryTitle: {
    color: Colors.dark.text,
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
  },
  originalTitle: {
    color: Colors.dark.textSecondary,
    fontSize: 12,
  },
  entryType: {
    color: Colors.dark.muted,
    fontSize: 12,
  },
  entryFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  ratingBadge: {
    backgroundColor: Colors.dark.accentDim,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  ratingText: {
    color: Colors.dark.text,
    fontSize: 12,
    fontWeight: '700',
  },
  statusBadge: {
    backgroundColor: Colors.dark.surface2,
    borderRadius: 8,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  statusText: {
    color: Colors.dark.teal,
    fontSize: 11,
    fontWeight: '600',
  },
  errorText: {
    color: Colors.dark.text,
    textAlign: 'center',
  },
});
