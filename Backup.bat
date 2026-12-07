@echo off
:: Sauvegarde des bases MySQL du projet DataOps
:: Se placer dans le dossier du script
cd /d "%~dp0"
:: Charger les identifiants du fichier .env (ligne NOM=valeur -> variable %NOM%)
for /f "usebackq eol=# tokens=1,* delims==" %%A in (".env") do set "%%A=%%B"
:: Creer le dossier backups s'il n'existe pas
if not exist backups mkdir backups
:: Date et heure au format AAAAMMJJ_HHMMSS
set "horodatage=%date:~-4%%date:~-7,2%%date:~-10,2%_%time:~0,2%%time:~3,2%%time:~6,2%"
set "horodatage=%horodatage: =0%"

:: Chemin du fichier de sauvegarde (sans extension)
set "fichier=backups\Sauvegarde_du_%horodatage%"
echo Sauvegarde en cours...

:: Exporter les bases MySQL dans un fichier .sql
docker exec -e MYSQL_PWD="%DB_PASSWORD_BACKUP%" dataops_mysql mysqldump -u "%DB_USER_BACKUP%" --no-tablespaces --skip-lock-tables --single-transaction --databases moovops_raw moovops_clean > "%fichier%.sql"

:: En cas d'erreur : message, suppression du fichier incomplet, arret du script
if errorlevel 1 (
    echo ERREUR : la sauvegarde a echoue.
    del "%fichier%.sql"
    pause
    exit /b 1
)
:: Compresser le .sql en .zip puis supprimer le .sql uniquement si la compression réussit
tar -a -c -f "%fichier%.zip" -C backups "Sauvegarde_du_%horodatage%.sql" && del "%fichier%.sql"
:: Supprimer les .zip de plus de 3 jours
forfiles /p backups /m *.zip /d -3 /c "cmd /c del @path" 2>nul
echo Sauvegarde terminee !
:: Attendre une touche avant de fermer
pause 
