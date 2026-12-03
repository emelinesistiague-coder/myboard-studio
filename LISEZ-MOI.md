# MYBOARD Studio

Application personnelle pour piloter toutes tes entreprises : tâches, agenda, réseaux sociaux, scripts vidéo, pense-bête, projets, objectifs et finances.

**100 % gratuite** : aucun compte, aucun abonnement, aucun service externe. Tes données restent sur ton appareil.

## Lancer l'application sur l'ordinateur

1. Double-clique sur **`Lancer MYBOARD.bat`**. Une fenêtre noire s'ouvre (laisse-la ouverte) et l'application s'ouvre dans ton navigateur à l'adresse `http://localhost:8642`.
2. **Installe-la** comme une vraie application : dans Chrome ou Edge, clique sur l'icône « Installer » à droite de la barre d'adresse (ou Paramètres → Données & sauvegarde → Installer l'application).
3. Une fois installée, elle a sa propre fenêtre et son icône, et fonctionne **hors ligne**.

> Node.js (gratuit, déjà installé sur ton PC) sert uniquement à faire tourner ce petit serveur local.

## Installer l'application sur le téléphone

L'application est aussi publiée gratuitement en ligne (GitHub Pages). Ouvre son adresse sur ton téléphone, puis :
- **iPhone (Safari)** : bouton Partager → « Sur l'écran d'accueil ».
- **Android (Chrome)** : menu ⋮ → « Installer l'application ».

Sans collecteur, chaque appareil garde **ses propres données** (la page publiée ne contient que l'application, vide). Avec le collecteur (voir ci-dessous), ordinateur et téléphone se synchronisent tout seuls via ton Google Drive.

Sur iPhone, utilise bien l'application installée sur l'écran d'accueil : dans un simple onglet Safari, les données d'un site peu visité peuvent être effacées par le système.

## Connexions automatiques (ventes, visites, Instagram, pubs)

Un petit collecteur gratuit tourne sur ton compte Google et récupère toutes les heures tes ventes Stripe et PayPal, les visites de tes tunnels Systeme.io, tes statistiques Instagram et tes dépenses Meta Ads. Il synchronise aussi tes appareils.

Installation pas à pas (environ 15 minutes) : [collecteur/GUIDE.md](collecteur/GUIDE.md). Ensuite : **Paramètres → Connexions**.

## Travailler avec Claude directement dans MYBOARD

Une fois le collecteur installé, Claude (Claude Code, ouvert sur le dossier MYBOARD Studio) peut lire tes scripts et publications et y ajouter ceux que vous préparez ensemble, sans fichier à importer.

1. **Paramètres → Connexions → Relier Claude → Fichier de liaison** (à faire une seule fois).
2. Dis à Claude « relie MYBOARD ». Il range la liaison à l'abri (jamais envoyée sur GitHub) et supprime le fichier téléchargé.
3. Ensuite, chaque mois : « prépare les scripts de janvier pour BAYRATI et mets-les dans MYBOARD ». Ce que tu modifies dans l'appli, Claude le relit avant de réviser.

Outil utilisé : `outils/myboard.js`. Il passe par ton collecteur Google, comme la synchro entre ordinateur et téléphone.

## Veille : ce qui marche chez les autres

Onglet **Veille** : dépose les captures des reels qui ont explosé dans ta niche et des pubs de tes concurrents (avec depuis quand elles tournent), garde la liste des comptes à surveiller et des mots-clés de la Bibliothèque publicitaire Meta.

Dis ensuite à Claude « analyse ma veille BAYRATI et écris-moi des scripts » : il regarde chaque capture, remplit l’accroche, la structure, la phrase de fin et le pourquoi, puis range les scripts dans Scripts vidéo. Le bouton « Créer un script » d’un reel fait la même chose à la main.

## Sauvegarder tes données (important)

Les données sont stockées dans le navigateur de cet appareil. Pour les protéger :
- **Paramètres → Données & sauvegarde → Exporter une sauvegarde complète** (fichier `.json`, pièces jointes comprises).
- Range ce fichier dans un endroit sûr (Documents, clé USB, disque externe).
- L'application te le rappelle si ta dernière sauvegarde date de plus de 2 semaines.
- **Restaurer…** permet de récupérer une sauvegarde, ou de transférer tes données vers un autre appareil.

## Raccourcis

| Touche | Action |
|---|---|
| `N` | Ajout rapide (tâche, idée, rendez-vous, dépense…) |
| `Ctrl K` ou `/` | Recherche globale |
| `Ctrl Entrée` | Enregistrer la fiche ouverte |
| `Échap` | Fermer |

## Structure des fichiers

```
index.html            page principale
manifest.webmanifest  description de la PWA (nom, icônes)
sw.js                 fonctionnement hors ligne (changer VERSION après une modification)
css/app.css           design
js/core.js            base de données locale, dates, utilitaires
js/model.js           modèle d'entreprise, statuts, calculs (tâches, finances, objectifs)
js/ui.js              navigation, composants, recherche, ajout rapide
js/editor.js          fiches d'édition de tous les éléments
js/views/*.js         une page par fichier (veille.js : onglet Veille)
js/connect.js         collecteur : récupération des données et synchronisation
collecteur/           code Google Apps Script du collecteur et son guide
serveur.js            mini-serveur local
```
