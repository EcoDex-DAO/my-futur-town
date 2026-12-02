# Révision du parcours des branches — issue #59

La décision du propriétaire remplace les étapes 2 et 3 de la spécification initiale. La première étape, branches et volumes entrants, reste inchangée.

## Spécification

Pour chaque branche entrante, saisir les parts dirigées vers les autres branches. Les cases vides et le solde non attribué restent inconnus ; zéro est une valeur connue. La somme des parts connues ne peut dépasser 100 %. Les sorties sont calculées depuis les entrées uniquement lorsque toutes les contributions possibles sont connues. Une branche de sortie n'est pas une destination finale.

Pour chaque mouvement origine–sortie, saisir un profil journalier de douze tranches de deux heures, avec sa provenance ou son caractère hypothétique. Chaque profil complet totalise 100 % et peut être modifié et copié. Les volumes par tranche sont calculés sans arrondir les valeurs intermédiaires. Les profils d'usagers, la captation et le stationnement relèvent d'étapes distinctes.

Chaque étape dispose d'une fenêtre dédiée, d'une validation explicite et d'un retour sans perte. Les brouillons restent enregistrables et reprenables. Les anciennes données d'usagers, de destinations et de profils restent intactes et ne sont pas assimilées à des mouvements.

## Plan et analyse

Ajouter des champs optionnels indépendants au modèle existant, préserver les clés et la détection des conflits, puis remplacer les écrans concernés. Vérifier les données anciennes, les soldes partiels, les volumes inconnus ou nuls, les profils et les arrondis. Tester le parcours complet sur ordinateur et mobile avant de le proposer à validation.

## Tâches

- [x] Ajouter les champs indépendants et le calcul prudent des sorties.
- [x] Terminer la validation des profils et leur stockage, y compris les données corrompues.
- [x] Remplacer les étapes 2 et 3 et ajouter copie, provenance et validation.
- [x] Vérifier sauvegarde, reprise, conflits, données anciennes et erreurs.
- [x] Exécuter tests, build et parcours navigateur ordinateur/mobile.

Le travail reste partiel au regard de l'issue : les flux du parking et l'occupation sur plusieurs jours feront l'objet d'étapes ultérieures. Les anciennes données sont conservées sans transformation automatique en mouvements.
