
import { DarkTheme, Stack, ThemeProvider } from 'expo-router';
import { useEffect } from 'react';

import { initializeDatabase } from '@/database/database';

export default function RootLayout() {
  useEffect(() => {
    async function setupDatabase() {
      try {
        await initializeDatabase();
        console.log('Marquee database initialized successfully.');
      } catch (error) {
        console.error('Database initialization failed:', error);
      }
    }

    setupDatabase();
  }, []);

  return (
    <ThemeProvider value={DarkTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="tabs" />
        <Stack.Screen name="add" />
        <Stack.Screen name="title/[type]/[id]" />
      </Stack>
    </ThemeProvider>
  );
}
