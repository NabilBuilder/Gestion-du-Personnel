# Roadmap — Gestion du Personnel

Ce document distingue les éléments déjà réalisés dans le projet Floot des travaux restant à effectuer. Il ne signifie pas que les fonctionnalités listées comme « réalisées » ont été re-testées dans cette session.

## État connu du projet Floot

### Réalisé précédemment et vérifié à l'époque
- Écran initial de sélection Gardiennage / Nettoyage.
- Cloisonnement des candidats, sites, statistiques, paramètres et écrans selon l'espace actif.
- Retour à l'écran de sélection avec « Changer d'espace ».
- Logos distincts existants pour les deux espaces et icônes PWA associées.
- Préparation d'un PDF multi-pages à partir d'images et de PDF.
- Prévisualisation des pages, suppression, réorganisation et rotation des images.
- Limite de 15 MB sur les fichiers et le PDF final.
- Envoi du PDF au dossier candidat via l'endpoint documentaire existant.

### Vérifications précédentes
- Typecheck propre.
- 4 tests automatisés réussis.
- Checkpoints Floot précédemment enregistrés :
  - `0ce3c707-1cd4-4878-8a82-47b3546ffc5f`
  - `8236652d-699f-4568-ada4-7f148fff744f`

Ces résultats sont historiques et devront être relancés après reprise des accès Floot.

## Travaux restant à faire

### Priorité 1 — Sécuriser et fiabiliser les dossiers
- Reprendre la lecture complète du code actuel et des schémas d'endpoints.
- Vérifier côté serveur le cloisonnement par espace et les droits de chaque responsable de site.
- Finaliser le cycle de suppression avec approbation administrateur et rétention de 30 jours.
- Vérifier la détection des doublons CIN et les transitions de statut.
- Vérifier que les journaux ne contiennent ni images ni données personnelles.

### Priorité 2 — Numérisation mobile
- Tester le flux de capture sur Android et ordinateur.
- Ajouter le recadrage et la correction de perspective.
- Ajouter la réduction des ombres.
- Étudier l'OCR local, avec validation obligatoire avant d'enregistrer les champs reconnus.

### Priorité 3 — Synchronisation hors ligne
- Mettre en place une file IndexedDB pour les PDF en attente.
- Conserver les fichiers en cas d'échec ou de perte de réseau.
- Reprendre les envois à l'ouverture de l'application et au retour du réseau.
- Ajouter un identifiant d'envoi idempotent pour prévenir les doublons.
- Ne supprimer la copie locale qu'après confirmation du serveur.

### Priorité 4 — Google Drive
- Relire les endpoints d'autorisation, de callback et d'envoi.
- Confirmer la structure de dossiers avec l'administrateur avant toute création réelle.
- Utiliser des identifiants internes plutôt que des CIN dans les noms de dossiers.
- Vérifier les sauvegardes quotidiennes et la restauration.

### Priorité 5 — Finalisation
- Vérifier les badges et la réimpression avec le même numéro.
- Tester les deux espaces séparément avec des données fictives.
- Tester les rôles administrateur et responsable de site.
- Relancer typecheck et tests automatisés.
- Vérifier la PWA sur Android et ordinateur.
- Ne publier qu'après demande explicite.

## Règles de reprise

1. Le projet Floot existant reste la source fonctionnelle de référence.
2. GitHub conserve le code source et son historique, pas les dossiers candidats.
3. Comparer les fichiers avant chaque transfert dans un sens ou dans l'autre.
4. Ne jamais écraser une version plus récente sans examen du diff.
5. Utiliser une branche de travail et des commits explicites pour les changements.
6. Tester chaque lot avant de le considérer terminé.
7. Ne jamais publier ou connecter un stockage réel sans accord explicite.
