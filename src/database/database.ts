
import * as SQLite from 'expo-sqlite';

const DATABASE_NAME = 'marquee.db';

let database: SQLite.SQLiteDatabase | null = null;

// Data types

export type MediaType = 'movie' | 'series';

export type LibraryStatus =
  | 'planned'
  | 'watching'
  | 'completed'
  | 'paused'
  | 'dropped';

// Data required when adding a movie or series

export interface AddMediaInput {
  type: MediaType;
  title: string;
  originalTitle?: string | null;
  releaseDate?: string | null;
  overview?: string | null;
  posterPath?: string | null;
  genres?: string[];
  runtime?: number | null;
  firstAirDate?: string | null;
  lastAirDate?: string | null;
  numberOfSeasons?: number | null;
  numberOfEpisodes?: number | null;
  status?: LibraryStatus;
  rating?: number | null;
  isRatingPublic?: boolean;
  personalNote?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
}

// Initialize database

export async function initializeDatabase() {
  if (database) {
    return database;
  }

  const db = await SQLite.openDatabaseAsync(DATABASE_NAME);

  await db.execAsync(`
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS media (
      id TEXT PRIMARY KEY NOT NULL,
      tmdbId INTEGER,
      source TEXT NOT NULL DEFAULT 'custom',
      type TEXT NOT NULL CHECK (type IN ('movie', 'series')),
      title TEXT NOT NULL,
      originalTitle TEXT,
      releaseDate TEXT,
      overview TEXT,
      posterPath TEXT,
      genres TEXT,
      runtime INTEGER,
      firstAirDate TEXT,
      lastAirDate TEXT,
      numberOfSeasons INTEGER,
      numberOfEpisodes INTEGER,
      createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_media_tmdb
    ON media (tmdbId, type)
    WHERE tmdbId IS NOT NULL;

    CREATE TABLE IF NOT EXISTS library_entries (
      id TEXT PRIMARY KEY NOT NULL,
      mediaId TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'planned'
        CHECK (status IN (
          'planned',
          'watching',
          'completed',
          'paused',
          'dropped'
        )),
      rating REAL CHECK (rating IS NULL OR (rating >= 0 AND rating <= 10)),
      isRatingPublic INTEGER NOT NULL DEFAULT 0,
      personalNote TEXT,
      startedAt TEXT,
      completedAt TEXT,
      createdAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,

      FOREIGN KEY (mediaId)
        REFERENCES media(id)
        ON DELETE CASCADE,

      UNIQUE (mediaId)
    );
  `);

  database = db;

  console.log('Marquee database initialized successfully.');

  return db;
}

// Get database connection

async function getDatabase() {
  if (!database) {
    return initializeDatabase();
  }

  return database;
}

// Generate unique local IDs

function generateId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// CREATE: Add movie or series to Library

