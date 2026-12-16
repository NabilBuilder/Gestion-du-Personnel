# Sécurité et confidentialité

## Dépôt public

Ce dépôt est public. Tout fichier qui y est commité peut être consulté et copié par des tiers. Il ne doit donc contenir que du code et de la documentation non confidentiels.

## Interdictions

Ne jamais commiter :
- CIN, photos, CV, certificats, RIB, dossiers ou listes de candidats ;
- données réelles de sites ou d'employés ;
- exports SQL, sauvegardes, fichiers de stockage ou bases de données ;
- fichiers d'environnement, clés API, jetons OAuth, mots de passe ou secrets ;
- identifiants Google Drive ou fichiers d'authentification ;
- journaux, captures d'écran ou rapports contenant des données personnelles.

## Gestion des secrets

- Utiliser les variables d'environnement et le gestionnaire de secrets de l'hébergeur.
- Ne jamais coller un secret dans une conversation, un ticket ou un commit.
- Si un secret est exposé, le révoquer et le renouveler immédiatement ; supprimer le fichier du dernier commit ne suffit pas à effacer l'historique.
- Ne pas placer de secrets dans le code frontend.

## Données de test

Tous les tests et exemples doivent utiliser des données entièrement fictives. Ne pas utiliser de vrais documents de candidats, même temporairement.

## Signalement

Toute exposition accidentelle de données personnelles ou de secrets doit être traitée comme un incident : interrompre le partage, révoquer les secrets concernés, évaluer l'historique Git et supprimer les données exposées selon une procédure adaptée.
