import { getTrendingMovies } from './tmdb';

async function testTMDB() {
  try {
    const response = await getTrendingMovies();

    console.log('TMDB connection successful!');
    console.log('Total results:', response.total_results);
    console.log(
      'First movie:',
      response.results[0]?.title
    );
  } catch (error) {
    console.error('TMDB connection failed:', error);
  }
}

testTMDB();