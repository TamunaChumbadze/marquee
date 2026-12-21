
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  Alert,
  BackHandler,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';
import {
  addMediaToLibrary,
  getLibraryEntryById,
  LibraryStatus,
  MediaType,
  updateLibraryEntry,
  updateMedia,
} from '@/database/database';

const statuses: { label: string; value: LibraryStatus }[] = [
  { label: 'Planned', value: 'planned' },
  { label: 'Watching', value: 'watching' },
  { label: 'Completed', value: 'completed' },
  { label: 'Paused', value: 'paused' },
  { label: 'Dropped', value: 'dropped' },
];

export default function AddScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { editId } = useLocalSearchParams<{ editId?: string }>();

  const isEditMode = Boolean(editId);

  const [type, setType] = useState<MediaType>('movie');
  const [title, setTitle] = useState('');
  const [originalTitle, setOriginalTitle] = useState('');
  const [releaseDate, setReleaseDate] = useState('');
  const [overview, setOverview] = useState('');
  const [status, setStatus] = useState<LibraryStatus>('planned');
  const [rating, setRating] = useState('');
  const [personalNote, setPersonalNote] = useState('');
  const [posterPath, setPosterPath] = useState<string | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(isEditMode);
  const [initialData, setInitialData] = useState('');

  useEffect(() => {
    if (!editId) {
      setIsLoading(false);
      return;
    }

    let isActive = true;

    async function loadEntry() {
      if (!editId) return;

      try {
        setIsLoading(true);

        const entry = await getLibraryEntryById(editId);

        if (!isActive) return;

        if (!entry) {
          Alert.alert(
            'Title not found',
            'This Library entry could not be found.',
            [{ text: 'OK', onPress: () => router.replace('/tabs/library') }]
          );
          return;
        }

        setType(entry.type);
        setTitle(entry.title);
        setOriginalTitle(entry.originalTitle ?? '');
        setReleaseDate(
          entry.type === 'movie'
            ? entry.releaseDate ?? ''
            : entry.firstAirDate ?? ''
        );
        setOverview(entry.overview ?? '');
        setStatus(entry.status);
        setRating(entry.rating !== null ? String(entry.rating) : '');
        setPersonalNote(entry.personalNote ?? '');
        setPosterPath(entry.posterPath);

        setInitialData(
          JSON.stringify({
            type: entry.type,
            title: entry.title,
            originalTitle: entry.originalTitle ?? '',
            releaseDate:
              entry.type === 'movie'
                ? entry.releaseDate ?? ''
                : entry.firstAirDate ?? '',
            overview: entry.overview ?? '',
            status: entry.status,
            rating: entry.rating !== null ? String(entry.rating) : '',
            personalNote: entry.personalNote ?? '',
            posterPath: entry.posterPath,
          })
        );
      } catch (error) {
        console.error('Failed to load entry for editing:', error);

        Alert.alert(
          'Loading failed',
          'Could not load this title. Please try again.',
          [{ text: 'OK', onPress: () => router.back() }]
        );
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    loadEntry();

    return () => {
      isActive = false;
    };
  }, [editId, router]);

  const currentData = JSON.stringify({
    type,
    title,
    originalTitle,
    releaseDate,
    overview,
    status,
    rating,
    personalNote,
    posterPath,
  });

  const hasUnsavedChanges = isEditMode
    ? initialData !== '' && currentData !== initialData
    : type !== 'movie' ||
      title.trim() !== '' ||
      originalTitle.trim() !== '' ||
      releaseDate.trim() !== '' ||
      overview.trim() !== '' ||
      status !== 'planned' ||
      rating.trim() !== '' ||
      personalNote.trim() !== '' ||
      posterPath !== null;

  function navigateAway() {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/tabs/library');
    }
  }

  function handleClose() {
    if (isSaving || isLoading) return;

    if (!hasUnsavedChanges) {
      navigateAway();
      return;
    }

    Alert.alert(
      'Discard changes?',
      'You have entered information that has not been saved. Are you sure you want to leave?',
      [
        {
          text: 'Keep Editing',
          style: 'cancel',
        },
        {
          text: 'Discard',
          style: 'destructive',
          onPress: navigateAway,
        },
      ]
    );
  }

  useEffect(() => {
    if (Platform.OS !== 'android') return;

    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      () => {
        handleClose();
        return true;
      }
    );

    return () => subscription.remove();
  }, [hasUnsavedChanges, isSaving, isLoading]);

  async function handlePickPoster() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [16, 9],
        quality: 0.85,
      });

      if (!result.canceled && result.assets.length > 0) {
        setPosterPath(result.assets[0].uri);
      }
    } catch (error) {
      console.error('Poster selection failed:', error);

      Alert.alert(
        'Image selection failed',
        'Could not select the poster. Please try again.'
      );
    }
  }

  function handleRemovePoster() {
    setPosterPath(null);
  }

  async function handleSave() {
    if (!title.trim()) {
      Alert.alert('Missing title', 'Please enter a title first.');
      return;
    }

    const normalizedRating = rating.trim().replace(',', '.');
    let numericRating: number | null = null;

    if (normalizedRating !== '') {
      numericRating = Number(normalizedRating);

      if (
        !Number.isFinite(numericRating) ||
        numericRating < 0 ||
        numericRating > 10
      ) {
        Alert.alert(
          'Invalid rating',
          'Please enter a rating between 0 and 10.'
        );
        return;
      }
    }

    try {
      setIsSaving(true);

      if (isEditMode && editId) {
        const entry = await getLibraryEntryById(editId);

        if (!entry) {
          throw new Error('Library entry not found.');
        }

        await updateMedia(entry.mediaId, {
          type,
          title: title.trim(),
          originalTitle: originalTitle.trim() || null,
          releaseDate: type === 'movie' ? releaseDate.trim() || null : null,
          firstAirDate: type === 'series' ? releaseDate.trim() || null : null,
          overview: overview.trim() || null,
          posterPath,
        });

        await updateLibraryEntry(editId, {
          status,
          rating: numericRating,
          personalNote: personalNote.trim() || null,
        });

        Alert.alert(
          'Changes saved',
          `${title.trim()} has been successfully updated.`,
          [
            {
              text: 'OK',
              onPress: navigateAway,
            },
          ]
        );
      } else {
        await addMediaToLibrary({
          type,
          title: title.trim(),
          originalTitle: originalTitle.trim() || null,
          releaseDate: type === 'movie' ? releaseDate.trim() || null : null,
          firstAirDate: type === 'series' ? releaseDate.trim() || null : null,
          overview: overview.trim() || null,
          posterPath,
          status,
          rating: numericRating,
          personalNote: personalNote.trim() || null,
        });

        Alert.alert(
          'Added to Library',
          `${title.trim()} has been successfully added to your Library.`,
          [
            {
              text: 'OK',
              onPress: navigateAway,
            },
          ]
        );
      }
    } catch (error) {
      console.error('Failed to save media:', error);

      Alert.alert(
        'Save failed',
        'Something went wrong while saving your title. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (isLoading) {
    return (
      <View style={[styles.screen, styles.loadingContainer]}>
        <Text style={styles.loadingText}>Loading title...</Text>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={[
        styles.container,
        {
          paddingTop: insets.top + 16,
          paddingBottom: insets.bottom + 48,
        },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.heading}>
            {isEditMode ? 'Edit Title' : 'Add to Library'}
          </Text>

          <Text style={styles.subtitle}>
            {isEditMode
              ? 'Update your personal cinema entry.'
              : 'Add a movie or series to your personal cinema.'}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={handleClose}
          activeOpacity={0.7}
          disabled={isSaving}
        >
          <Text style={styles.cancelButtonText}>Cancel</Text>
        </TouchableOpacity>
      </View>

      <Text style={styles.label}>Poster</Text>

      <View style={styles.posterSection}>
        {posterPath ? (
          <Image
            source={{ uri: posterPath }}
            style={styles.posterPreview}
            resizeMode="cover"
          />
        ) : (
          <View style={styles.posterPlaceholder}>
            <Text style={styles.posterPlaceholderIcon}>◇</Text>
            <Text style={styles.posterPlaceholderText}>
              No poster selected
            </Text>
          </View>
        )}

        <View style={styles.posterActions}>
          <TouchableOpacity
            style={styles.posterButton}
            onPress={handlePickPoster}
            activeOpacity={0.8}
            disabled={isSaving}
          >
            <Text style={styles.posterButtonText}>
              {posterPath ? 'Change Poster' : 'Choose Poster'}
            </Text>
          </TouchableOpacity>

          {posterPath && (
            <TouchableOpacity
              style={styles.removePosterButton}
              onPress={handleRemovePoster}
              activeOpacity={0.8}
              disabled={isSaving}
            >
              <Text style={styles.removePosterText}>Remove</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <Text style={styles.label}>Media Type</Text>

      <View style={styles.row}>
        {(['movie', 'series'] as MediaType[]).map((item) => (
          <TouchableOpacity
            key={item}
            style={[
              styles.choice,
              type === item && styles.choiceActive,
            ]}
            onPress={() => setType(item)}
            disabled={isSaving}
          >
            <Text
              style={[
                styles.choiceText,
                type === item && styles.choiceTextActive,
              ]}
            >
              {item === 'movie' ? 'Movie' : 'Series'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Title *</Text>

      <TextInput
        style={styles.input}
        placeholder="Enter title"
        placeholderTextColor={Colors.dark.muted}
        value={title}
        onChangeText={setTitle}
        editable={!isSaving}
      />

      <Text style={styles.label}>Original Title</Text>

      <TextInput
        style={styles.input}
        placeholder="Original title (optional)"
        placeholderTextColor={Colors.dark.muted}
        value={originalTitle}
        onChangeText={setOriginalTitle}
        editable={!isSaving}
      />

      <Text style={styles.label}>Release Date</Text>

      <TextInput
        style={styles.input}
        placeholder="YYYY-MM-DD"
        placeholderTextColor={Colors.dark.muted}
        value={releaseDate}
        onChangeText={setReleaseDate}
        editable={!isSaving}
      />

      <Text style={styles.label}>Overview</Text>

      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Write a short description..."
        placeholderTextColor={Colors.dark.muted}
        value={overview}
        onChangeText={setOverview}
        multiline
        textAlignVertical="top"
        editable={!isSaving}
      />

      <Text style={styles.label}>Status</Text>

      <View style={styles.statusContainer}>
        {statuses.map((item) => (
          <TouchableOpacity
            key={item.value}
            style={[
              styles.statusChoice,
              status === item.value && styles.choiceActive,
            ]}
            onPress={() => setStatus(item.value)}
            disabled={isSaving}
          >
            <Text
              style={[
                styles.choiceText,
                status === item.value && styles.choiceTextActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <Text style={styles.label}>Rating (0–10)</Text>

      <TextInput
        style={styles.input}
        placeholder="e.g. 8.5"
        placeholderTextColor={Colors.dark.muted}
        value={rating}
        onChangeText={setRating}
        keyboardType="decimal-pad"
        editable={!isSaving}
      />

      <Text style={styles.label}>Personal Note</Text>

      <TextInput
        style={[styles.input, styles.multiline]}
        placeholder="Your private thoughts..."
        placeholderTextColor={Colors.dark.muted}
        value={personalNote}
        onChangeText={setPersonalNote}
        multiline
        textAlignVertical="top"
        editable={!isSaving}
      />

      <TouchableOpacity
        style={[
          styles.saveButton,
          isSaving && styles.saveButtonDisabled,
        ]}
        onPress={handleSave}
        activeOpacity={0.8}
        disabled={isSaving}
      >
        <Text style={styles.saveButtonText}>
          {isSaving
            ? 'Saving...'
            : isEditMode
              ? 'Save Changes'
              : 'Add to Library'}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: Colors.dark.background,
  },
  container: {
    paddingHorizontal: 24,
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    color: Colors.dark.text,
    fontSize: 15,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 12,
  },
  headerText: {
    flex: 1,
  },
  heading: {
    color: Colors.dark.text,
    fontSize: 28,
    fontWeight: '700',
    marginBottom: 8,
  },
  subtitle: {
    color: Colors.dark.muted,
    fontSize: 14,
    lineHeight: 21,
  },
  cancelButton: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  cancelButtonText: {
    color: Colors.dark.text,
    fontSize: 14,
    fontWeight: '600',
  },
  label: {
    color: Colors.dark.text,
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 10,
    marginTop: 20,
  },
  posterSection: {
    width: '100%',
    alignItems: 'center',
    gap: 12,
  },
  posterPreview: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 12,
    backgroundColor: Colors.dark.surface,
  },
  posterPlaceholder: {
    width: '100%',
    aspectRatio: 16 / 9,
    borderRadius: 12,
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  posterPlaceholderIcon: {
    color: Colors.dark.accent,
    fontSize: 32,
  },
  posterPlaceholderText: {
    color: Colors.dark.muted,
    fontSize: 10,
    textAlign: 'center',
  },
  posterActions: {
    width: '100%',
    alignItems: 'flex-start',
    gap: 12,
  },
  posterButton: {
    backgroundColor: Colors.dark.accentDim,
    borderWidth: 1,
    borderColor: Colors.dark.accent,
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 11,
  },
  posterButtonText: {
    color: Colors.dark.text,
    fontSize: 13,
    fontWeight: '600',
  },
  removePosterButton: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  removePosterText: {
    color: Colors.dark.muted,
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    gap: 12,
  },
  choice: {
    flex: 1,
    padding: 14,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    alignItems: 'center',
  },
  choiceActive: {
    backgroundColor: Colors.dark.accentDim,
    borderColor: Colors.dark.accent,
  },
  choiceText: {
    color: Colors.dark.muted,
    fontSize: 14,
    fontWeight: '600',
  },
  choiceTextActive: {
    color: Colors.dark.text,
  },
  input: {
    backgroundColor: Colors.dark.surface,
    borderWidth: 1,
    borderColor: Colors.dark.border,
    borderRadius: 12,
    padding: 14,
    color: Colors.dark.text,
    fontSize: 15,
  },
  multiline: {
    minHeight: 100,
    paddingTop: 14,
  },
  statusContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statusChoice: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: Colors.dark.border,
  },
  saveButton: {
    backgroundColor: Colors.dark.accent,
    padding: 16,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 32,
  },
  saveButtonDisabled: {
    opacity: 0.6,
  },
  saveButtonText: {
    color: Colors.dark.text,
    fontSize: 16,
    fontWeight: '700',
  },
});
