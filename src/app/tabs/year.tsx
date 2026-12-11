
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Spacing } from '@/constants/theme';

export default function YearScreen() {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <ThemedText type="title" style={styles.title}>
            Your Year
          </ThemedText>

          <ThemedText themeColor="textSecondary">
            A year told through cinema.
          </ThemedText>
        </View>

        <View style={styles.yearSection}>
          <ThemedText style={styles.yearNumber}>2026</ThemedText>
          <ThemedText themeColor="textSecondary">
            Your cinematic journey
          </ThemedText>
        </View>

        <View style={styles.statsGrid}>
          <StatCard label="Movies watched" value="0" />
          <StatCard label="Series completed" value="0" />
          <StatCard label="Hours watched" value="0" />
          <StatCard label="Your ratings" value="0" />
        </View>

        <View style={styles.emptyState}>
          <ThemedText style={styles.emptyIcon}>✦</ThemedText>

          <ThemedText type="subtitle" style={styles.emptyTitle}>
            Your year is unwritten
          </ThemedText>

          <ThemedText
            themeColor="textSecondary"
            style={styles.emptyDescription}>
            Start watching and your cinematic year will take shape here.
          </ThemedText>
        </View>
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
      <ThemedText style={styles.statValue}>{value}</ThemedText>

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
    gap: Spacing.four,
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
    flex: 1,
    maxHeight: 220,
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
