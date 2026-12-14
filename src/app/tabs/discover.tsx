
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { Colors, Spacing } from '@/constants/theme';

export default function DiscoverScreen() {
  return (
    <ThemedView style={styles.container}>
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <ThemedText type="title" style={styles.title}>
            Discover
          </ThemedText>

          <ThemedText themeColor="textSecondary">
            Find your next favorite story.
          </ThemedText>
        </View>

        <ThemedView type="backgroundElement" style={styles.section}>
          <ThemedText type="subtitle">
            Explore cinema
          </ThemedText>

          <ThemedText themeColor="textSecondary">
            Discover movies and series across genres, moods, and eras.
          </ThemedText>
        </ThemedView>

        <ThemedView type="backgroundElement" style={styles.section}>
          <ThemedText type="subtitle">
            Find something new
          </ThemedText>

          <ThemedText themeColor="textSecondary">
            Popular titles, upcoming releases, and hidden gems will appear here.
          </ThemedText>
        </ThemedView>

        <ThemedView type="backgroundElement" style={styles.section}>
          <ThemedText type="subtitle">
            Surprise me
          </ThemedText>

          <ThemedText themeColor="textSecondary">
            Let Marquee help you choose what to watch next.
          </ThemedText>
        </ThemedView>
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
  title: {
    fontSize: 34,
    lineHeight: 42,
    color: Colors.dark.text,
  },
  section: {
    borderRadius: 16,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    padding: Spacing.four,
    gap: Spacing.two,
  },
});
