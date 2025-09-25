#!/bin/bash

echo "🌐 Configuration réseau pour tests mobiles:"
echo ""

# Obtenir l'IP locale
LOCAL_IP=$(ipconfig getifaddr en0)
if [ -z "$LOCAL_IP" ]; then
    LOCAL_IP=$(ipconfig getifaddr en1)
fi

if [ -z "$LOCAL_IP" ]; then
    echo "❌ Impossible de trouver l'IP locale"
    echo "Vérifiez votre connexion WiFi"
else
    echo "📱 IP locale: $LOCAL_IP"
    echo "🔗 URL pour téléphone: http://$LOCAL_IP:3001"
    echo ""
    echo "Pour tester avec votre téléphone :"
    echo "1. Connectez votre téléphone au même réseau WiFi"
    echo "2. Modifiez SERVER_URL dans services/socketService.ts:"
    echo "   const SERVER_URL = 'http://$LOCAL_IP:3001';"
    echo "3. Redémarrez l'app Expo"
fi

echo ""
echo "🖥️  URL pour simulateur: http://localhost:3001"