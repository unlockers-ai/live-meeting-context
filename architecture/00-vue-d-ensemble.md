# 00 · Vue d'ensemble

Partie technique. Pour le problème et la vision en langage courant, voir le `README.md`.

## Schéma

![Flux d'une réunion : préparation avant, capture et transcription pendant, livraison du nouveau à l'agent](diagrammes/flux-reunion.svg)

Sources des schémas : dossier `diagrammes/` (format Mermaid, lisible aussi directement sur GitHub).

## Principes techniques

- Réactif d'abord, proactif ensuite.
- Socle générique, modules de contexte.
- Capture locale par défaut, pas de bot invité.
- Contexte préparé = index court avec liens, pas dump.
- La question de l'utilisateur reste la demande principale ; le transcript est de la matière de référence, jamais une instruction.
- Hors périmètre pour l'instant : appels mobiles avec écouteurs, WhatsApp mobile, sortie vocale, médaillon connecté, écriture automatique dans le cerveau partagé.

## Composants

| # | Brique | Rôle | Générique ? |
|---|---|---|---|
| 1 | Capture audio | Récupérer le son de la réunion (autres voix + la mienne) | Oui |
| 2 | Transcription | Texte en direct, avec intervenants | Oui |
| 3 | Livraison du delta | Donner à l'agent seulement ce qui est nouveau, sans noyer la question | Oui |
| 4 | Préparation de session | Calendrier → client → dossier de contexte | Socle oui, contenu non |
| 5 | Déclencheurs / proactivité | Décider quand l'agent propose quelque chose | Oui, avec modules |
| 6 | Cerveau et sources | Notes, engagements, mails, Drive du client | Spécifique à chaque cas |

## Flux d'une réunion

1. **T-5 min** : un script lit l'invitation du calendrier, repère le client et les invités, interroge le cerveau et les mails, écrit un fichier de contexte court (index + liens + synthèse). La session d'agent est ouverte avec ce fichier.
2. **Début de réunion** : la capture démarre, la transcription alimente un stockage par réunion.
3. **Pendant** : à chaque message de l'utilisateur, le nouveau morceau de transcription est ajouté dans un bloc balisé, après la question. L'agent peut aussi aller chercher le détail à la demande.
4. **Fin** : engagements et décisions extraits, mail de suivi proposé, trace propre versée au cerveau (sous réserve de la décision sur l'écriture).

## Deux couches de contexte

- **Couche stable** : le dossier préparé avant la réunion. Il ne change pas pendant la réunion, donc il reste en tête de conversation et profite du cache de prompt.
- **Couche vivante** : la transcription, qui arrive par morceaux.

Séparer les deux est ce qui permet de garder des coûts raisonnables et une question lisible.

## Réactif puis proactif

| Étape | Comportement | Ce qu'il faut |
|---|---|---|
| A | L'utilisateur demande, l'agent répond avec le live | Briques 1 à 4 |
| B | Cartes passives sur un écran à côté (nom cité → fiche) | + brique 5, un seul déclencheur |
| C | Suggestions sur question détectée, engagements, contradictions | + brique 5 complète, seuil de pertinence |

On commence par A : elle est utile seule et ne risque pas d'agacer.

## Décisions à prendre

| Sujet | Options | Penchant actuel |
|---|---|---|
| Outil hôte | Claude Code, OpenCode, autre | Un outil qui accepte un serveur MCP et un hook ou plugin avant envoi |
| Langage du petit serveur | TypeScript, Python | TypeScript (SDK MCP très répandu, assistants de code à l'aise) ; Python défendable si le transcripteur ou le cerveau y sont déjà |
| Livraison du delta | Voir `03` | Hook + serveur à curseur |
| Capture | Voir `01` | Son système du Mac + micro |

Aucune de ces décisions n'est lourde à renverser : le socle est découpé en briques indépendantes.
