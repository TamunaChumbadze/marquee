import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Spacing } from '@/constants/theme';
import {
  getLibraryEntries,
  type LibraryEntryWithMedia,
} from '@/database/database';

export default function YearScreen() {
  const [entries, setEntries] = useState<LibraryEntryWithMedia[]>([]);
  const [loading, setLoading] = useState(true);

  const currentYear = new Date().getFullYear();

  const loadEntries = useCallback(async () => {
    try {
      setLoading(true);
      const data = await getLibraryEntries();
      setEntries(data);
    } catch (error) {
      console.error('Failed to load yearly statistics:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadEntries();
    }, [loadEntries])
  );

  const completedEntries = entries.filter(
    (entry) =>
      entry.status === 'completed' &&
      entry.completedAt?.startsWith(String(currentYear))
  );

  const moviesWatched = completedEntries.filter(
    (entry) => entry.type === 'movie'
  ).length;

  const seriesCompleted = completedEntries.filter(
    (entry) => entry.type === 'series'
  ).length;

  const ratedEntries = entries.filter(
    (entry) =>
      entry.rating !== null &&
      entry.completedAt?.startsWith(String(currentYear))
  );

  const averageRating = ratedEntries.length
    ? (
        ratedEntries.reduce(
          (total, entry) => total + (entry.rating ?? 0),
          0
        ) / ratedEntries.length
      ).toFixed(1)
    : '—';

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.content}
        >
          <View style={styles.header}>
            <ThemedText type="title" style={styles.title}>
              Your Year
            </ThemedText>

            <ThemedText themeColor="textSecondary">
              A year told through cinema.
            </ThemedText>
          </View>

          <View style={styles.yearSection}>
            <ThemedText style={styles.yearNumber}>
              {currentYear}
            </ThemedText>

            <ThemedText themeColor="textSecondary">
              Your cinematic journey
            </ThemedText>
          </View>

          {loading ? (
            <ActivityIndicator
              size="large"
              color={Colors.dark.accent}
            />
          ) : (
            <>
              <View style={styles.statsGrid}>
                <StatCard
                  label="Movies watched"
                  value={String(moviesWatched)}
                />

                <StatCard
                  label="Series completed"
                  value={String(seriesCompleted)}
                />

                <StatCard
                  label="Your ratings"
                  value={String(ratedEntries.length)}
                />

                <StatCard
                  label="Average rating"
                  value={averageRating}
                />
              </View>

              <View style={styles.emptyState}>
                <ThemedText style={styles.emptyIcon}>
                  ✦
                </ThemedText>

                <ThemedText type="subtitle" style={styles.emptyTitle}>
                  {completedEntries.length > 0
                    ? 'Your year in cinema'
                    : 'Your year is unwritten'}
                </ThemedText>

                <ThemedText
                  themeColor="textSecondary"
                  style={styles.emptyDescription}
                >
                  {completedEntries.length > 0
                    ? `You completed ${completedEntries.length} titles this year. Keep going!`
                    : 'Complete movies and series to build your cinematic year.'}
                </ThemedText>
              </View>
            </>
          )}
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

function StatCard({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <View style={styles.statCard}>
      <ThemedText style={styles.statValue}>
        {value}
      </ThemedText>

      <ThemedText style={styles.statLabel} themeColor="textSecondary">
        {label}
      </ThemedText>
    </View>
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
    padding: Spacing.four,
    gap: Spacing.four,
    paddingBottom: 40,
  },
  header: {
    gap: Spacing.two,
  },
  title: {
    fontSize: 34,
    lineHeight: 42,
    color: Colors.dark.text,
  },
  yearSection: {
    gap: Spacing.one,
    marginTop: Spacing.two,
  },
  yearNumber: {
    fontSize: 48,
    lineHeight: 56,
    fontWeight: '700',
    color: Colors.dark.accent,
  },
  statsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  statCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 16,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  statValue: {
    fontSize: 28,
    fontWeight: '700',
    color: Colors.dark.accent,
  },
  statLabel: {
    fontSize: 12,
  },
  emptyState: {
    minHeight: 200,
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
    fontSize: 32,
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
});