
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Spacing } from '@/constants/theme';

export default function DashboardScreen() {
  const colors = Colors.dark;

  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <ThemedText type="title" style={styles.logo}>
            Marquee
          </ThemedText>

          <ThemedText style={styles.tagline} themeColor="textSecondary">
            Your Cinema. Your Stories.
          </ThemedText>
        </View>

        <View style={styles.welcome}>
          <ThemedText type="subtitle">
            Your cinema journey
          </ThemedText>

          <ThemedText themeColor="textSecondary">
            Every film has a story. Keep yours here.
          </ThemedText>
        </View>

        <View style={styles.statsContainer}>
          <StatCard label="Watched" value="0" colors={colors} />
          <StatCard label="Watching" value="0" colors={colors} />
          <StatCard label="Watchlist" value="0" colors={colors} />
        </View>

        <ThemedView type="backgroundElement" style={styles.emptyState}>
          <ThemedText style={styles.emptyIcon}>✦</ThemedText>

          <ThemedText type="subtitle" style={styles.emptyTitle}>
            Your story starts here
          </ThemedText>

          <ThemedText
            themeColor="textSecondary"
            style={styles.emptyDescription}>
            Add your first movie or series to begin building your personal cinema journal.
          </ThemedText>
        </ThemedView>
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
      <ThemedText style={[styles.statValue, { color: colors.accent }]}>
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
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
    gap: Spacing.five,
  },
  header: {
    gap: Spacing.one,
  },
  logo: {
    fontSize: 38,
    lineHeight: 46,
    color: Colors.dark.text,
    letterSpacing: -1.5,
  },
  tagline: {
    fontSize: 13,
    letterSpacing: 0.5,
  },
  welcome: {
    gap: Spacing.two,
  },
  statsContainer: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  statCard: {
    flex: 1,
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
  },
  statLabel: {
    fontSize: 12,
  },
  emptyState: {
    flex: 1,
    maxHeight: 260,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.dark.border,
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
