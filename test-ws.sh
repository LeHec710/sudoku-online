#!/bin/bash

echo "🧪 Test de connectivité WebSocket"
echo "Connexion à ws://localhost:3001..."

# Test avec netcat si disponible
if command -v nc > /dev/null; then
    echo "Test connexion TCP au port 3001..."
    nc -z localhost 3001 && echo "✅ Port 3001 accessible" || echo "❌ Port 3001 non accessible"
else
    echo "netcat non disponible, utilisation de curl..."
    curl -I http://localhost:3001 2>/dev/null && echo "✅ Serveur HTTP accessible" || echo "❌ Serveur non accessible"
fi

echo ""
echo "Vérifiez les logs du serveur pour voir les connexions WebSocket."