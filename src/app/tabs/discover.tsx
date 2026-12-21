
import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  ActivityIndicator,
  Alert,
  Modal,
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
  addTMDBMediaToLibrary,
  type LibraryStatus,
  type MediaType,
} from '@/database/database';

import {
  getNowPlayingMovies,
  getTrendingMovies,
  getTrendingSeries,
  getUpcomingMovies,
  searchMedia,
  type TMDBMedia,
} from '@/services/tmdb';

interface DiscoverItem {
  item: TMDBMedia;
  type: MediaType;
}

const STATUS_OPTIONS: {
  value: LibraryStatus;
  label: string;
  description: string;
}[] = [
  {
    value: 'planned',
    label: 'Planned',
    description: 'Add to your Watchlist',
  },
  {
    value: 'watching',
    label: 'Watching',
    description: 'Currently watching',
  },
  {
    value: 'completed',
    label: 'Completed',
    description: 'Already watched',
  },
  {
    value: 'paused',
    label: 'Paused',
    description: 'Put on hold',
  },
  {
    value: 'dropped',
    label: 'Dropped',
    description: 'Stopped watching',
  },
];

export default function DiscoverScreen() {
  const router = useRouter();

  const [trendingMovies, setTrendingMovies] = useState<TMDBMedia[]>([]);
  const [trendingSeries, setTrendingSeries] = useState<TMDBMedia[]>([]);
  const [nowPlaying, setNowPlaying] = useState<TMDBMedia[]>([]);
  const [upcoming, setUpcoming] = useState<TMDBMedia[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<DiscoverItem[] | null>(null);
  const [searchLoading, setSearchLoading] = useState(false);

  const [addingId, setAddingId] = useState<number | null>(null);

  const [selectedItem, setSelectedItem] = useState<DiscoverItem | null>(null);
  const [statusModalVisible, setStatusModalVisible] = useState(false);

  useEffect(() => {
    async function loadDiscoverContent() {
      try {
        setLoading(true);
        setError(null);

        const [
          moviesResponse,
          seriesResponse,
          nowPlayingResponse,
          upcomingResponse,
        ] = await Promise.all([
          getTrendingMovies(),
          getTrendingSeries(),
          getNowPlayingMovies(),
          getUpcomingMovies(),
        ]);

        setTrendingMovies(moviesResponse.results);
        setTrendingSeries(seriesResponse.results);
        setNowPlaying(nowPlayingResponse.results);
        setUpcoming(upcomingResponse.results);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : 'Could not load Discover content.'
        );
      } finally {
        setLoading(false);
      }
    }

    loadDiscoverContent();
  }, []);

  async function handleSearch() {
    const query = searchQuery.trim();

    if (!query) {
      setSearchResults(null);
      return;
    }

    try {
      setSearchLoading(true);

      const response = await searchMedia(query);

      const results: DiscoverItem[] = response.results
        .filter(
          (item) =>
            item.media_type === 'movie' ||
            item.media_type === 'tv'
        )
        .map((item) => ({
          item,
          type: item.media_type === 'tv' ? 'series' : 'movie',
        }));

      setSearchResults(results);
    } catch (err) {
      Alert.alert(
        'Search failed',
        err instanceof Error
          ? err.message
          : 'Something went wrong.'
      );
    } finally {
      setSearchLoading(false);
    }
  }

  function getTitle(item: TMDBMedia) {
    return item.title ?? item.name ?? 'Untitled';
  }

  // Open the separate TMDB details page.
  function openDetails(item: TMDBMedia, type: MediaType) {
    router.push(
      `/title/${type}/${item.id}` as any
    );
  }

  function openStatusPicker(item: TMDBMedia, type: MediaType) {
    setSelectedItem({ item, type });
    setStatusModalVisible(true);
  }

  async function handleAddToLibrary(status: LibraryStatus) {
    if (!selectedItem) {
      return;
    }

    const { item, type } = selectedItem;
    const title = getTitle(item);

    try {
      setAddingId(item.id);
      setStatusModalVisible(false);

      const result = await addTMDBMediaToLibrary({
        tmdbId: item.id,
        type,
        title,
        originalTitle:
          item.original_title ??
          item.original_name ??
          null,
        releaseDate:
          item.release_date ??
          item.first_air_date ??
          null,
        overview: item.overview ?? null,
        posterPath: item.poster_path,
        genres: JSON.stringify(item.genre_ids ?? []),
        status,
      });

      if (result.alreadyInLibrary) {
        Alert.alert(
          'Already in your Library',
          `${title} is already in your collection.`
        );
      } else {
        const selectedStatus = STATUS_OPTIONS.find(
          (option) => option.value === status
        );

        Alert.alert(
          'Added to Library',
          `${title} has been added to ${selectedStatus?.label ?? status}.`
        );
      }
    } catch (err) {
      Alert.alert(
        'Could not add title',
        err instanceof Error
          ? err.message
          : 'Something went wrong.'
      );
    } finally {
      setAddingId(null);
      setSelectedItem(null);
    }
  }

  function renderMediaList(
    items: TMDBMedia[],
    type: MediaType
  ) {
    if (items.length === 0) {
      return (
        <ThemedText themeColor="textSecondary">
          No titles available right now.
        </ThemedText>
      );
    }

    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.horizontalList}
      >
        {items.map((item) => (
          <View key={`${type}-${item.id}`} style={styles.mediaCard}>
            <Pressable
              onPress={() => openDetails(item, type)}
              style={styles.detailsPressable}
            >
              <MediaPoster
                posterPath={item.poster_path}
                style={styles.poster}
              />

              <ThemedText
                style={styles.mediaTitle}
                numberOfLines={2}
              >
                {getTitle(item)}
              </ThemedText>

              <ThemedText
                themeColor="textSecondary"
                style={styles.mediaDate}
                numberOfLines={1}
              >
                {item.release_date ??
                  item.first_air_date ??
                  'Release date unknown'}
              </ThemedText>
            </Pressable>

            <Pressable
              style={[
                styles.addButton,
                addingId === item.id && styles.disabledButton,
              ]}
              disabled={addingId === item.id}
              onPress={() => openStatusPicker(item, type)}
            >
              {addingId === item.id ? (
                <ActivityIndicator
                  size="small"
                  color="#FFFFFF"
                />
              ) : (
                <ThemedText style={styles.addButtonText}>
                  + Add
                </ThemedText>
              )}
            </Pressable>
          </View>
        ))}
      </ScrollView>
    );
  }

  function renderSection(
    title: string,
    items: TMDBMedia[],
    type: MediaType
  ) {
    return (
      <View style={styles.section}>
        <ThemedText type="subtitle" style={styles.sectionTitle}>
          {title}
        </ThemedText>

        {renderMediaList(items, type)}
      </View>
    );
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.header}>
            <ThemedText type="title" style={styles.title}>
              Discover
            </ThemedText>

            <ThemedText themeColor="textSecondary">
              Find your next favorite story.
            </ThemedText>
          </View>

          <View style={styles.searchContainer}>
            <TextInput
              style={styles.searchInput}
              placeholder="Search movies and series..."
              placeholderTextColor="#92929D"
              value={searchQuery}
              onChangeText={setSearchQuery}
              onSubmitEditing={handleSearch}
              returnKeyType="search"
            />

            <Pressable
              style={styles.searchButton}
              onPress={handleSearch}
            >
              <ThemedText style={styles.searchButtonText}>
                Search
              </ThemedText>
            </Pressable>
          </View>

          {searchResults !== null && (
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <ThemedText type="subtitle">
                  Search Results
                </ThemedText>

                <Pressable
                  onPress={() => {
                    setSearchResults(null);
                    setSearchQuery('');
                  }}
                >
                  <ThemedText style={styles.clearText}>
                    Clear
                  </ThemedText>
                </Pressable>
              </View>

              {searchLoading ? (
                <ActivityIndicator color={Colors.dark.accent} />
              ) : searchResults.length === 0 ? (
                <ThemedText themeColor="textSecondary">
                  No movies or series found.
                </ThemedText>
              ) : (
                <View style={styles.searchResults}>
                  {searchResults.map(({ item, type }) => (
                    <View
                      key={`${type}-${item.id}`}
                      style={styles.searchCard}
                    >
                      <Pressable
                        onPress={() => openDetails(item, type)}
                      >
                        <MediaPoster
                          posterPath={item.poster_path}
                          style={styles.searchPoster}
                        />
                      </Pressable>

                      <View style={styles.searchInfo}>
                        <Pressable
                          onPress={() => openDetails(item, type)}
                        >
                          <ThemedText
                            style={styles.mediaTitle}
                            numberOfLines={2}
                          >
                            {getTitle(item)}
                          </ThemedText>

                          <ThemedText
                            themeColor="textSecondary"
                            style={styles.mediaDate}
                          >
                            {type === 'movie' ? 'Movie' : 'Series'}
                            {' · '}
                            {item.release_date ??
                              item.first_air_date ??
                              'Release date unknown'}
                          </ThemedText>
                        </Pressable>

                        <Pressable
                          style={styles.addButton}
                          disabled={addingId === item.id}
                          onPress={() =>
                            openStatusPicker(item, type)
                          }
                        >
                          <ThemedText style={styles.addButtonText}>
                            + Add to Library
                          </ThemedText>
                        </Pressable>
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Explore cinema
            </ThemedText>

            <ThemedText themeColor="textSecondary">
              Discover movies and series across genres, moods, and eras.
            </ThemedText>

            <View style={styles.exploreRow}>
              <View style={styles.exploreCard}>
                <ThemedText style={styles.exploreEmoji}>
                  🎬
                </ThemedText>
                <ThemedText style={styles.exploreTitle}>
                  Movies
                </ThemedText>
              </View>

              <View style={styles.exploreCard}>
                <ThemedText style={styles.exploreEmoji}>
                  📺
                </ThemedText>
                <ThemedText style={styles.exploreTitle}>
                  Series
                </ThemedText>
              </View>
            </View>
          </View>

          {loading ? (
            <ActivityIndicator
              size="large"
              color={Colors.dark.accent}
              style={styles.loader}
            />
          ) : error ? (
            <View style={styles.section}>
              <ThemedText style={styles.error}>
                {error}
              </ThemedText>
            </View>
          ) : (
            <>
              <View style={styles.section}>
                <ThemedText type="subtitle" style={styles.sectionTitle}>
                  Find something new
                </ThemedText>

                <ThemedText themeColor="textSecondary">
                  Popular titles, upcoming releases, and hidden gems will appear here.
                </ThemedText>
              </View>

              {renderSection('Trending Movies', trendingMovies, 'movie')}
              {renderSection('Trending Series', trendingSeries, 'series')}
              {renderSection('Now Playing', nowPlaying, 'movie')}
              {renderSection('Upcoming Releases', upcoming, 'movie')}
            </>
          )}

          <View style={styles.section}>
            <ThemedText type="subtitle" style={styles.sectionTitle}>
              Surprise me
            </ThemedText>

            <ThemedText themeColor="textSecondary">
              Let Marquee help you choose what to watch next.
            </ThemedText>

            <Pressable
              style={styles.surpriseButton}
              onPress={() => {
                const allItems: DiscoverItem[] = [
                  ...trendingMovies.map((item) => ({
                    item,
                    type: 'movie' as MediaType,
                  })),
                  ...trendingSeries.map((item) => ({
                    item,
                    type: 'series' as MediaType,
                  })),
                ];

                if (allItems.length === 0) {
                  Alert.alert(
                    'No recommendations yet',
                    'Please wait for Discover to load.'
                  );
                  return;
                }

                const randomIndex = Math.floor(
                  Math.random() * allItems.length
                );

                const selected = allItems[randomIndex];

                Alert.alert(
                  'Your next story',
                  `${getTitle(selected.item)}\n\nWould you like to add it to your Library?`,
                  [
                    { text: 'Maybe later', style: 'cancel' },
                    {
                      text: 'Choose status',
                      onPress: () =>
                        openStatusPicker(
                          selected.item,
                          selected.type
                        ),
                    },
                  ]
                );
              }}
            >
              <ThemedText style={styles.surpriseButtonText}>
                ✨ Surprise Me
              </ThemedText>
            </Pressable>
          </View>
        </ScrollView>
      </SafeAreaView>

      <Modal
        visible={statusModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setStatusModalVisible(false);
          setSelectedItem(null);
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ThemedText type="subtitle" style={styles.modalTitle}>
              Add to Library
            </ThemedText>

            <ThemedText
              themeColor="textSecondary"
              style={styles.modalSubtitle}
              numberOfLines={2}
            >
              {selectedItem ? getTitle(selectedItem.item) : ''}
            </ThemedText>

            <ThemedText style={styles.statusHeading}>
              Choose a status
            </ThemedText>

            {STATUS_OPTIONS.map((option) => (
              <Pressable
                key={option.value}
                style={styles.statusOption}
                onPress={() => handleAddToLibrary(option.value)}
              >
                <View style={styles.statusOptionText}>
                  <ThemedText style={styles.statusLabel}>
                    {option.label}
                  </ThemedText>

                  <ThemedText
                    themeColor="textSecondary"
                    style={styles.statusDescription}
                  >
                    {option.description}
                  </ThemedText>
                </View>

                <ThemedText style={styles.statusArrow}>
                  ›
                </ThemedText>
              </Pressable>
            ))}

            <Pressable
              style={styles.cancelButton}
              onPress={() => {
                setStatusModalVisible(false);
                setSelectedItem(null);
              }}
            >
              <ThemedText style={styles.cancelButtonText}>
                Cancel
              </ThemedText>
            </Pressable>
          </View>
        </View>
      </Modal>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.five,
    gap: Spacing.five,
  },
  header: {
    gap: Spacing.two,
  },
  title: {
    fontSize: 34,
    lineHeight: 42,
    color: Colors.dark.text,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  searchInput: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    paddingHorizontal: 14,
    backgroundColor: '#1B2030',
    color: '#FFFFFF',
    borderWidth: 1,
    borderColor: Colors.dark.border,
    fontSize: 14,
  },
  searchButton: {
    height: 48,
    paddingHorizontal: 16,
    borderRadius: 12,
    backgroundColor: Colors.dark.accent,
    justifyContent: 'center',
    alignItems: 'center',
  },
  searchButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  section: {
    gap: Spacing.two,
  },
  sectionTitle: {
    marginBottom: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  clearText: {
    color: Colors.dark.accent,
    fontWeight: '600',
  },
  horizontalList: {
    gap: 14,
    paddingVertical: 6,
  },
  mediaCard: {
    width: 132,
    gap: 7,
  },
  detailsPressable: {
    gap: 7,
  },
  poster: {
    width: 132,
  },
  mediaTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  mediaDate: {
    fontSize: 11,
  },
  addButton: {
    minHeight: 34,
    borderRadius: 9,
    backgroundColor: Colors.dark.accent,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 7,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  disabledButton: {
    opacity: 0.6,
  },
  exploreRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  exploreCard: {
    flex: 1,
    minHeight: 95,
    borderRadius: 14,
    padding: 14,
    justifyContent: 'center',
    backgroundColor: '#1B2030',
    borderWidth: 1,
    borderColor: Colors.dark.border,
    gap: 6,
  },
  exploreEmoji: {
    fontSize: 23,
  },
  exploreTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  loader: {
    marginVertical: 25,
  },
  error: {
    color: '#FF6B6B',
  },
  searchResults: {
    gap: 14,
  },
  searchCard: {
    flexDirection: 'row',
    gap: 14,
    padding: 10,
    borderRadius: 14,
    backgroundColor: '#1B2030',
  },
  searchPoster: {
    width: 92,
  },
  searchInfo: {
    flex: 1,
    justifyContent: 'center',
    gap: 9,
  },
  surpriseButton: {
    minHeight: 48,
    borderRadius: 12,
    backgroundColor: Colors.dark.accent,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  surpriseButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 22,
  },
  modalContent: {
    width: '100%',
    maxWidth: 420,
    borderRadius: 20,
    padding: 20,
    backgroundColor: '#171C2A',
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  modalTitle: {
    fontSize: 21,
    fontWeight: '700',
  },
  modalSubtitle: {
    marginTop: 6,
    marginBottom: 20,
  },
  statusHeading: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 10,
    color: Colors.dark.accent,
  },
  statusOption: {
    minHeight: 58,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 12,
    backgroundColor: '#222839',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  statusOptionText: {
    gap: 3,
  },
  statusLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  statusDescription: {
    fontSize: 11,
  },
  statusArrow: {
    fontSize: 25,
    color: Colors.dark.accent,
  },
  cancelButton: {
    minHeight: 44,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 8,
  },
  cancelButtonText: {
    color: '#B8B8C5',
    fontWeight: '600',
  },
});
