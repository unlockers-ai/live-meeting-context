# 05 · Déclencheurs et proactivité

À traiter après le mode réactif. Ici, l'agent décide seul de proposer quelque chose.

## Deux schémas distincts

![Réactif et proactif : un socle commun, deux déclencheurs](diagrammes/reactif-vs-proactif.svg)

| | Réactif (le projet de base) | Proactif (variante) |
|---|---|---|
| Initiative | L'utilisateur envoie un message | Un agent écoute en permanence |
| Contexte transcrit | Injecté à l'envoi du message (voir `03`) | Suivi en continu par l'agent, sans action de l'utilisateur |
| Déclenchement du modèle | À chaque message de l'utilisateur | Sur signaux (question détectée, nom cité, engagement...), avec filtre de pertinence |
| Sortie | Réponse dans la session | Cartes ou suggestions sur un écran à côté |

Les deux se combinent : même capture, même transcription, même contexte préparé (briques 1, 2, 4). Ce qui diffère est le déclencheur : un message de l'utilisateur d'un côté, un agent de veille de l'autre. Le schéma proactif suppose un processus qui tourne en continu et décide quand appeler le modèle, alors que le schéma réactif n'appelle le modèle que sur demande.

## Retours d'expérience cités

Ces éléments viennent d'articles et de retours publics lus pendant l'exploration ; les chiffres n'ont pas été revérifiés à la source.

- **Se taire presque tout le temps.** Un développeur rapporte que, quand son outil attendait cinq secondes et proposait jusqu'à cinq suggestions, 47 % des gens les lisaient seulement. Dès qu'on survole les alertes, celle qui comptait est survolée aussi. Une suggestion à la fois, quand le contexte a vraiment changé.
- **Ne pas appeler le modèle à chaque phrase.** Accumuler le contexte et se déclencher sur des signaux.
- **Vitesse.** En support client, les conseillers attendent la suggestion en moins d'une demi-seconde, sinon ils cherchent à la main. Quelqu'un conseille de sacrifier un peu la jolie formulation pour gagner du temps.
- **N'interrompre vraiment que pour une erreur probable et coûteuse.** Le reste reste discret à l'écran.

## Mode passif et mode actif

- **Passif** : une checklist qui se coche en silence (points d'un closing, questions de qualification). Liste fermée, toujours visible, ce qui reste non coché se voit à dix minutes de la fin.
- **Actif** : une carte qui apparaît uniquement sur un déclencheur précis.

## Déclencheurs génériques (indépendants du type de réunion)

| # | Déclencheur | Effet | Difficulté |
|---|---|---|---|
| 1 | **Question posée** | Réponse tirée de la FAQ ou du cerveau, avec lien ; permet de dire « je regarde ça » | Faible |
| 2 | **Nom ou chose citée** (client, projet, document) | Affichage de la fiche : où en est la mission, dernier échange, points ouverts, lien Drive | Faible, de la recherche déclenchée par un mot |
| 3 | **Engagement** (« je t'envoie ça », « on se rappelle jeudi ») | Note l'action (qui, quoi, quand), propose le mail ou le rappel en fin de réunion | Moyenne |
| 4 | **Contradiction** (chiffre, date, décision divergents) | Seul cas qui mérite d'attirer l'œil | Élevée |
| 5 | **Trou** (sujet important non abordé alors que la fin approche) | Checklist déduite plutôt que scriptée | Élevée |

Proposition : commencer par 1 et 2, faciles à juger.

## Filtre de pertinence

- Un seuil strict : proposer seulement quand l'agent est sûr.
- Une suggestion à la fois, avec source cliquable.
- Journaliser chaque suggestion : affichée, utilisée, modifiée, ignorée. Les ignorées et les questions sans réponse révèlent les trous du cerveau.

## Sortie

Pas de voix pendant que l'on anime. Les suggestions apparaissent sur un écran à côté ou dans un panneau. Variante : un écran secondaire ou une fenêtre discrète.

## Noms mal transcrits

Le déclencheur 2 dépend de la reconnaissance du nom. Maintenir une liste de variantes (voir `02`).
