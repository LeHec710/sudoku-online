import React, { useState } from 'react';
import { Alert, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ThemedView } from './themed-view';

interface MenuProps {
  onCreateRoom: (playerName: string) => void;
  onJoinRoom: (roomCode: string, playerName: string) => void;
  onPlaySolo?: () => void;
}

export const GameMenu: React.FC<MenuProps> = ({ onCreateRoom, onJoinRoom, onPlaySolo }) => {
  const [playerName, setPlayerName] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [mode, setMode] = useState<'menu' | 'create' | 'join'>('menu');

  const handleCreateRoom = () => {
    if (!playerName.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer votre nom');
      return;
    }
    onCreateRoom(playerName.trim());
  };

  const handleJoinRoom = () => {
    if (!playerName.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer votre nom');
      return;
    }
    if (!roomCode.trim()) {
      Alert.alert('Erreur', 'Veuillez entrer le code de la salle');
      return;
    }
    onJoinRoom(roomCode.trim().toUpperCase(), playerName.trim());
  };

  const renderMainMenu = () => (
    <View style={styles.container}>
      <Text style={styles.title}>Sudoku Multijoueur</Text>
      <Text style={styles.subtitle}>Jouez au sudoku avec vos amis !</Text>
      
      <View style={styles.menuButtons}>
        <TouchableOpacity 
          style={styles.menuButton}
          onPress={() => onPlaySolo?.()}
        >
          <Text style={styles.menuButtonText}>🎮 Jeu Solo</Text>
          <Text style={styles.menuButtonSubtext}>Jouer seul(e) contre l'ordinateur</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuButton}
          onPress={() => setMode('create')}
        >
          <Text style={styles.menuButtonText}>🎯 Créer une salle</Text>
          <Text style={styles.menuButtonSubtext}>Lancez une nouvelle partie</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.menuButton}
          onPress={() => setMode('join')}
        >
          <Text style={styles.menuButtonText}>🚪 Rejoindre une salle</Text>
          <Text style={styles.menuButtonSubtext}>Entrez un code de salle</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderCreateRoom = () => (
    <View style={styles.container}>
      <Text style={styles.title}>Créer une salle</Text>
      
      <View style={styles.formContainer}>
        <Text style={styles.label}>Votre nom :</Text>
        <TextInput
          style={styles.input}
          value={playerName}
          onChangeText={setPlayerName}
          placeholder="Entrez votre nom"
          maxLength={20}
          autoCapitalize="words"
        />

        <TouchableOpacity 
          style={styles.actionButton}
          onPress={handleCreateRoom}
        >
          <Text style={styles.actionButtonText}>Créer la salle</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => setMode('menu')}
        >
          <Text style={styles.backButtonText}>← Retour</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const renderJoinRoom = () => (
    <View style={styles.container}>
      <Text style={styles.title}>Rejoindre une salle</Text>
      
      <View style={styles.formContainer}>
        <Text style={styles.label}>Votre nom :</Text>
        <TextInput
          style={styles.input}
          value={playerName}
          onChangeText={setPlayerName}
          placeholder="Entrez votre nom"
          maxLength={20}
          autoCapitalize="words"
        />

        <Text style={styles.label}>Code de la salle :</Text>
        <TextInput
          style={styles.input}
          value={roomCode}
          onChangeText={(text) => setRoomCode(text.toUpperCase())}
          placeholder="Ex: ABC123"
          maxLength={6}
          autoCapitalize="characters"
          autoCorrect={false}
        />

        <TouchableOpacity 
          style={styles.actionButton}
          onPress={handleJoinRoom}
        >
          <Text style={styles.actionButtonText}>Rejoindre</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.backButton}
          onPress={() => setMode('menu')}
        >
          <Text style={styles.backButtonText}>← Retour</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <ThemedView style={styles.wrapper}>
      {mode === 'menu' && renderMainMenu()}
      {mode === 'create' && renderCreateRoom()}
      {mode === 'join' && renderJoinRoom()}
    </ThemedView>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    flex: 1,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
    textAlign: 'center',
  },
  subtitle: {
    fontSize: 18,
    color: '#666',
    marginBottom: 40,
    textAlign: 'center',
  },
  menuButtons: {
    width: '100%',
    maxWidth: 300,
    gap: 20,
  },
  menuButton: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    borderWidth: 2,
    borderColor: '#2196f3',
  },
  menuButtonText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2196f3',
    marginBottom: 5,
  },
  menuButtonSubtext: {
    fontSize: 14,
    color: '#666',
  },
  formContainer: {
    width: '100%',
    maxWidth: 300,
    gap: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: -15,
  },
  input: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    fontSize: 16,
    textAlign: 'center',
  },
  actionButton: {
    backgroundColor: '#2196f3',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
  },
  actionButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
  },
  backButton: {
    alignItems: 'center',
    marginTop: 20,
  },
  backButtonText: {
    fontSize: 16,
    color: '#2196f3',
    fontWeight: '600',
  },
});