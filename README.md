# Le contenu de la réunion, dans votre conversation avec l'assistant

> Nom de travail. Dépôt de **conception** : on pose le problème, la vision et les pistes, sans construire. Brouillon du 21/12/2026.
>
> Cette page se lit sans connaissance technique. Les détails techniques et les exemples d'usage sont dans le dossier `architecture/`.

![Le concept : un assistant qui connaît le contexte d'avant et de pendant la réunion](architecture/diagrammes/concept.svg)

## L'idée en une phrase

Une brique simple et réutilisable : **ce qui se dit pendant une réunion arrive automatiquement dans la conversation avec l'assistant IA**, en plus de tout ce qui était connu avant la réunion.

Quoi qu'il arrive, l'assistant aide en connaissant la totalité de la réunion et les contextes connus avant (le client, les mails échangés, le sujet).

## Le problème

Un assistant IA ne sait rien de la réunion en cours. Pour lui poser une question, il faut lui réexpliquer le contexte, ce qui nous fait décrocher de la réunion. Alors on s'en passe, ou on remet à plus tard.

## La solution

L'assistant **connaît le contexte naturel de la réunion**, sans qu'on ait à le lui donner :

- **avant** : le sujet, les participants, le client, les mails échangés, ce qui est connu du dossier ;
- **pendant** : tout ce qui s'est dit depuis le début, mis à jour au fil de l'eau.

On lui pose alors une question comme à quelqu'un qui a tout suivi. Il répond avec ce contexte, cite ses sources, et avoue quand il ne sait pas.

C'est une brique et non un produit fermé : on démarre une session, qui profite de tout ce contexte. Elle sert pour n'importe quel type de réunion ; seul change ce que l'assistant sait avant la réunion.

## Une variante : l'assistant qui écoute en permanence

Il existe deux façons de faire, qui ne fonctionnent pas pareil et qui peuvent se combiner :

| | Ce projet : l'utilisateur initie | Variante : l'assistant proactif |
|---|---|---|
| Qui déclenche ? | L'utilisateur pose une question | L'assistant écoute en permanence et prend l'initiative |
| Le contexte de la réunion | Il est ajouté au moment de la question | L'assistant le suit en continu, sans action de l'utilisateur |
| Ce qu'on obtient | Une réponse à la demande | Des propositions au fil de l'eau |
| Risque principal | Aucun si l'on ne demande rien | Devenir bavard et être ignoré |

![Réactif et proactif : un socle commun, deux déclencheurs](architecture/diagrammes/reactif-vs-proactif.svg)

Les deux reposent sur la même base : capter la réunion, la mettre par écrit, la relier à ce qui est connu avant. La variante proactive vient en plus, une fois la première éprouvée. Le détail est dans `architecture/05-declencheurs-et-proactivite.md`.

## Les règles du jeu

- **Vous posez la question, l'assistant a déjà le contexte.**
- **Il cite sa source**, pour vérifier d'un clic.
- **Il avoue quand il ne sait pas.**
- **Personne n'est invité dans la réunion.** Pas de robot dans la liste des participants : l'écoute se fait depuis notre ordinateur.
- **Une même base pour toutes les réunions.**
- **Plus tard, et avec modération**, l'assistant pourra prendre l'initiative. Il se tait alors presque tout le temps, et ne parle jamais à voix haute pendant que l'on anime.

## Comment on le construit, étape par étape

1. **Enregistrer et mettre par écrit ses réunions**, en prévenant les participants. On construira ensuite sur du réel.
2. **Préparer une réunion automatiquement** à partir de l'agenda.
3. **Suivre la réunion en direct** et pouvoir poser des questions à l'assistant.
4. **Lui laisser proposer des choses**, quand c'est pertinent.

## Ce qui existe déjà

Des outils vendus aujourd'hui font de l'assistance en direct, surtout pour la vente et le support client, à partir de situations prévues à l'avance. Je n'ai pas trouvé d'outil qui injecte simplement la réunion dans la conversation que l'on a déjà avec l'assistant, avec le contexte connu avant. Le détail est dans `architecture/06-etat-de-l-art.md`.

## Ce qui reste à décider

- Les clients acceptent-ils que leurs réunions soient transcrites par une IA ?
- Qui alimente la mémoire commune, avec quelle relecture ?
- Quel outil utiliser pour faire tourner l'assistant ?

La liste complète est dans `architecture/08-questions-ouvertes.md`.

## Pour aller plus loin

| Fichier | Contenu |
|---|---|
| `architecture/00-vue-d-ensemble.md` | Schéma, composants, flux d'une réunion, décisions à prendre |
| `architecture/01-capture-audio.md` | Comment capter le son de la réunion |
| `architecture/02-transcription.md` | Comment transformer le son en texte en direct |
| `architecture/03-livraison-du-delta.md` | Comment donner à l'assistant seulement le nouveau, sans le noyer |
| `architecture/04-preparation-de-session.md` | De l'invitation à un assistant déjà informé |
| `architecture/05-declencheurs-et-proactivite.md` | Quand l'assistant doit prendre la parole |
| `architecture/06-etat-de-l-art.md` | Produits existants, cas concrets, sources |
| `architecture/07-droits-et-confidentialite.md` | Consentement, droits d'accès, données |
| `architecture/08-questions-ouvertes.md` | Ce qui reste à trancher, feuille de route |
| `architecture/09-exemples-d-usage.md` | Exemples d'usage, rangés à part |
| `architecture/diagrammes/` | Sources (`.mmd`) et images (`.svg`) des schémas |
