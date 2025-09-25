# 🎯 Sudoku Multijoueur

Une application de Sudoku en ligne permettant de jouer seul ou avec des amis en temps réel via WebSockets.

## ✨ Fonctionnalités

- 🎮 **Jeu Solo** : Grilles générées aléatoirement avec validation en temps réel
- 🌐 **Multijoueur** : Créez ou rejoignez des salles avec vos amis
- 🔄 **Synchronisation temps réel** : Voir les mouvements des autres joueurs instantanément
- 📱 **Cross-platform** : Compatible iOS, Android et Web
- 🏆 **Validation automatique** : Vérification des règles Sudoku en temps réel

## 🚀 Installation et démarrage

### 1. Installation des dépendances
```bash
npm install
```

### 2. Démarrage du serveur WebSocket
```bash
# Option 1: Script automatique
./start-server.sh

# Option 2: Manuel
cd server
npm install
npm start
```

Le serveur démarrera sur `http://localhost:3001`

### 3. Démarrage de l'application
```bash
# Dans un nouveau terminal
npx expo start
```

## 📱 Test multijoueur

### Sur simulateur iOS + simulateur iOS
1. Démarrez le serveur : `./start-server.sh`
2. Lancez l'app : `npx expo start`
3. Ouvrez sur simulateur iOS
4. Ouvrez un second simulateur iOS
5. Sur le premier : "Créer une salle"
6. Sur le second : "Rejoindre une salle" avec le code affiché

### Sur téléphone + simulateur
1. Obtenez votre IP locale : `./get-ip.sh`
2. Modifiez `services/socketService.ts` :
   ```typescript
   const SERVER_URL = 'http://VOTRE_IP_LOCALE:3001';
   ```
3. Démarrez le serveur : `./start-server.sh`
4. Lancez l'app : `npx expo start`
5. Connectez votre téléphone (QR code ou tunnel)
6. Testez la création/join de salles

## 🎮 Comment jouer

### Mode Solo
1. Sélectionnez "Jeu Solo"
2. Cliquez sur une case vide
3. Choisissez un nombre (1-9)
4. Les règles Sudoku sont validées automatiquement

### Mode Multijoueur
1. **Créer une salle** :
   - Entrez votre nom
   - Partagez le code de salle généré
2. **Rejoindre une salle** :
   - Entrez votre nom
   - Saisissez le code de salle
3. Jouez ensemble en temps réel !

## 🔧 Architecture technique

```
/app                    # Écrans React Native (Expo Router)
/components            # Composants React
  ├── GameOrchestrator.tsx    # Gestionnaire d'états global
  ├── GameMenu.tsx           # Menu principal
  ├── SudokuGame.tsx         # Jeu solo
  └── MultiplayerSudokuGame.tsx # Jeu multijoueur
/services              # Services
  └── socketService.ts       # Client WebSocket
/utils                 # Utilitaires
  └── sudoku.ts             # Génération et validation Sudoku
/server               # Serveur Node.js
  └── server.js            # Serveur WebSocket avec Socket.IO
```

## 🛠️ Technologies utilisées

- **Frontend** : React Native + Expo
- **Backend** : Node.js + Express + Socket.IO
- **WebSockets** : Socket.IO pour la synchronisation temps réel
- **Algorithmes** : Génération et résolution de grilles Sudoku

## 🐛 Résolution de problèmes

### Le serveur ne démarre pas
- Vérifiez que Node.js est installé
- Vérifiez que le port 3001 est libre
- Exécutez `cd server && npm install`

### Connexion WebSocket échoue
- Vérifiez que le serveur est démarré
- Pour tests mobiles, utilisez l'IP locale (pas localhost)
- Vérifiez que appareil et serveur sont sur le même réseau

### Grille ne se synchronise pas
- Vérifiez la connexion réseau
- Regardez les logs dans Metro/Expo
- Redémarrez le serveur et l'application

## 🎯 Prochaines étapes

- [ ] Persistance des parties en base de données
- [ ] Système de score et classement
- [ ] Plusieurs niveaux de difficulté
- [ ] Chat intégré dans les salles
- [ ] Modes de jeu compétitifs (vitesse)
- [ ] Authentification utilisateur

---

Amusez-vous bien ! 🎉