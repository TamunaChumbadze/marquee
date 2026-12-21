
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    Image,
    Modal,
    Pressable,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
    getMovieDetails,
    getSeasonDetails,
    getSeriesDetails,
    type TMDBEpisode,
    type TMDBMovieDetails,
    type TMDBSeriesDetails,
} from '@/services/tmdb';

import {
    addTMDBMediaToLibrary,
    type LibraryStatus,
} from '@/database/database';

const IMAGE_BASE_URL = 'https://image.tmdb.org/t/p/w500';
const BACKDROP_BASE_URL = 'https://image.tmdb.org/t/p/w1280';

const STATUS_OPTIONS: {
  value: LibraryStatus;
  label: string;
  description: string;
}[] = [
  {
    value: 'planned',
    label: 'Planned',
    description: 'I want to watch this',
  },
  {
    value: 'watching',
    label: 'Watching',
    description: 'I am watching this now',
  },
  {
    value: 'completed',
    label: 'Completed',
    description: 'I have finished watching',
  },
  {
    value: 'paused',
    label: 'Paused',
    description: 'I have paused watching',
  },
  {
    value: 'dropped',
    label: 'Dropped',
    description: 'I do not plan to continue',
  },
];

type MediaDetails = TMDBMovieDetails | TMDBSeriesDetails;

