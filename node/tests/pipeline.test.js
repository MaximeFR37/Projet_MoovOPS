
jest.mock('node-cron', () => ({
    schedule: jest.fn()
}));

jest.mock('../database', () => ({
    pool: {
        execute: jest.fn(),
        end: jest.fn()
    },
    testConnection: jest.fn()
}));

jest.mock('../api', () => ({
    collectData: jest.fn()
}));

const { runPipeline } = require('../pipeline');

const { pool, testConnection } = require('../database');
const { collectData } = require('../api');

describe('Tests du pipeline MoovOPS', () => {

    beforeEach(() => {
        jest.clearAllMocks();

        testConnection.mockResolvedValue(true);
        pool.execute.mockResolvedValue([{}]);
    });

    test('Le pipeline collecte et enregistre correctement les données', async () => {

        collectData.mockResolvedValue({
            citybikes: {
                network: {
                    stations: [
                        {
                            id: 'station-1',
                            name: 'Station Centre',
                            latitude: 49.119,
                            longitude: 6.176,
                            free_bikes: 5
                        }
                    ]
                }
            },
            meteo: {
                current_weather: {
                    time: '2026-12-05T14:00',
                    temperature: 12.5
                }
            }
        });

        await runPipeline();

        expect(testConnection).toHaveBeenCalledTimes(1);
        expect(collectData).toHaveBeenCalledTimes(1);

        // Une insertion brute, une insertion station,
        // une insertion historique.
        expect(pool.execute).toHaveBeenCalledTimes(3);

    });

    test('Le pipeline ignore les stations avec des données incomplètes', async () => {

        collectData.mockResolvedValue({
            citybikes: {
                network: {
                    stations: [
                        {
                            id: 'station-1',
                            name: 'Station Centre',
                            latitude: 49.119,
                            longitude: 6.176,
                            free_bikes: 5
                        },
                        {
                            id: 'station-2',
                            name: 'Station Incomplète',
                            latitude: 49.120,
                            longitude: 6.177
                        }
                    ]
                }
            },
            meteo: {
                current_weather: {
                    time: '2026-12-05T14:00',
                    temperature: 12.5
                }
            }
        });

        await runPipeline();

        // L'insertion brute et les deux insertions
        // de la station valide sont exécutées.
        expect(pool.execute).toHaveBeenCalledTimes(3);

        const requetes = pool.execute.mock.calls.map(call => call[0]);

        expect(
            requetes.some(sql => sql.includes('moovops_clean.stations'))
        ).toBe(true);
    });

    test('Le pipeline détecte une température invalide', async () => {

        collectData.mockResolvedValue({
            citybikes: {
                network: {
                    stations: [
                        {
                            id: 'station-1',
                            name: 'Station Centre',
                            latitude: 49.119,
                            longitude: 6.176,
                            free_bikes: 5
                        }
                    ]
                }
            },
            meteo: {
                current_weather: {
                    time: '2026-12-05T14:00',
                    temperature: 'invalide'
                }
            }
        });

        const consoleError = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        await runPipeline();

        expect(consoleError).toHaveBeenCalledWith(
            'Erreur pendant la collecte :',
            'Température météo invalide.'
        );

        // Seule l'insertion brute a été effectuée.
        expect(pool.execute).toHaveBeenCalledTimes(1);

        consoleError.mockRestore();
    });

    test('Le pipeline intercepte une erreur de connexion MySQL', async () => {

        testConnection.mockRejectedValue(
            new Error('Connexion MySQL impossible')
        );

        const consoleError = jest
            .spyOn(console, 'error')
            .mockImplementation(() => {});

        await runPipeline();

        expect(collectData).not.toHaveBeenCalled();
        expect(pool.execute).not.toHaveBeenCalled();

        expect(consoleError).toHaveBeenCalledWith(
            'Erreur pendant la collecte :',
            'Connexion MySQL impossible'
        );

        consoleError.mockRestore();
    });

});
