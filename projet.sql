
-- Fichier : init.sql
-- Initialisation des bases de données et des comptes utilisateurs DataOps.

-- Création des bases de données si elles n'existent pas
CREATE DATABASE IF NOT EXISTS moovops_raw;
CREATE DATABASE IF NOT EXISTS moovops_clean;

-- Création des comptes dédiés au traitement et à la sauvegarde
CREATE USER IF NOT EXISTS 'moov_worker'@'%' IDENTIFIED BY 'yw5bCWD3f485rG';
CREATE USER IF NOT EXISTS 'moov_backup'@'%' IDENTIFIED BY 'kxm2A95rX8FP3v';

-- Attribution des droits de lecture et d'insertion au compte de traitement
GRANT SELECT, INSERT ON moovops_raw.* TO 'moov_worker'@'%';
GRANT SELECT, INSERT ON moovops_clean.* TO 'moov_worker'@'%';

-- Attribution des droits de lecture uniquement au compte de sauvegarde
GRANT SELECT ON moovops_raw.* TO 'moov_backup'@'%';
GRANT SELECT ON moovops_clean.* TO 'moov_backup'@'%';

USE moovops_raw;

CREATE TABLE IF NOT EXISTS raw_data_import (
    id INT AUTO_INCREMENT PRIMARY KEY,
    json_payload LONGTEXT NOT NULL,
    import_date DATETIME DEFAULT CURRENT_TIMESTAMP
);

USE moovops_clean;

-- Table contenant les informations statiques des stations
CREATE TABLE IF NOT EXISTS stations (
    id_station VARCHAR(100) PRIMARY KEY,
    nom VARCHAR(255) NOT NULL,
    latitude DECIMAL(10,7) NOT NULL,
    longitude DECIMAL(10,7) NOT NULL
);

-- Table contenant l'historique des disponibilités et de la météo
CREATE TABLE IF NOT EXISTS historique_dispo (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    id_station VARCHAR(100) NOT NULL,
    velos_dispo INT NOT NULL,
    temperature_actuelle DECIMAL(5,2) NOT NULL,
    date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_historique_station
        FOREIGN KEY (id_station)
        REFERENCES stations(id_station)
);