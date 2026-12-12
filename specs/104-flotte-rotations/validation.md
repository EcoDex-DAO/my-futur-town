# Validation — issue #106

Branche `EcoDex-DAO/issue-106-rotations`, basée sur `b7e8472`. Aucune publication, fusion ni modification de données distantes.

## Méthode initiale avant regroupement

Les parts d’entrée sur deux heures sont distribuées uniformément, puis décalées du temps voiture–arrêt réglable (trois minutes par défaut). Les mouvements, taux de captation et parts modales utilisent les conventions déjà affichées par le projet. Un trajet correspond à la dernière minute compatible avec chaque passage choisi ; des départs identiques sont regroupés. Les places arrondies au supérieur supposent que tout le flux en attente prend le prochain départ, sans prétendre répartir ce flux entre lignes. Le premier départ est inconnu, faute de départ précédent. Pour une correspondance à la seconde C et une marche M, chaque départ entier D du jour est admissible si min × 60 ≤ C − 60D − aller(D) × 60 − M ≤ max × 60. On choisit le dernier D admissible, puis on regroupe les correspondances partageant D. Un aller inconnu qui pourrait changer ce choix rend la correspondance inconnue ; aucune optimisation globale n’est déduite. Pour chaque départ après le premier, les places valent le plafond de la somme des flux par minute entre le départ précédent inclus et ce départ exclu ; si un flux ou une correspondance pouvant modifier ces intervalles est inconnu, elles restent inconnues. Le cycle vaut aller(D) + 18 secondes + retour au départ après retournement. Les cycles sont des intervalles ouverts à droite : un véhicule libéré exactement au départ suivant ne compte pas deux fois. Les cycles simultanés ne comptent que les départs du jour ; la flotte totale reste inconnue faute de connaître les véhicules déjà engagés avant minuit.

Les durées SIBRA sont la moyenne des courses compatibles dans chaque demi-heure de départ, pour chaque sens séparément. Les tranches sans course sont estimées par interpolation ou prolongement de la valeur connue la plus proche ; cette méthode reste à valider, notamment pour le retour suivi dans #108. Les horaires planifiés peuvent eux-mêmes être interpolés et ne mesurent pas la circulation. La provenance et le jour sont enregistrés avec les hypothèses, modifiables par projet. Le déchargement ajoute 18 secondes. Le profil de la veille est inconnu pendant le délai voiture–arrêt après minuit. Les correspondances du lendemain sont examinées si elles peuvent être atteintes par un départ du jour ; sans durées suffisantes leur résultat reste inconnu. Si le départ du retour tombe après minuit, sa durée et le cycle restent inconnus plutôt que d’utiliser sans preuve le profil du jour précédent.

## Vérifications

- Vitest : 300 tests réussis, dont flux, marche, zéro et inconnue, correspondances théoriques, places et cycles, durées SIBRA, passages après minuit, limites de cycle et lacunes.
- Build Next et vérification TypeScript réussis.
- Playwright : 2 tests réussis ; survol de deux secondes, activation tactile et clavier, parcours, données incomplètes, sauvegarde et reprise, parts modales inchangées sur 1440 et 390 px ; reprise de deux projets et conflit entre onglets vérifiés ; stockage isolé du navigateur de test et port 4173 vérifié libre, sans utiliser le port 3000.
- Captures de contrôle : `/tmp/mft-106-flotte-1440.png` et `/tmp/mft-106-flotte-390.png`, `/tmp/mft-106-correspondances-1440.png` et `/tmp/mft-106-correspondances-390.png` (données de test isolées).

## À valider et à terminer

Valider la moyenne par demi-heure, le regroupement et l’hypothèse que tout le flux attend le prochain départ. Compléter les données des jours voisins avant de présenter une flotte complète ; ne pas assimiler la borne journalière à un planning ou à une estimation de flotte sur 24 heures. Les pauses de conducteur, la comparaison à la flotte et les capacités réelles ne sont pas calculées ici. Vérifier les droits applicables avant conservation de relevés Google Maps. La reprise de deux projets et la protection contre un conflit entre onglets sont vérifiées dans les parcours navigateur.

## Nouvelle vue demandée par le propriétaire

La destination validée ouvre un choix vers une vue dédiée aux rotations. Le tableau présente toutes les heures, les minutes et les places théoriques ; une minute activée au clavier ou au toucher, ou survolée deux secondes, affiche les passages les plus proches pour les lignes choisies à l’arrivée aller. Les passages sélectionnés sont affichés comme proximité horaire, sans présumer qu’ils constituent des correspondances valides. Une tranche inconnue reste explicitement inconnue. Les temps minimal et maximal restent appliqués après la marche entre arrêts comme dans la décision précédente : la nouvelle expression « entre deux correspondances » demande confirmation au propriétaire.

Le jour est choisi automatiquement parmi les mercredis disposant des calendriers voisins, en privilégiant celui qui comporte le plus de courses prévues ; cela réduit le risque de retenir un jour férié sans garantir son caractère représentatif. Un jour déjà enregistré est préservé. Il reste visible pour la provenance, sans choix manuel.

Le port 3001 est occupé par un serveur de l’espace issue-105-trajets : aucun aperçu n’y est lancé ni arrêté.

## Décisions initiales du propriétaire

Le dernier départ compatible est retenu. Afficher les voyageurs théoriques par départ sans contrainte de capacité pour cette version. Le déchargement dure 18 secondes, puis le véhicule revient plein ou vide ; les voyageurs au retour seront étudiés ultérieurement. Le minimum de véhicules vise les départs calculés, sous réserve des données disponibles, notamment autour de minuit. Les vérifications ci-dessus précèdent ces derniers changements et doivent être renouvelées.

