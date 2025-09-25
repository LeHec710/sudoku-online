import React from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import { GameOrchestrator } from '@/components/GameOrchestrator';
import { ThemedView } from '@/components/themed-view';

export default function HomeScreen() {
  return (
    <ThemedView style={styles.container}>
      <GameOrchestrator />
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
