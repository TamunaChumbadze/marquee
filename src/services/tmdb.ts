
const TMDB_BASE_URL = 'https://api.themoviedb.org/3';

// Basic media types

export interface TMDBMedia {
  id: number;
  title?: string;
  name?: string;
  original_title?: string;
  original_name?: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date?: string;
  first_air_date?: string;
  vote_average: number;
  vote_count: number;
  genre_ids: number[];
  media_type?: 'movie' | 'tv';
}

export interface TMDBResponse<T> {
  page: number;
  results: T[];
  total_pages: number;
  total_results: number;
}

// Genres

export interface TMDBGenre {
  id: number;
  name: string;
}

// Cast and crew

export interface TMDBCastMember {
  id: number;
  name: string;
  character: string;
  profile_path: string | null;
  order: number;
}

export interface TMDBCrewMember {
  id: number;
  name: string;
  job: string;
  department: string;
  profile_path: string | null;
}

export interface TMDBCredits {
  id: number;
  cast: TMDBCastMember[];
  crew: TMDBCrewMember[];
}

// Movie details

export interface TMDBMovieDetails {
  id: number;
  title: string;
  original_title: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  release_date: string;
  runtime: number | null;
  genres: TMDBGenre[];
  vote_average: number;
  vote_count: number;
  status: string;
  tagline: string;
  credits?: TMDBCredits;
}

// Series details

export interface TMDBSeason {
  id: number;
  name: string;
  overview: string;
  poster_path: string | null;
  season_number: number;
  episode_count: number;
  air_date: string | null;
}

export interface TMDBSeriesDetails {
  id: number;
  name: string;
  original_name: string;
  overview: string;
  poster_path: string | null;
  backdrop_path: string | null;
  first_air_date: string;
  last_air_date: string;
  number_of_seasons: number;
  number_of_episodes: number;
  episode_run_time: number[];
  genres: TMDBGenre[];
  vote_average: number;
  vote_count: number;
  status: string;
  tagline: string;
  seasons: TMDBSeason[];
  credits?: TMDBCredits;
}

// Episode details

export interface TMDBEpisode {
  id: number;
  name: string;
  overview: string;
  episode_number: number;
  season_number: number;
  air_date: string | null;
  still_path: string | null;
  runtime: number | null;
  vote_average: number;
}

export interface TMDBSeasonDetails {
  id: number;
  name: string;
  overview: string;
  season_number: number;
  air_date: string | null;
  poster_path: string | null;
  episodes: TMDBEpisode[];
}

// Access token

const getAccessToken = (): string => {
  const token = process.env.EXPO_PUBLIC_TMDB_ACCESS_TOKEN;

  if (!token) {
    throw new Error(
      'TMDB Access Token is missing. Check your .env file.'
    );
  }

  return token;
};

// Generic API request

async function tmdbRequest<T>(
  endpoint: string
): Promise<T> {
  const response = await fetch(
    `${TMDB_BASE_URL}${endpoint}`,
    {
      method: 'GET',
      headers: {
        accept: 'application/json',
        Authorization: `Bearer ${getAccessToken()}`,
      },
    }
  );

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `TMDB API Error (${response.status}): ${errorText}`
    );
  }

  return response.json() as Promise<T>;
}

// Trending movies

export function getTrendingMovies() {
  return tmdbRequest<TMDBResponse<TMDBMedia>>(
    '/trending/movie/week?language=en-US'
  );
}

// Trending series

export function getTrendingSeries() {
  return tmdbRequest<TMDBResponse<TMDBMedia>>(
    '/trending/tv/week?language=en-US'
  );
}

// Movies currently in theaters

export function getNowPlayingMovies() {
  return tmdbRequest<TMDBResponse<TMDBMedia>>(
    '/movie/now_playing?language=en-US&page=1'
  );
}

// Upcoming movies

export function getUpcomingMovies() {
  return tmdbRequest<TMDBResponse<TMDBMedia>>(
    '/movie/upcoming?language=en-US&page=1'
  );
}

// Search movies and series

export function searchMedia(query: string) {
  return tmdbRequest<TMDBResponse<TMDBMedia>>(
    `/search/multi?query=${encodeURIComponent(query)}&language=en-US&page=1&include_adult=false`
  );
}

// Get movie genres

export function getMovieGenres() {
  return tmdbRequest<{
    genres: TMDBGenre[];
  }>('/genre/movie/list?language=en-US');
}

// Get series genres

export function getSeriesGenres() {
  return tmdbRequest<{
    genres: TMDBGenre[];
  }>('/genre/tv/list?language=en-US');
}

// Get complete movie details

export function getMovieDetails(id: number) {
  return tmdbRequest<TMDBMovieDetails>(
    `/movie/${id}?language=en-US&append_to_response=credits`
  );
}

// Get complete series details

export function getSeriesDetails(id: number) {
  return tmdbRequest<TMDBSeriesDetails>(
    `/tv/${id}?language=en-US&append_to_response=credits`
  );
}

// Get episodes of a specific season

export function getSeasonDetails(
  seriesId: number,
  seasonNumber: number
) {
  return tmdbRequest<TMDBSeasonDetails>(
    `/tv/${seriesId}/season/${seasonNumber}?language=en-US`
  );
}
