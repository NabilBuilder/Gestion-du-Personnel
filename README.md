# Gestion du Personnel

Application légère de gestion et d'archivage des dossiers de candidats pour Gardnet Services.

## Espaces métier

L'application démarre par un choix entre deux espaces strictement séparés :

- **Gardiennage** : dossiers et documents propres aux agents de sécurité.
- **Nettoyage** : dossiers et documents propres aux agents de nettoyage.

Les candidats, documents, sites, paramètres et indicateurs restent cloisonnés par espace.

## Périmètre fonctionnel

- Numérisation de documents depuis un téléphone ou un ordinateur.
- Assemblage de plusieurs pages en PDF et rattachement au dossier du candidat.
- Classement par espace, site et candidat.
- Accès administrateur et accès limité aux responsables de site.
- Validation des dossiers, suivi des documents manquants et journal d'audit.
- Stockage documentaire prévu sur Google Drive.
- Application web progressive (PWA), légère et adaptée au mobile.

## Règles de sécurité du dépôt

Ce dépôt contient uniquement le code source et la documentation technique non sensible.

Ne jamais y ajouter :
- des dossiers de candidats, CIN, photos, certificats ou autres documents personnels ;
- des exports de base de données ou des sauvegardes contenant des données réelles ;
- des fichiers `.env`, jetons, mots de passe, clés OAuth ou identifiants Google Drive ;
- des secrets, journaux ou captures contenant des informations privées.

Les données des candidats et les documents doivent rester dans le stockage applicatif prévu, séparés du dépôt Git.

## Organisation du travail

Le projet Floot existant reste la référence de l'application. GitHub sert à conserver le code source, son historique et les changements contrôlés. Toute reprise ou synchronisation doit comparer les versions et vérifier les fichiers avant intégration ; aucune synchronisation automatique n'est présumée.

Aucun déploiement en production n'est effectué sans demande explicite.


## Code source import

The original Floot source is being copied into `src/` while preserving the original relative paths. This is an incremental source backup, not yet a standalone build.

- Floot remains the functional source of truth.
- Some files and Floot-provided runtime services still need to be inventoried before the repository can run independently.
- No candidate records, identity documents, photos, database exports, credentials, OAuth tokens, or environment secrets belong in this repository.
- See [the roadmap](docs/ROADMAP.md) for the imported-file scope and remaining work.

Do not deploy this repository as a production application until the missing runtime configuration and integrations have been reviewed and tested.