export async function addMediaToLibrary(input: AddMediaInput) {
  const db = await getDatabase();

  const mediaId = generateId();
  const libraryEntryId = generateId();

  await db.withTransactionAsync(async () => {
    await db.runAsync(
      `INSERT INTO media (
        id,
        type,
        title,
        originalTitle,
        releaseDate,
        overview,
        posterPath,
        genres,
        runtime,
        firstAirDate,
        lastAirDate,
        numberOfSeasons,
        numberOfEpisodes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      mediaId,
      input.type,
      input.title.trim(),
      input.originalTitle ?? null,
      input.releaseDate ?? null,
      input.overview ?? null,
      input.posterPath ?? null,
      JSON.stringify(input.genres ?? []),
      input.runtime ?? null,
      input.firstAirDate ?? null,
      input.lastAirDate ?? null,
      input.numberOfSeasons ?? null,
      input.numberOfEpisodes ?? null
    );

    await db.runAsync(
      `INSERT INTO library_entries (
        id,
        mediaId,
        status,
        rating,
        isRatingPublic,
        personalNote,
        startedAt,
        completedAt
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      libraryEntryId,
      mediaId,
      input.status ?? 'planned',
      input.rating ?? null,
      input.isRatingPublic ? 1 : 0,
      input.personalNote ?? null,
      input.startedAt ?? null,
      input.completedAt ?? null
    );
  });

  return libraryEntryId;
}

// READ: Get all Library entries

export interface LibraryEntryWithMedia {
  libraryEntryId: string;
  mediaId: string;
  type: MediaType;
  title: string;
  originalTitle: string | null;
  releaseDate: string | null;
  overview: string | null;
  posterPath: string | null;
  genres: string | null;
  runtime: number | null;
  firstAirDate: string | null;
  lastAirDate: string | null;
  numberOfSeasons: number | null;
  numberOfEpisodes: number | null;
  status: LibraryStatus;
  rating: number | null;
  isRatingPublic: number;
  personalNote: string | null;
  startedAt: string | null;
  completedAt: string | null;
}

export async function getLibraryEntries(): Promise<LibraryEntryWithMedia[]> {
  const db = await getDatabase();

  return db.getAllAsync<LibraryEntryWithMedia>(`
    SELECT
      le.id AS libraryEntryId,
      m.id AS mediaId,
      m.type,
      m.title,
      m.originalTitle,
      m.releaseDate,
      m.overview,
      m.posterPath,
      m.genres,
      m.runtime,
      m.firstAirDate,
      m.lastAirDate,
      m.numberOfSeasons,
      m.numberOfEpisodes,
      le.status,
      le.rating,
      le.isRatingPublic,
      le.personalNote,
      le.startedAt,
      le.completedAt
    FROM library_entries le
    INNER JOIN media m ON le.mediaId = m.id
    ORDER BY le.createdAt DESC;
  `);
}

// UPDATE: Edit personal Library information

export interface UpdateLibraryEntryInput {
  status?: LibraryStatus;
  rating?: number | null;
  isRatingPublic?: boolean;
  personalNote?: string | null;
  startedAt?: string | null;
  completedAt?: string | null;
}

export async function updateLibraryEntry(
  libraryEntryId: string,
  updates: UpdateLibraryEntryInput
) {
  const db = await getDatabase();

  const fields: string[] = [];
  const values: (string | number | null)[] = [];

  if ('status' in updates) {
    fields.push('status = ?');
    values.push(updates.status ?? 'planned');
  }

  if ('rating' in updates) {
    fields.push('rating = ?');
    values.push(updates.rating ?? null);
  }

  if ('isRatingPublic' in updates) {
    fields.push('isRatingPublic = ?');
    values.push(updates.isRatingPublic ? 1 : 0);
  }

  if ('personalNote' in updates) {
    fields.push('personalNote = ?');
    values.push(updates.personalNote ?? null);
  }

  if ('startedAt' in updates) {
    fields.push('startedAt = ?');
    values.push(updates.startedAt ?? null);
  }

  if ('completedAt' in updates) {
    fields.push('completedAt = ?');
    values.push(updates.completedAt ?? null);
  }

  if (fields.length === 0) {
    return;
  }

  fields.push('updatedAt = CURRENT_TIMESTAMP');

  await db.runAsync(
    `UPDATE library_entries
     SET ${fields.join(', ')}
     WHERE id = ?`,
    ...values,
    libraryEntryId
  );
}

// DELETE: Remove Library entry

export async function deleteLibraryEntry(libraryEntryId: string) {
  const db = await getDatabase();

  await db.withTransactionAsync(async () => {
    const entry = await db.getFirstAsync<{ mediaId: string }>(
      'SELECT mediaId FROM library_entries WHERE id = ?',
      libraryEntryId
    );

    if (!entry) {
      return;
    }

    await db.runAsync(
      'DELETE FROM library_entries WHERE id = ?',
      libraryEntryId
    );

    // Remove a custom media record if it is no longer in the Library.
    // TMDB catalog records are preserved.

    await db.runAsync(
      `DELETE FROM media
       WHERE id = ?
       AND source = 'custom'
       AND NOT EXISTS (
         SELECT 1 FROM library_entries
         WHERE library_entries.mediaId = media.id
       )`,
      entry.mediaId
    );
  });
}
