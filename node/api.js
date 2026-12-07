
// ======================================================
// API.JS - COLLECTE DES DONNEES EXTERNES
// ======================================================

// URL de l'API CityBikes : réseau Villo de Bruxelles
const CITYBIKES_URL =
    'https://api.citybik.es/v2/networks/villo';

// URL de l'API Open-Meteo : météo de Bruxelles
const METEO_URL =
    'https://api.open-meteo.com/v1/forecast' +
    '?latitude=50.8503' +
    '&longitude=4.3517' +
    '&current_weather=true' +
    '&timezone=Europe/Brussels';

// Fonction permettant d'interroger une API
async function fetchJson(url) {
    const response = await fetch(url, {
        signal: AbortSignal.timeout(30000)
    });

    // Vérification du statut HTTP
    if (!response.ok) {
        throw new Error(
            `Erreur HTTP ${response.status} : ${url}`
        );
    }

    // Conversion de la réponse en JSON
    return await response.json();
}

// Collecte simultanée des données vélos et météo
async function collectData() {
    console.log('Collecte des données auprès des API...');

    // Appel simultané des deux API
    const [citybikesData, meteoData] = await Promise.all([
        fetchJson(CITYBIKES_URL),
        fetchJson(METEO_URL)
    ]);

    // Vérification de la présence des données
    if (!citybikesData.network ||
        !Array.isArray(citybikesData.network.stations)) {
        throw new Error('Réponse CityBikes invalide.');
    }

    if (!meteoData.current_weather ||
        meteoData.current_weather.temperature === undefined) {
        throw new Error('Réponse Open-Meteo invalide.');
    }

    console.log(
        `Stations récupérées : ${citybikesData.network.stations.length}`
    );

    console.log(
        `Température actuelle : ${meteoData.current_weather.temperature} °C`
    );

    // Retour des données collectées
    return {
        citybikes: citybikesData,
        meteo: meteoData
    };
}

// Exportation de la fonction de collecte
module.exports = {
    collectData
};
