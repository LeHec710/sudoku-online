#!/bin/bash

echo "🚀 Démarrage du serveur Sudoku..."

# Aller dans le dossier serveur
cd server

# Installer les dépendances si nécessaire
if [ ! -d "node_modules" ]; then
    echo "📦 Installation des dépendances..."
    npm install
fi

# Démarrer le serveur
echo "🎯 Serveur démarré sur http://localhost:3001"
echo "📱 Accessible depuis l'IP locale pour les tests mobiles"
echo ""
echo "Pour tester :"
echo "1. Simulateur iOS : utilisera localhost:3001"
echo "2. Téléphone : assurez-vous d'être sur le même réseau WiFi"
echo ""

npm start