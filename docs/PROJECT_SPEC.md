# Spécification fonctionnelle — Gestion du Personnel

## 1. Principe général

L'application sert exclusivement à numériser, constituer, classer et consulter les dossiers des candidats. Elle n'est pas un logiciel général de gestion RH.

Au premier écran, l'utilisateur choisit un espace :
- Gardiennage
- Nettoyage

Le choix d'espace est obligatoire à chaque nouvelle session. Les deux espaces sont séparés pour les candidats, documents, sites, paramètres, listes et statistiques. Aucun document ou candidat ne doit apparaître dans l'autre espace.

## 2. Rôles et accès

### Administrateur
- Accès complet aux deux espaces.
- Peut créer, consulter, modifier et valider les dossiers.
- Seul l'administrateur peut autoriser la suppression définitive.
- La suppression suit une période de rétention de 30 jours.

### Responsable de site
- Accès limité au site qui lui est attribué.
- Peut ajouter et mettre à jour les dossiers de son site.
- Ne peut pas supprimer définitivement les dossiers.
- Son compte peut être désactivé ou remplacé sans déplacer ni supprimer l'archive permanente du site.

Il n'y a pas de compte candidat. L'application est destinée à un administrateur unique et aux responsables de site autorisés.

## 3. États d'un dossier

- Nouveau
- Complet
- Incomplet
- Validé
- Refusé

L'application signale les pièces manquantes, expirées ou proches de leur échéance et détecte les doublons de CIN.

## 4. Documents — Gardiennage uniquement

La liste suivante est la liste de référence. Ne pas la modifier sans validation explicite.

| Document | Nombre | Condition |
|---|---:|---|
| Copie CIN certifiée conforme | 6 | Obligatoire |
| Photos récentes | 6 | Obligatoire |
| CV | 2 | Obligatoire |
| Certificat médical | 1 | Obligatoire |
| Certificat de scolarité | 1 | Obligatoire |
| Fiche anthropométrique | 1 | Obligatoire |
| Carte CNSS | 1 | Si disponible |
| RIB Barid Bank | 1 | Obligatoire |
| Demande d'emploi légalisée | 2 | Obligatoire |
| Engagement sans diplôme ANAPEC | 2 | Si absence de diplôme ANAPEC |
| Déclaration sur l’honneur ANAPEC | 2 | Si éligible ANAPEC |
| Diplôme / Baccalauréat certifié conforme | 4 | Si éligible ANAPEC |
| Engagement retraité civil | 1 | Si retraité civil |
| Engagement retraité militaire | 1 | Si retraité militaire |

## 5. Documents — Nettoyage

Aucune liste documentaire définitive n'est fournie pour Nettoyage à ce stade. Ne pas y ajouter les documents ANAPEC, les engagements de retraités, ni les documents spécifiques à Gardiennage par défaut. La configuration Nettoyage doit rester indépendante.

## 6. Numérisation et PDF

- Accepter les images et les PDF jusqu'à 15 MB.
- Permettre de vérifier les pages avant assemblage.
- Permettre de supprimer une page, réordonner les pages et faire pivoter les images.
- Produire un PDF multi-pages avant l'envoi au dossier.
- Afficher clairement l'état de l'envoi.
- Ne jamais supprimer la copie locale en attente avant confirmation de l'enregistrement côté serveur.

Les améliorations prévues du scanner comprennent le recadrage, la correction de perspective, la réduction des ombres et l'OCR local avec validation humaine avant application des données reconnues.

## 7. Synchronisation hors ligne

Les fichiers en attente doivent être conservés dans IndexedDB avec leurs métadonnées et un identifiant d'envoi unique. En cas d'absence de réseau ou d'échec, le fichier reste disponible pour une nouvelle tentative. Après confirmation du serveur, son statut devient synchronisé et la copie locale peut être supprimée.

Ne pas supposer qu'une synchronisation en arrière-plan est disponible lorsque le navigateur est fermé. Dans ce cas, reprendre la synchronisation à l'ouverture de l'application ou au retour du réseau.

## 8. Stockage documentaire

Google Drive est le stockage documentaire prévu. La base applicative conserve les références et métadonnées nécessaires, notamment les identifiants du candidat, de l'espace, du site, du dossier Drive et du fichier Drive.

Les noms de dossiers ne doivent pas exposer de CIN ni d'autres données personnelles. Privilégier des identifiants internes non signifiants.

La structure exacte des dossiers Drive reste à confirmer avant toute création ou migration réelle.

## 9. Journal et contrôles

- Conserver un journal d'audit des opérations importantes.
- Enregistrer les changements de statut et les opérations sur les documents.
- Contrôler les droits côté serveur, pas uniquement dans l'interface.
- Prévenir les doublons et les envois répétés.
- Ne pas exposer les documents personnels dans les journaux techniques ou les outils d'IA externes.

## 10. Badge agent

Pour Gardiennage, le badge doit utiliser le logo fourni de Gardnet Services — Service de Gardiennage, la photo issue du dossier candidat, le nom, le numéro d'employé, la mention « Agent de sécurité », l'entreprise et le site.

Le numéro est unique et attribué automatiquement. Une réimpression conserve le même numéro. Pas de date d'émission ou d'expiration, pas d'annulation et pas d'impression en masse.

## 11. Plateforme et sauvegardes

- PWA légère, utilisable sur Android et ordinateur.
- Interface responsive et adaptée à la numérisation mobile.
- Sauvegarde quotidienne prévue vers Google Drive.
- Les tests doivent utiliser exclusivement des données fictives.
- Ne pas publier en production sans demande explicite.

## 12. Logos existants

- Gardiennage : `/_cdn/static/0307e8ff-b5c5-420f-95f0-301ee16665fb-gardnet-gardiennage.ico`
- Nettoyage : `/_cdn/static/20f0f59d-b044-4635-a178-fe39c0b84779-gardnet-nettoyage.ico`

Réutiliser ces logos existants. Ne pas créer de logos de remplacement.