export default function TMDBDetailsScreen() {
  const router = useRouter();

  const { type, id } = useLocalSearchParams<{
    type: string;
    id: string;
  }>();

  const [details, setDetails] = useState<MediaDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [statusModalVisible, setStatusModalVisible] = useState(false);
  const [adding, setAdding] = useState(false);

  // Season and episode state
  const [expandedSeason, setExpandedSeason] = useState<number | null>(null);
  const [seasonEpisodes, setSeasonEpisodes] = useState<
    Record<number, TMDBEpisode[]>
  >({});
  const [loadingSeason, setLoadingSeason] = useState<number | null>(null);
  const [seasonError, setSeasonError] = useState<number | null>(null);

  const isMovie = type === 'movie';

  useEffect(() => {
    async function loadDetails() {
      try {
        setLoading(true);
        setError(null);

        const numericId = Number(id);

        if (!Number.isFinite(numericId) || numericId <= 0) {
          throw new Error('Invalid media ID.');
        }

        if (type === 'movie') {
          const result = await getMovieDetails(numericId);
          setDetails(result);
        } else if (type === 'series') {
          const result = await getSeriesDetails(numericId);
          setDetails(result);
        } else {
          throw new Error('Unsupported media type.');
        }
      } catch (err) {
        console.error('Failed to load TMDB details:', err);
        setError('Could not load details. Please try again.');
      } finally {
        setLoading(false);
      }
    }

    loadDetails();
  }, [id, type]);

  async function handleSeasonPress(seasonNumber: number) {
    // If the selected season is already open, close it.
    if (expandedSeason === seasonNumber) {
      setExpandedSeason(null);
      return;
    }

    setExpandedSeason(seasonNumber);
    setSeasonError(null);

    // Use cached episodes if this season has already been loaded.
    if (seasonEpisodes[seasonNumber]) {
      return;
    }

    try {
      setLoadingSeason(seasonNumber);

      const seriesId = Number(id);
      const result = await getSeasonDetails(seriesId, seasonNumber);

      setSeasonEpisodes((previous) => ({
        ...previous,
        [seasonNumber]: result.episodes,
      }));
    } catch (err) {
      console.error('Failed to load season episodes:', err);
      setSeasonError(seasonNumber);
    } finally {
      setLoadingSeason(null);
    }
  }

  async function handleAddToLibrary(status: LibraryStatus) {
    if (!details) {
      return;
    }

    try {
      setAdding(true);

      const result = await addTMDBMediaToLibrary({
        tmdbId: details.id,
        type: isMovie ? 'movie' : 'series',
        title: isMovie
          ? (details as TMDBMovieDetails).title
          : (details as TMDBSeriesDetails).name,
        originalTitle: isMovie
          ? (details as TMDBMovieDetails).original_title
          : (details as TMDBSeriesDetails).original_name,
        overview: details.overview,
        posterPath: details.poster_path,
        releaseDate: isMovie
          ? (details as TMDBMovieDetails).release_date
          : null,
        firstAirDate: !isMovie
          ? (details as TMDBSeriesDetails).first_air_date
          : null,
        lastAirDate: !isMovie
          ? (details as TMDBSeriesDetails).last_air_date
          : null,
        runtime: isMovie
          ? (details as TMDBMovieDetails).runtime
          : null,
        numberOfSeasons: !isMovie
          ? (details as TMDBSeriesDetails).number_of_seasons
          : null,
        numberOfEpisodes: !isMovie
          ? (details as TMDBSeriesDetails).number_of_episodes
          : null,
        status,
      });

      setStatusModalVisible(false);

      if (result.alreadyInLibrary) {
        Alert.alert(
          'Already in your Library',
          'This title has already been added to your Library.'
        );
      } else {
        Alert.alert(
          'Added successfully',
          'This title has been added to your Library.',
          [
            {
              text: 'OK',
              onPress: () => router.push('/tabs/library'),
            },
          ]
        );
      }
    } catch (err) {
      console.error('Failed to add title:', err);

      Alert.alert(
        'Something went wrong',
        'Could not add this title to your Library.'
      );
    } finally {
      setAdding(false);
    }
  }

  if (loading) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color="#A77BFF" />
        <Text style={styles.loadingText}>Loading details...</Text>
      </SafeAreaView>
    );
  }

  if (error || !details) {
    return (
      <SafeAreaView style={styles.centered}>
        <Text style={styles.errorText}>
          {error ?? 'Title not found.'}
        </Text>

        <Pressable
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <Text style={styles.backButtonText}>Go back</Text>
        </Pressable>
      </SafeAreaView>
    );
  }

  const title = isMovie
    ? (details as TMDBMovieDetails).title
    : (details as TMDBSeriesDetails).name;

  const originalTitle = isMovie
    ? (details as TMDBMovieDetails).original_title
    : (details as TMDBSeriesDetails).original_name;

  const releaseDate = isMovie
    ? (details as TMDBMovieDetails).release_date
    : (details as TMDBSeriesDetails).first_air_date;

  const runtime = isMovie
    ? (details as TMDBMovieDetails).runtime
    : null;

  const seriesDetails = !isMovie
    ? (details as TMDBSeriesDetails)
    : null;

  const director = details.credits?.crew.find(
    (person) => person.job === 'Director'
  );

  const creators = details.credits?.crew.filter(
    (person) => person.job === 'Creator'
  );

  const cast = details.credits?.cast.slice(0, 12) ?? [];

  const year = releaseDate
    ? new Date(releaseDate).getFullYear()
    : null;

  return (
    <SafeAreaView style={styles.safeArea}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.topBar}>
          <Pressable
            onPress={() => router.back()}
            style={styles.backIcon}
          >
            <Text style={styles.backIconText}>‹</Text>
          </Pressable>

          <Text style={styles.topBarTitle}>TITLE DETAILS</Text>
          <View style={styles.topBarSpacer} />
        </View>

        {details.backdrop_path && (
          <Image
            source={{
              uri: `${BACKDROP_BASE_URL}${details.backdrop_path}`,
            }}
            style={styles.backdrop}
          />
        )}

        <View style={styles.mainInfo}>
          <View style={styles.posterContainer}>
            {details.poster_path ? (
              <Image
                source={{
                  uri: `${IMAGE_BASE_URL}${details.poster_path}`,
                }}
                style={styles.poster}
              />
            ) : (
              <View style={[styles.poster, styles.noPoster]}>
                <Text style={styles.noPosterText}>No poster</Text>
              </View>
            )}
          </View>

          <View style={styles.titleInfo}>
            <Text style={styles.title}>{title}</Text>

            {originalTitle !== title && (
              <Text style={styles.originalTitle}>
                {originalTitle}
              </Text>
            )}

            <Text style={styles.metadata}>
              {isMovie ? 'MOVIE' : 'SERIES'}
              {year ? `  •  ${year}` : ''}
            </Text>

            <View style={styles.ratingContainer}>
              <Text style={styles.star}>★</Text>
              <Text style={styles.rating}>
                {details.vote_average.toFixed(1)}
              </Text>
              <Text style={styles.voteCount}>
                ({details.vote_count.toLocaleString()} votes)
              </Text>
            </View>
          </View>
        </View>

        {details.tagline ? (
          <Text style={styles.tagline}>{details.tagline}</Text>
        ) : null}

        <Pressable
          style={styles.addButton}
          onPress={() => setStatusModalVisible(true)}
          disabled={adding}
        >
          <Text style={styles.addButtonText}>
            + Add to My Library
          </Text>
        </Pressable>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Overview</Text>
          <Text style={styles.overview}>
            {details.overview || 'No overview available.'}
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Genres</Text>

          <View style={styles.genreList}>
            {details.genres.map((genre) => (
              <View key={genre.id} style={styles.genreChip}>
                <Text style={styles.genreText}>{genre.name}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Details</Text>

          {isMovie ? (
            <>
              <InfoRow
                label="Runtime"
                value={
                  runtime
                    ? `${runtime} minutes`
                    : 'Not available'
                }
              />
              <InfoRow
                label="Release date"
                value={releaseDate || 'Not available'}
              />
              <InfoRow
                label="Status"
                value={details.status || 'Not available'}
              />
              <InfoRow
                label="Director"
                value={director?.name || 'Not available'}
              />
            </>
          ) : (
            <>
              <InfoRow
                label="First air date"
                value={seriesDetails?.first_air_date || 'Not available'}
              />
              <InfoRow
                label="Last air date"
                value={seriesDetails?.last_air_date || 'Not available'}
              />
              <InfoRow
                label="Seasons"
                value={String(seriesDetails?.number_of_seasons ?? 0)}
              />
              <InfoRow
                label="Episodes"
                value={String(seriesDetails?.number_of_episodes ?? 0)}
              />
              <InfoRow
                label="Episode runtime"
                value={
                  seriesDetails?.episode_run_time?.length
                    ? `${seriesDetails.episode_run_time[0]} minutes`
                    : 'Not available'
                }
              />
              <InfoRow
                label="Status"
                value={details.status || 'Not available'}
              />
              {creators?.length ? (
                <InfoRow
                  label="Created by"
                  value={creators.map((person) => person.name).join(', ')}
                />
              ) : null}
            </>
          )}
        </View>

        {cast.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Cast</Text>

            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.castList}
            >
              {cast.map((person) => (
                <View key={person.id} style={styles.castCard}>
                  {person.profile_path ? (
                    <Image
                      source={{
                        uri: `${IMAGE_BASE_URL}${person.profile_path}`,
                      }}
                      style={styles.castImage}
                    />
                  ) : (
                    <View style={[styles.castImage, styles.noCastImage]}>
                      <Text style={styles.noCastText}>?</Text>
                    </View>
                  )}

                  <Text style={styles.castName} numberOfLines={2}>
                    {person.name}
                  </Text>

                  <Text style={styles.castCharacter} numberOfLines={2}>
                    {person.character}
                  </Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Seasons and Episodes */}
        {seriesDetails && seriesDetails.seasons.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Seasons</Text>

            {seriesDetails.seasons.map((season) => {
              const isExpanded = expandedSeason === season.season_number;
              const episodes = seasonEpisodes[season.season_number];

              return (
                <View key={season.id} style={styles.seasonWrapper}>
                  <Pressable
                    style={styles.seasonCard}
                    onPress={() => handleSeasonPress(season.season_number)}
                  >
                    <View style={styles.seasonInfo}>
                      <Text style={styles.seasonName}>
                        {season.name}
                      </Text>

                      <Text style={styles.seasonEpisodes}>
                        {season.episode_count} episodes
                        {season.air_date
                          ? `  •  ${season.air_date.slice(0, 4)}`
                          : ''}
                      </Text>
                    </View>

                    <Text style={styles.seasonArrow}>
                      {isExpanded ? '⌃' : '⌄'}
                    </Text>
                  </Pressable>

                  {isExpanded && (
                    <View style={styles.episodesContainer}>
                      {loadingSeason === season.season_number ? (
                        <View style={styles.episodesLoading}>
                          <ActivityIndicator color="#A77BFF" />
                          <Text style={styles.episodesMessage}>
                            Loading episodes...
                          </Text>
                        </View>
                      ) : seasonError === season.season_number ? (
                        <View style={styles.episodesLoading}>
                          <Text style={styles.episodeError}>
                            Could not load episodes.
                          </Text>

                          <Pressable
                            onPress={() =>
                              handleSeasonPress(season.season_number)
                            }
                          >
                            <Text style={styles.retryEpisodes}>
                              Try again
                            </Text>
                          </Pressable>
                        </View>
                      ) : episodes?.length ? (
                        episodes.map((episode) => (
                          <View
                            key={episode.id}
                            style={styles.episodeCard}
                          >
                            {episode.still_path ? (
                              <Image
                                source={{
                                  uri: `${IMAGE_BASE_URL}${episode.still_path}`,
                                }}
                                style={styles.episodeImage}
                              />
                            ) : (
                              <View
                                style={[
                                  styles.episodeImage,
                                  styles.noEpisodeImage,
                                ]}
                              >
                                <Text style={styles.noEpisodeImageText}>
                                  {episode.episode_number}
                                </Text>
                              </View>
                            )}

                            <View style={styles.episodeInfo}>
                              <Text style={styles.episodeNumber}>
                                EPISODE {episode.episode_number}
                              </Text>

                              <Text
                                style={styles.episodeName}
                                numberOfLines={2}
                              >
                                {episode.name || 'Untitled episode'}
                              </Text>

                              {episode.air_date ? (
                                <Text style={styles.episodeDate}>
                                  {episode.air_date}
                                </Text>
                              ) : null}

                              {episode.overview ? (
                                <Text
                                  style={styles.episodeOverview}
                                  numberOfLines={3}
                                >
                                  {episode.overview}
                                </Text>
                              ) : null}
                            </View>
                          </View>
                        ))
                      ) : (
                        <Text style={styles.episodesMessage}>
                          No episodes available for this season.
                        </Text>
                      )}
                    </View>
                  )}
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={statusModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setStatusModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              Add to My Library
            </Text>

            <Text style={styles.modalSubtitle}>
              Choose your viewing status
            </Text>

            {STATUS_OPTIONS.map((option) => (
              <Pressable
                key={option.value}
                style={styles.statusOption}
                onPress={() => handleAddToLibrary(option.value)}
                disabled={adding}
              >
                <View>
                  <Text style={styles.statusLabel}>
                    {option.label}
                  </Text>
                  <Text style={styles.statusDescription}>
                    {option.description}
                  </Text>
                </View>

                <Text style={styles.statusArrow}>›</Text>
              </Pressable>
            ))}

            {adding && (
              <ActivityIndicator
                color="#A77BFF"
                style={styles.modalLoader}
              />
            )}

            <Pressable
              style={styles.cancelButton}
              onPress={() => setStatusModalVisible(false)}
              disabled={adding}
            >
              <Text style={styles.cancelButtonText}>Cancel</Text>
            </Pressable>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function InfoRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0F1420',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    backgroundColor: '#0F1420',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    color: '#A7A9B4',
    marginTop: 14,
  },
  errorText: {
    color: '#F2F0EA',
    fontSize: 16,
    textAlign: 'center',
  },
  backButton: {
    marginTop: 20,
    backgroundColor: '#754FD6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 12,
  },
  backButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  topBar: {
    height: 54,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  backIcon: {
    width: 40,
    height: 40,
    justifyContent: 'center',
  },
  backIconText: {
    color: '#F2F0EA',
    fontSize: 36,
    lineHeight: 40,
  },
  topBarTitle: {
    color: '#A7A9B4',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 2,
  },
  topBarSpacer: {
    width: 40,
  },
  backdrop: {
    width: '100%',
    height: 190,
    resizeMode: 'cover',
    opacity: 0.75,
  },
  mainInfo: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginTop: -55,
    gap: 16,
  },
  posterContainer: {
    width: 120,
  },
  poster: {
    width: 120,
    height: 180,
    borderRadius: 12,
    backgroundColor: '#252B3A',
  },
  noPoster: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  noPosterText: {
    color: '#A7A9B4',
  },
  titleInfo: {
    flex: 1,
    justifyContent: 'flex-end',
    paddingBottom: 5,
  },
  title: {
    color: '#F2F0EA',
    fontSize: 23,
    fontWeight: '800',
    marginBottom: 5,
  },
  originalTitle: {
    color: '#A7A9B4',
    fontSize: 12,
    marginBottom: 10,
  },
  metadata: {
    color: '#A77BFF',
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1,
    marginBottom: 10,
  },
  ratingContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  star: {
    color: '#F5C451',
    fontSize: 17,
  },
  rating: {
    color: '#F2F0EA',
    fontWeight: '800',
    fontSize: 16,
  },
  voteCount: {
    color: '#A7A9B4',
    fontSize: 10,
  },
  tagline: {
    color: '#A77BFF',
    fontStyle: 'italic',
    marginHorizontal: 20,
    marginTop: 20,
  },
  addButton: {
    marginHorizontal: 20,
    marginTop: 24,
    backgroundColor: '#754FD6',
    borderRadius: 13,
    paddingVertical: 15,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
  },
  section: {
    marginTop: 30,
    paddingHorizontal: 20,
  },
  sectionTitle: {
    color: '#F2F0EA',
    fontSize: 18,
    fontWeight: '800',
    marginBottom: 14,
  },
  overview: {
    color: '#B9BBC6',
    fontSize: 14,
    lineHeight: 23,
  },
  genreList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  genreChip: {
    backgroundColor: '#252B3A',
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 20,
  },
  genreText: {
    color: '#D7D3E8',
    fontSize: 12,
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#252B3A',
    gap: 15,
  },
  infoLabel: {
    color: '#A7A9B4',
    fontSize: 13,
  },
  infoValue: {
    color: '#F2F0EA',
    fontSize: 13,
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  castList: {
    gap: 14,
  },
  castCard: {
    width: 105,
  },
  castImage: {
    width: 105,
    height: 135,
    borderRadius: 10,
    backgroundColor: '#252B3A',
  },
  noCastImage: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  noCastText: {
    color: '#A7A9B4',
    fontSize: 28,
  },
  castName: {
    color: '#F2F0EA',
    fontSize: 12,
    fontWeight: '700',
    marginTop: 8,
  },
  castCharacter: {
    color: '#A7A9B4',
    fontSize: 11,
    marginTop: 3,
  },

  // Seasons
  seasonWrapper: {
    marginBottom: 10,
    backgroundColor: '#1A2030',
    borderRadius: 12,
    overflow: 'hidden',
  },
  seasonCard: {
    padding: 15,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  seasonInfo: {
    gap: 5,
    flex: 1,
  },
  seasonName: {
    color: '#F2F0EA',
    fontWeight: '700',
    fontSize: 14,
  },
  seasonEpisodes: {
    color: '#A7A9B4',
    fontSize: 12,
  },
  seasonArrow: {
    color: '#A77BFF',
    fontSize: 23,
    paddingHorizontal: 8,
  },

  // Episodes
  episodesContainer: {
    paddingHorizontal: 12,
    paddingBottom: 12,
    borderTopWidth: 1,
    borderTopColor: '#303648',
  },
  episodesLoading: {
    paddingVertical: 22,
    alignItems: 'center',
    gap: 10,
  },
  episodesMessage: {
    color: '#A7A9B4',
    fontSize: 12,
    paddingVertical: 18,
    textAlign: 'center',
  },
  episodeError: {
    color: '#E47777',
    fontSize: 12,
  },
  retryEpisodes: {
    color: '#A77BFF',
    fontSize: 12,
    fontWeight: '700',
  },
  episodeCard: {
    flexDirection: 'row',
    gap: 12,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#303648',
  },
  episodeImage: {
    width: 110,
    height: 72,
    borderRadius: 8,
    backgroundColor: '#252B3A',
  },
  noEpisodeImage: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  noEpisodeImageText: {
    color: '#A77BFF',
    fontSize: 20,
    fontWeight: '800',
  },
  episodeInfo: {
    flex: 1,
    gap: 4,
  },
  episodeNumber: {
    color: '#A77BFF',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  episodeName: {
    color: '#F2F0EA',
    fontSize: 13,
    fontWeight: '700',
  },
  episodeDate: {
    color: '#A7A9B4',
    fontSize: 10,
  },
  episodeOverview: {
    color: '#A7A9B4',
    fontSize: 11,
    lineHeight: 16,
    marginTop: 2,
  },

  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    justifyContent: 'center',
    padding: 22,
  },
  modalContent: {
    backgroundColor: '#1A2030',
    borderRadius: 20,
    padding: 22,
  },
  modalTitle: {
    color: '#F2F0EA',
    fontSize: 21,
    fontWeight: '800',
  },
  modalSubtitle: {
    color: '#A7A9B4',
    marginTop: 6,
    marginBottom: 18,
    fontSize: 13,
  },
  statusOption: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#303648',
  },
  statusLabel: {
    color: '#F2F0EA',
    fontSize: 15,
    fontWeight: '700',
  },
  statusDescription: {
    color: '#A7A9B4',
    fontSize: 11,
    marginTop: 4,
  },
  statusArrow: {
    color: '#A77BFF',
    fontSize: 25,
  },
  modalLoader: {
    marginTop: 15,
  },
  cancelButton: {
    marginTop: 18,
    alignItems: 'center',
    paddingVertical: 12,
  },
  cancelButtonText: {
    color: '#A7A9B4',
    fontWeight: '700',
  },
});
