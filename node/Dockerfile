# Image de base Node.js 18
FROM node:18

# Définition du répertoire de travail
WORKDIR /node

# Copie du fichier de dépendances
COPY package*.json ./

# Installation des dépendances
RUN npm install

# Copie des fichiers du dossier node
COPY . .

# Lancement du pipeline
CMD ["node", "pipeline.js"]