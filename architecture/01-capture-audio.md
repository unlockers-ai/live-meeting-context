# 01 · Capture audio

Objectif : obtenir un flux contenant **les autres voix et la mienne**, sans dépendre d'une action de l'hôte de la réunion.

## Pourquoi c'est un sujet

Sur un Mac, une application ne peut pas écouter par défaut ce qui sort des haut-parleurs. En visio, on n'a donc que son propre micro, pas la voix des autres, sauf à capter le son système.

## Options

| Option | Principe | Avantages | Limites |
|---|---|---|---|
| **A. Son système du Mac + micro** | Capture du son sortant (via les API de capture audio de macOS) mélangée au micro | Aucun invité dans la réunion, marche avec des écouteurs, gratuit | Mac sur soi, uniquement visio et appels faits depuis le Mac |
| B. Carte son virtuelle (BlackHole) | Carte son virtuelle gratuite et open source, la visio y envoie son son | Même effet que A | Réglage audio à faire ; Loopback (payant) le fait plus proprement |
| C. Micro de la pièce | Le Mac ou le téléphone posé écoute la salle | Simple pour le présentiel, ou le téléphone en haut-parleur | Qualité variable, pas de séparation des voix |
| D. Relais Twilio | L'appel transite par un numéro Twilio ; une copie de l'audio part en direct vers le serveur (flux websocket) | Marche avec écouteurs et téléphone | Entrant : les gens doivent appeler le numéro Twilio. Sortant : rappel (Twilio appelle d'abord l'utilisateur puis le contact), le contact voit un autre numéro, coût à la minute |
| E. Bot qui rejoint la réunion (ex. Vexa) | Un participant robot rejoint Meet, Teams ou Zoom et sort la transcription | Pas d'installation côté utilisateur | Un participant inconnu peut être refusé chez un grand compte ; non retenu comme base |
| F. Médaillon open source (ex. Omi) | Capte le son, l'envoie en Bluetooth au téléphone, l'appli pousse vers un webhook | Discret, porté en permanence | Dépend du téléphone et du réseau ; un projet de démonstration a montré des médaillons diffusant l'audio en Bluetooth sans authentification, donc à vérifier avant tout usage client |

## Cas que l'on laisse de côté

- **Appel mobile avec écouteurs** : sur iPhone, pas de solution propre (choix d'Apple). Soit relais Twilio, soit passer l'appel depuis le Mac.
- **WhatsApp mobile** : ne passe pas par Twilio. Utiliser WhatsApp Desktop sur le Mac, où l'option A capte tout.

## Recommandation

Démarrer avec **A + C** : le son système du Mac pour la visio et les appels de bureau, le micro (Mac ou téléphone) pour le présentiel. Le relais Twilio seulement pour les appels où l'assistance vaut quelques centimes la minute. Le médaillon reste un confort ultérieur.

## À vérifier

- Mélange fiable des deux pistes (système + micro) avec identification de qui parle.
- Comportement quand les écouteurs changent en cours de réunion.
- Détails d'Omi et de Vexa : ils sont connus par des descriptions lues en ligne, pas par un essai. À tester avant de s'appuyer dessus.
