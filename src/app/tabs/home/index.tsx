
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Image,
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
  getLibraryEntries,
  LibraryEntryWithMedia,
} from '@/database/database';

export default function DashboardScreen() {
  const colors = Colors.dark;
  const router = useRouter();

  const [entries, setEntries] = useState<LibraryEntryWithMedia[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEntries = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const data = await getLibraryEntries();
      setEntries(data);
    } catch (err) {
      console.error('Failed to load Home data:', err);
      setError('Could not load your Library. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadEntries();
    }, [loadEntries])
  );

  const watchedCount = entries.filter(
    (entry) => entry.status === 'completed'
  ).length;

  const watchingEntries = entries.filter(
    (entry) => entry.status === 'watching'
  );

  const plannedCount = entries.filter(
    (entry) => entry.status === 'planned'
  ).length;

  const recentEntries = entries.slice(0, 5);

  function openDetails(entry: LibraryEntryWithMedia) {
    router.push({
      pathname: '/details/[id]',
      params: { id: entry.libraryEntryId },
    });
  }

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          {/* Brand header */}
          <View style={styles.header}>
            <Image
              source={require('../../../../assets/images/branding/marquee-logo.png')}
              style={styles.brandLogo}
              resizeMode="contain"
            />

            <ThemedText
              style={styles.headerTagline}
              themeColor="textSecondary"
            >
              YOUR CINEMA.
              {'\n'}
              YOUR STORIES.
            </ThemedText>
          </View>

          {/* Welcome */}
          <View style={styles.welcome}>
            <ThemedText style={styles.eyebrow}>
              YOUR PERSONAL CINEMA JOURNAL
            </ThemedText>

            <ThemedText type="subtitle" style={styles.welcomeTitle}>
              Your cinema journey
            </ThemedText>

            <ThemedText
              themeColor="textSecondary"
              style={styles.welcomeDescription}
            >
              Every film has a story. Keep yours here.
            </ThemedText>
          </View>

          {/* Statistics */}
          <View style={styles.statsContainer}>
            <StatCard
              label="Watched"
              value={loading ? '—' : String(watchedCount)}
              colors={colors}
            />
            <StatCard
              label="Watching"
              value={loading ? '—' : String(watchingEntries.length)}
              colors={colors}
            />
            <StatCard
              label="Watchlist"
              value={loading ? '—' : String(plannedCount)}
              colors={colors}
            />
          </View>

          {error && (
            <View style={styles.errorCard}>
              <ThemedText style={styles.errorText}>
                {error}
              </ThemedText>

              <Pressable onPress={loadEntries}>
                <ThemedText style={styles.retryText}>
                  Try again
                </ThemedText>
              </Pressable>
            </View>
          )}

          {/* What's New */}
          <View style={styles.section}>
            <SectionHeader
              title="What's New"
              subtitle="The latest from the world of cinema"
            />

            <View style={styles.featuredCard}>
              <View style={styles.featuredTop}>
                <View style={styles.featuredIcon}>
                  <ThemedText style={styles.featuredIconText}>
                    ✦
                  </ThemedText>
                </View>

                <View style={styles.comingSoon}>
                  <ThemedText style={styles.comingSoonText}>
                    COMING SOON
                  </ThemedText>
                </View>
              </View>

              <ThemedText type="subtitle" style={styles.cardTitle}>
                Stories worth discovering
              </ThemedText>

              <ThemedText
                themeColor="textSecondary"
                style={styles.cardDescription}
              >
                New movies, premieres, trailers and upcoming seasons
                will appear here.
              </ThemedText>

              <View style={styles.featuredAccent} />
            </View>
          </View>

          {/* Continue Watching */}
          <View style={styles.section}>
            <SectionHeader
              title="Continue Watching"
              subtitle="Pick up where you left off"
            />

            {loading ? (
              <ActivityIndicator color={Colors.dark.accent} />
            ) : watchingEntries.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.horizontalList}
              >
                {watchingEntries.map((entry) => (
                  <Pressable
                    key={entry.libraryEntryId}
                    style={({ pressed }) => [
                      styles.mediaCard,
                      pressed && styles.buttonPressed,
                    ]}
                    onPress={() => openDetails(entry)}
                  >
                    <MediaPoster
                      posterPath={entry.posterPath}
                      style={styles.mediaPoster}
                    />

                    <ThemedText
                      style={styles.mediaTitle}
                      numberOfLines={2}
                    >
                      {entry.title}
                    </ThemedText>

                    <ThemedText style={styles.mediaSubtitle}>
                      {entry.type === 'movie' ? 'Movie' : 'TV Series'}
                    </ThemedText>
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <EmptySection
                icon="▶"
                title="Nothing in progress"
                description="Movies and series you're watching will appear here."
              />
            )}
          </View>

          {/* Recently Added */}
          <View style={styles.section}>
            <SectionHeader
              title="Recently Added"
              subtitle="Your latest additions"
            />

            {loading ? (
              <ActivityIndicator color={Colors.dark.accent} />
            ) : recentEntries.length > 0 ? (
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.recentHorizontalList}
              >
                {recentEntries.map((entry) => (
                  <Pressable
                    key={entry.libraryEntryId}
                    style={({ pressed }) => [
                      styles.recentCard,
                      pressed && styles.buttonPressed,
                    ]}
                    onPress={() => openDetails(entry)}
                  >
                    <MediaPoster
                      posterPath={entry.posterPath}
                      style={styles.recentPoster}
                    />

                    <View style={styles.recentInfo}>
                      <ThemedText
                        style={styles.recentTitle}
                        numberOfLines={2}
                      >
                        {entry.title}
                      </ThemedText>

                      <ThemedText style={styles.recentSubtitle}>
                        {entry.type === 'movie' ? 'Movie' : 'TV Series'}
                      </ThemedText>

                      <ThemedText style={styles.recentStatus}>
                        {entry.status.toUpperCase()}
                      </ThemedText>
                    </View>
                  </Pressable>
                ))}
              </ScrollView>
            ) : (
              <EmptySection
                icon="+"
                title="Your collection starts here"
                description="The movies and series you add to your library will show up here."
              />
            )}

            <Pressable
              style={({ pressed }) => [
                styles.addButton,
                pressed && styles.buttonPressed,
              ]}
              onPress={() => router.push('/add')}
            >
              <ThemedText style={styles.addButtonText}>
                + Add a movie or series
              </ThemedText>
            </Pressable>
          </View>

          {/* Your Year */}
          <View style={styles.section}>
            <SectionHeader
              title="Your Year"
              subtitle="A year in stories"
            />

            <Pressable
              style={({ pressed }) => [
                styles.yearCard,
                pressed && styles.buttonPressed,
              ]}
              onPress={() => router.push('/tabs/home/year')}
            >
              <View style={styles.yearTextContainer}>
                <ThemedText style={styles.yearLabel}>
                  YOUR CINEMA YEAR
                </ThemedText>

                <ThemedText type="subtitle" style={styles.yearTitle}>
                  Make this year memorable.
                </ThemedText>

                <ThemedText
                  themeColor="textSecondary"
                  style={styles.yearDescription}
                >
                  Explore your watching journey and yearly statistics.
                </ThemedText>

                <ThemedText style={styles.yearLink}>
                  Explore your year →
                </ThemedText>
              </View>

              <ThemedText style={styles.yearDecoration}>
                ✦
              </ThemedText>
            </Pressable>
          </View>

          {/* AI Assistant */}
          <View style={styles.section}>
            <SectionHeader
              title="AI Movie Assistant"
              subtitle="Your future cinema companion"
            />

            <View style={styles.aiCard}>
              <View style={styles.aiIcon}>
                <ThemedText style={styles.aiIconText}>
                  ✧
                </ThemedText>
              </View>

              <View style={styles.aiTextContainer}>
                <ThemedText type="subtitle" style={styles.aiTitle}>
                  Not sure what to watch?
                </ThemedText>

                <ThemedText
                  themeColor="textSecondary"
                  style={styles.cardDescription}
                >
                  Discover stories picked around your taste.
                </ThemedText>

                <ThemedText style={styles.comingSoonText}>
                  AI ASSISTANT · COMING SOON
                </ThemedText>
              </View>
            </View>
          </View>

          {/* Footer */}
          <View style={styles.footerContainer}>
            <View style={styles.footerLine} />

            <ThemedText style={styles.footerBrand}>
              MARQUEE
            </ThemedText>

            <ThemedText
              themeColor="textSecondary"
              style={styles.footer}
            >
              Your Cinema. Your Stories.
            </ThemedText>
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function StatCard({
  label,
  value,
  colors,
}: {
  label: string;
  value: string;
  colors: typeof Colors.dark;
}) {
  return (
    <View style={styles.statCard}>
      <View style={styles.statAccent} />

      <ThemedText style={[styles.statValue, { color: colors.text }]}>
        {value}
      </ThemedText>

      <ThemedText style={styles.statLabel} themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
  );
}

