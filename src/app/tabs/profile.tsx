
import { ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Spacing } from '@/constants/theme';

export default function ProfileScreen() {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.scrollContent}
        >
          <View style={styles.header}>
            <ThemedText type="title" style={styles.title}>
              Profile
            </ThemedText>

            <ThemedText themeColor="textSecondary">
              Your cinema identity.
            </ThemedText>
          </View>

          <ThemedView type="backgroundElement" style={styles.profileCard}>
            <View style={styles.avatar}>
              <ThemedText style={styles.avatarText}>M</ThemedText>
            </View>

            <ThemedText type="subtitle">
              Movie Lover
            </ThemedText>

            <ThemedText themeColor="textSecondary">
              Your personal cinema space.
            </ThemedText>
          </ThemedView>

          <View style={styles.statsContainer}>
            <StatCard label="Movies" value="0" />
            <StatCard label="Series" value="0" />
            <StatCard label="Ratings" value="0" />
          </View>

          <ThemedView type="backgroundElement" style={styles.section}>
            <ThemedText type="subtitle">
              Your favorites
            </ThemedText>

            <ThemedText themeColor="textSecondary">
              Your favorite movies and series will appear here.
            </ThemedText>
          </ThemedView>

          <ThemedView type="backgroundElement" style={styles.section}>
            <ThemedText type="subtitle">
              Settings
            </ThemedText>

            <ThemedText themeColor="textSecondary">
              Appearance, language, notifications, privacy, and more.
            </ThemedText>
          </ThemedView>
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

      <ThemedText themeColor="textSecondary" style={styles.statLabel}>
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
  scrollContent: {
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
  profileCard: {
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: Spacing.five,
    gap: Spacing.two,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: Colors.dark.accentDim,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.two,
  },
  avatarText: {
    fontSize: 32,
    fontWeight: '700',
    color: Colors.dark.text,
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
    alignItems: 'center',
    gap: Spacing.two,
  },
  statValue: {
    fontSize: 24,
    fontWeight: '700',
    color: Colors.dark.accent,
  },
  statLabel: {
    fontSize: 12,
  },
  section: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: Spacing.four,
    gap: Spacing.two,
  },
});
