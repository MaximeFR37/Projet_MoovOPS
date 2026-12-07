
const mysql = require('mysql2/promise');

// Configuration de la connexion au serveur MySQL
const dbConfig = {
    host: process.env.DB_HOST || 'mysql-db',
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || 'moov_worker',
    password: process.env.DB_PASSWORD,
    database: 'moovops_clean',

    // Gestion des connexions simultanées
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0
};

// Création du pool de connexions MySQL
const pool = mysql.createPool(dbConfig);

// Vérification de la connexion à MySQL
async function testConnection() {
    const connection = await pool.getConnection();

    try {
        console.log('Connexion à MySQL réussie !');
        console.log('Base de données : moovops_clean');
    } finally {
        connection.release();
    }
}

// Exportation des fonctions et du pool
module.exports = {
    pool,
    testConnection
};
