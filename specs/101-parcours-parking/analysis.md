# Analyse

La PR #95 est intégrée dans le commit b872b49 : copie de profils incomplets ou valides, confirmation de remplacement et conservation des profils par mouvement. Les deux parcours utilisent le même objet version 1 : les mises à jour préservent les autres champs et la sauvegarde compare le stockage au snapshot ouvert. Aucune migration ni suppression de données n’est nécessaire.