## Actualisation des durées SIBRA

Les durées calculées à partir des horaires sont actualisées automatiquement lorsque la sélection change, sauf si elles ont été modifiées manuellement. Les tranches sans course sont interpolées entre les moyennes connues ; aux extrémités, la moyenne la plus proche est utilisée. En absence de toute course compatible, la durée reste inconnue. Le parcours et la durée du retour sont suivis dans #108.

## Reprise du 11 décembre 2026

Le choix manuel du jour a été retiré du parcours de destination. Un mercredi est choisi automatiquement parmi ceux dont les calendriers voisins sont présents, en privilégiant celui qui comporte le plus de courses : dans les données actuelles, le 18 novembre est retenu plutôt que le 11 novembre férié. Une date déjà enregistrée reste inchangée et visible ; le caractère représentatif n'est pas garanti. Les dates, sélections et répartitions existantes ne sont pas effacées.

Build de production et 303 tests unitaires réussis. Les deux parcours Playwright sur 1440 et 390 px réussissent avec stockage isolé : destination, ligne, rotations, interactions, reprise de deux projets et conflit entre onglets. Le navigateur contenant le projet réel n'a pas été consulté ; ses données n'ont pas été modifiées. La décision sur les périodes sans horaires retour reste suivie dans #108. La validation visuelle du propriétaire reste nécessaire.

## Historique : calendrier incomplet et borne de passagers

Pour deux départs connus successifs et un flux renseigné, la somme des arrivées sur leur intervalle fournit une borne maximale théorique lorsque des correspondances peuvent manquer : un départ supplémentaire peut réduire le nombre de passagers à bord. L'interface affiche cette borne avec `≤` et conserve la valeur exacte inconnue. Le premier départ et les intervalles dont le flux est inconnu restent `?` ; la borne de flotte demeure inconnue si le calendrier est incomplet. Ce calcul ne remplit pas le calendrier manquant et suppose toujours que tous les voyageurs montent au prochain départ.

Le 11 décembre, un test isolé a aussi vérifié le calcul de cette borne avec une copie temporaire des flux du projet A, lue dans Firefox avec l'accord du propriétaire. La copie a été supprimée ; aucun stockage du navigateur n'a été modifié. La base Firefox étant verrouillée, la lecture sans verrou pouvait refléter un instantané en retard.

## Regroupement des correspondances

Le propriétaire demande de réduire les départs et de voir les bus regroupés par trajet, sans priorité entre lignes. Le calcul choisit à chaque étape la minute compatible couvrant le plus de passages non encore regroupés, puis la plus tardive en cas d'égalité. Toutes les courses compatibles restent recherchées. Si cette méthode produit plus de départs que l'ancien regroupement par dernière minute compatible, celui-ci est conservé. Chaque correspondance regroupée respecte les limites de transfert saisies. Cette méthode ne garantit pas le minimum global de navettes ni de véhicules. L'identifiant de course GTFS ne désigne pas nécessairement un véhicule physique.

La borne décrite dans la section historique n'est plus utilisée : des correspondances manquantes peuvent modifier le regroupement et les horaires de navette eux-mêmes. Si le calendrier ou des correspondances restent inconnus, les passagers par départ restent inconnus ; le nombre affiché de départs se limite aux données disponibles. Le mercredi type complet est traité dans #108, sans changer la date enregistrée du projet.

Contrôles du regroupement : cas de fenêtres communes ou incompatibles, prochain passage après la marche et conservation des inconnues. Sur le scénario navigateur isolé, le nombre de départs passe de 183 à 82 pour les mêmes choix de test, sans généraliser ce chiffre au projet réel. Le parcours réduit vérifiant le détail au survol, au toucher et au clavier passe à 1440 et 390 px. Le parcours complet précédent a échoué sur un délai global et une interaction clavier instable ; la reprise complète après intégration dans #108 doit être revérifiée.

La demande ultérieure remplace le détail au survol par une fenêtre contextuelle ouverte au clic sur une minute ou sur une heure. Elle expose départ, arrivée, passagers et passages par sens, ou les nombres de passages par ligne et sens dans l'heure. La fenêtre se ferme à la sortie souris, par Échap, par changement de focus ou par toucher extérieur. Les contrôles isolés passent à 1440 et 390 px, y compris les interactions souris, clavier et tactile ; captures locales `/tmp/mft-106-popover-390.png` et `/tmp/mft-106-hour-390.png`. La compilation et 28 tests ciblés réussissent. Le parcours complet sur le projet réel reste à vérifier après intégration dans #108.

## Places nécessaires et flotte du jour

Le propriétaire précise que la capacité réelle des bus n'est pas saisie à ce stade. Le nombre de places nécessaires à chaque départ correspond aux voyageurs théoriques calculés pour ce départ ; il reste inconnu lorsque la demande est inconnue. Une navette théorique est comptée pour chaque départ planifié, sans supposer de capacité réelle ni ajouter de départ. Le maximum de cycles simultanés est une borne du nombre de véhicules pour la journée, calculée avec les durées aller, déchargement et retour. Les cycles engagés la veille restent inconnus : cette borne ne constitue pas une flotte complète.

L'affichage des bus théoriques retient le maximum de cycles simultanés parmi ceux dont les durées sont connues, même si des correspondances ne sont pas couvertes. Le résultat est explicitement partiel si des cycles ou correspondances manquent ; sans aucun cycle calculable, il reste inconnu. Les véhicules déjà engagés la veille ne sont pas déduits.
