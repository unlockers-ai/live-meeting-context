# 02 · Transcription en direct

## Besoins

- **Streaming** : texte au fil de l'eau, latence de quelques centaines de millisecondes à quelques secondes.
- **Intervenants** : savoir qui parle (au minimum « moi » et « les autres », idéalement par personne).
- **Français**, avec des noms propres et du jargon métier.
- **Vocabulaire personnalisé ou correction a posteriori** : la transcription déforme les noms (exemple : un nom de client compris comme un prénom, ou un nom d'organisation transcrit comme un autre mot).
- **Horodatage** par segment, pour permettre le delta et les liens vers l'instant précis.

## Options citées

| Option | Remarque |
|---|---|
| Voxtral | Moteur déjà utilisé de notre côté ; à envoyer le son capté et récupérer le texte au fil de l'eau |
| Deepgram, AssemblyAI | Transcription en streaming avec identification des locuteurs ; latence de l'ordre de quelques centaines de millisecondes annoncée ; à comparer en français |
| Reconnaissance sur l'appareil | Certains outils (Hedy) proposent de la reconnaissance locale ; utile pour la confidentialité |

À comparer sur un échantillon de vraies réunions : taux d'erreur sur les noms propres, séparation des voix, latence, coût.

## Gérer les noms ambigus

Prévoir une **liste de variantes** par entité (client, projet, personne) : « variante mal transcrite → nom correct ». La liste sert deux fois : corriger le texte, et déclencher la recherche de fiche quand un nom est cité.

## Sortie attendue

Un journal par réunion : segments horodatés avec intervenant, stockés de façon à être lus par plage (« du mot 5500 au mot 6800 », ou « depuis l'instant T »). C'est l'entrée de la brique 3.
