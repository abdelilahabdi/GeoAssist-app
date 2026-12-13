# Données de démonstration

Depuis `backend`, lancez `npm run seed` avec MongoDB démarré et `SEED_PASSWORD` renseigné dans `.env`. Les nouveaux comptes utilisent ce mot de passe. La base par défaut est `geoassist` sur `127.0.0.1:27017`. Pour choisir une base distincte, renseignez `MONGODB_SEED_URI`.

Sur une base neuve, la commande crée 2 clients, 3 techniciens, 3 secteurs, 7 sites et 11 interventions. Une nouvelle exécution conserve les données en place.

| Démonstration | Parcours sur la base neuve |
| --- | --- |
| Recherche d’Amine | Connectez-vous avec `amine@example.com`, activez sa disponibilité et enregistrez le point de longitude **-7.6310** et de latitude **33.5860**. À **0,5 km**, 2 interventions sont proposées. À **5 km**, 6 sont dans le rayon et les 5 plus proches sont affichées. |
| Statistiques de Meryem | Avec `meryem@example.com`, choisissez du **1 au 7 décembre 2026 inclus**. Pour **Maârif (MAA)**, les durées de 30 et 90 minutes et la demande ouverte donnent **3 interventions, 2 terminées, 60 minutes**. |
| Contrôle avec Salma | Avec `salma@example.com`, la même période et le même secteur donnent **2 interventions, 1 terminée, 15 minutes**. |