function SectionHeader({
  title,
  subtitle,
}: {
  title: string;
  subtitle: string;
}) {
  return (
    <View style={styles.sectionHeader}>
      <ThemedText type="subtitle" style={styles.sectionTitle}>
        {title}
      </ThemedText>

      <ThemedText themeColor="textSecondary" style={styles.sectionSubtitle}>
        {subtitle}
      </ThemedText>
    </View>
  );
}

function EmptySection({
  icon,
  title,
  description,
}: {
  icon: string;
  title: string;
  description: string;
}) {
  return (
    <ThemedView type="backgroundElement" style={styles.emptySection}>
      <View style={styles.emptyIconContainer}>
        <ThemedText style={styles.emptyIcon}>
          {icon}
        </ThemedText>
      </View>

      <View style={styles.emptyTextContainer}>
        <ThemedText style={styles.emptyTitle}>
          {title}
        </ThemedText>

        <ThemedText
          themeColor="textSecondary"
          style={styles.cardDescription}
        >
          {description}
        </ThemedText>
      </View>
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
  scrollContent: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    paddingBottom: Spacing.six,
    gap: Spacing.five,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 60,
    gap: Spacing.two,
  },
  brandLogo: {
    width: 155,
    height: 55,
  },
  headerTagline: {
    fontSize: 8,
    lineHeight: 13,
    fontWeight: '700',
    letterSpacing: 1,
    textAlign: 'right',
  },

  // Welcome
  welcome: {
    gap: Spacing.two,
    marginTop: Spacing.two,
  },
  eyebrow: {
    fontSize: 9,
    fontWeight: '700',
    letterSpacing: 1.8,
    color: Colors.dark.accent,
  },
  welcomeTitle: {
    fontSize: 27,
    lineHeight: 34,
  },
  welcomeDescription: {
    fontSize: 13,
  },

  // Statistics
  statsContainer: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  statCard: {
    flex: 1,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 17,
    padding: Spacing.three,
    gap: Spacing.two,
    overflow: 'hidden',
  },
  statAccent: {
    width: 23,
    height: 3,
    borderRadius: 3,
    backgroundColor: Colors.dark.accent,
    marginBottom: Spacing.one,
  },
  statValue: {
    fontSize: 27,
    fontWeight: '800',
  },
  statLabel: {
    fontSize: 10,
    fontWeight: '500',
  },

  // Sections
  section: {
    gap: Spacing.three,
  },
  sectionHeader: {
    gap: Spacing.one,
  },
  sectionTitle: {
    fontSize: 20,
    lineHeight: 28,
  },
  sectionSubtitle: {
    fontSize: 12,
  },

  // Featured card
  featuredCard: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 20,
    padding: Spacing.four,
    gap: Spacing.three,
    overflow: 'hidden',
    position: 'relative',
  },
  featuredTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  featuredIcon: {
    width: 48,
    height: 48,
    borderRadius: 16,
    backgroundColor: Colors.dark.accentDim,
    borderWidth: 1,
    borderColor: Colors.dark.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredIconText: {
    fontSize: 27,
    color: '#A77BFF',
  },
  cardTitle: {
    fontSize: 19,
    lineHeight: 27,
  },
  cardDescription: {
    fontSize: 13,
    lineHeight: 21,
  },
  comingSoon: {
    alignSelf: 'flex-start',
    backgroundColor: Colors.dark.accentDim,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#6040A5',
  },
  comingSoonText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
    color: '#A77BFF',
  },
  featuredAccent: {
    position: 'absolute',
    right: -35,
    bottom: -55,
    width: 130,
    height: 130,
    borderRadius: 65,
    borderWidth: 1,
    borderColor: Colors.dark.accentDim,
    opacity: 0.5,
  },

  // Empty sections
  emptySection: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 17,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  emptyIconContainer: {
    width: 43,
    height: 43,
    borderRadius: 14,
    backgroundColor: Colors.dark.accentDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIcon: {
    fontSize: 21,
    color: '#A77BFF',
  },
  emptyTextContainer: {
    flex: 1,
    gap: Spacing.one,
  },
  emptyTitle: {
    fontSize: 14,
    fontWeight: '700',
  },

  // Continue Watching
  horizontalList: {
    gap: Spacing.three,
    paddingRight: Spacing.two,
  },
  mediaCard: {
    width: 125,
    gap: Spacing.two,
  },
  mediaPoster: {
    width: 125,
    aspectRatio: 2 / 3,
  },
  mediaTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  mediaSubtitle: {
    color: Colors.dark.muted,
    fontSize: 11,
  },

  // Recently Added
  recentHorizontalList: {
    gap: Spacing.three,
    paddingRight: Spacing.two,
  },
  recentCard: {
    width: 125,
    gap: Spacing.two,
  },
  recentPoster: {
    width: 125,
    aspectRatio: 2 / 3,
    borderRadius: 10,
  },
  recentInfo: {
    gap: Spacing.one,
  },
  recentTitle: {
    color: Colors.dark.text,
    fontSize: 13,
    fontWeight: '700',
  },
  recentSubtitle: {
    color: Colors.dark.muted,
    fontSize: 11,
  },
  recentStatus: {
    color: Colors.dark.accent,
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },

  // Add button
  addButton: {
    alignSelf: 'flex-start',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 12,
    backgroundColor: Colors.dark.accentDim,
    borderWidth: 1,
    borderColor: Colors.dark.accent,
  },
  addButtonText: {
    color: Colors.dark.text,
    fontSize: 12,
    fontWeight: '700',
  },
  buttonPressed: {
    opacity: 0.75,
    transform: [{ scale: 0.99 }],
  },

  // Error
  errorCard: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: '#A94444',
    borderRadius: 12,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  errorText: {
    color: '#E47777',
    fontSize: 13,
  },
  retryText: {
    color: Colors.dark.accent,
    fontWeight: '700',
  },

  // Year card
  yearCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 20,
    padding: Spacing.four,
    overflow: 'hidden',
  },
  yearTextContainer: {
    flex: 1,
    gap: Spacing.two,
  },
  yearLabel: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1.5,
    color: '#A77BFF',
  },
  yearTitle: {
    fontSize: 19,
    lineHeight: 27,
  },
  yearDescription: {
    fontSize: 12,
    lineHeight: 19,
  },
  yearLink: {
    fontSize: 12,
    fontWeight: '800',
    color: '#A77BFF',
    marginTop: Spacing.one,
  },
  yearDecoration: {
    fontSize: 58,
    color: Colors.dark.accentDim,
    marginLeft: Spacing.two,
  },

  // AI card
  aiCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 20,
    padding: Spacing.four,
    gap: Spacing.three,
  },
  aiIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: Colors.dark.accentDim,
    borderWidth: 1,
    borderColor: Colors.dark.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aiIconText: {
    fontSize: 32,
    color: '#A77BFF',
  },
  aiTextContainer: {
    flex: 1,
    gap: Spacing.two,
  },
  aiTitle: {
    fontSize: 17,
    lineHeight: 24,
  },

  // Footer
  footerContainer: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.two,
  },
  footerLine: {
    width: 55,
    height: 2,
    borderRadius: 2,
    backgroundColor: Colors.dark.accentDim,
    marginBottom: Spacing.two,
  },
  footerBrand: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 3,
    color: Colors.dark.text,
  },
  footer: {
    textAlign: 'center',
    fontSize: 10,
    letterSpacing: 0.5,
  },
});
