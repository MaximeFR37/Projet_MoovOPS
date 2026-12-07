
const cron = require('node-cron');

const { pool, testConnection } = require('./database');
const { collectData } = require('./api');

let isRunning = false;

// ======================================================
// FONCTION PRINCIPALE DU PIPELINE
// ======================================================

async function runPipeline() {

    if (isRunning) {
        console.log('Une collecte est déjà en cours.');
        return;
    }

    isRunning = true;

    try {
        console.log('');
        console.log('======================================');
        console.log('       PIPELINE DATAOPS MOOVOPS');
        console.log('======================================');

        // 1. Vérification de la connexion MySQL
        await testConnection();

        // 2. Collecte des données
        const data = await collectData();

        const stations = data.citybikes.network.stations;
        const meteo = data.meteo.current_weather;

        // 3. Enregistrement des données brutes
        const rawPayload = {
            collecte_date: new Date().toISOString(),
            citybikes: data.citybikes,
            meteo: data.meteo
        };

        await pool.execute(
            `INSERT INTO moovops_raw.raw_data_import
             (json_payload)
             VALUES (?)`,
            [JSON.stringify(rawPayload)]
        );

        console.log('Données brutes enregistrées.');

        // 4. Préparation de la date
        const dateCollecte =
            meteo.time.replace('T', ' ') + ':00';

        const temperature = Number(meteo.temperature);

        if (!Number.isFinite(temperature)) {
            throw new Error('Température météo invalide.');
        }

        // 5. Traitement des stations
        let nombreStations = 0;
        let nombreHistoriques = 0;

        for (const station of stations) {

            if (
                !station.id ||
                !station.name ||
                station.latitude === undefined ||
                station.longitude === undefined ||
                station.free_bikes === undefined ||
                station.free_bikes === null
            ) {
                console.log('Station ignorée : données incomplètes.');
                continue;
            }

            const latitude = Number(station.latitude);
            const longitude = Number(station.longitude);
            const velosDisponibles = Number(station.free_bikes);

            if (
                !Number.isFinite(latitude) ||
                !Number.isFinite(longitude) ||
                !Number.isInteger(velosDisponibles) ||
                velosDisponibles < 0
            ) {
                console.log('Station ignorée : données invalides.');
                continue;
            }

            const idStation = String(station.id);

            // 6. Insertion de la station
            await pool.execute(
                `INSERT IGNORE INTO moovops_clean.stations
                 (id_station, nom, latitude, longitude)
                 VALUES (?, ?, ?, ?)`,
                [
                    idStation,
                    station.name,
                    latitude,
                    longitude
                ]
            );

            nombreStations++;

            // 7. Insertion de l'historique
            await pool.execute(
                `INSERT INTO moovops_clean.historique_dispo
                 (id_station, velos_dispo,
                  temperature_actuelle, date)
                 VALUES (?, ?, ?, ?)`,
                [
                    idStation,
                    velosDisponibles,
                    temperature,
                    dateCollecte
                ]
            );

            nombreHistoriques++;
        }

        console.log('--------------------------------------');
        console.log('Collecte terminée avec succès !');
        console.log(`Stations traitées : ${nombreStations}`);
        console.log(`Historique ajouté : ${nombreHistoriques}`);
        console.log(`Température : ${temperature} °C`);
        console.log(`Date : ${dateCollecte}`);
        console.log('--------------------------------------');

    } catch (error) {

        console.error(
            'Erreur pendant la collecte :',
            error.message
        );

    } finally {
        isRunning = false;
    }
}

// ======================================================
// DEMARRAGE DU PIPELINE
// ======================================================

async function startPipeline() {

    try {
        await testConnection();

        await runPipeline();

        cron.schedule(
            '*/10 * * * *',
            () => {
                runPipeline();
            },
            {
                timezone: 'Europe/Brussels'
            }
        );

        console.log(
            'Planification activée : collecte toutes les 10 minutes.'
        );

    } catch (error) {
        console.error(
            'Impossible de démarrer le pipeline :',
            error.message
        );

        process.exitCode = 1;
    }
}

// ======================================================
// ARRET PROPRE DU CONTENEUR
// ======================================================

async function shutdown() {
    console.log('Arrêt du pipeline...');

    await pool.end();

    process.exit(0);
}

// ======================================================
// EXPORTATION POUR LES TESTS
// ======================================================

module.exports = {
    runPipeline,
    startPipeline,
    shutdown
};

// ======================================================
// LANCEMENT DE L'APPLICATION
// ======================================================

if (require.main === module) {

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

    startPipeline();
}
