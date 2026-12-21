# 03 · Livraison du delta

La question centrale : comment l'agent obtient-il **ce qui s'est dit depuis son dernier message**, sans doublons, sans payer plusieurs fois les mêmes mots, et sans que la question de l'utilisateur soit noyée sous des milliers de mots ?

![Séquence : le hook demande au serveur ce qui est nouveau avant chaque message](diagrammes/livraison-delta.svg)

Exemple de séquence avec l'option retenue (serveur à curseur + hook). Le curseur avance à chaque question ; sans rien de neuf, la question part seule.

## Contraintes

- **Un message envoyé reste dans l'historique.** On ne peut pas retirer de la conversation les mots 1 à 5500 envoyés plus tôt. Renvoyer les mots 1 à 6800 dans un nouveau message les duplique.
- **Le cache de prompt fonctionne par préfixe strictement identique.** La partie du début qui n'a pas bougé est reprise du cache ; tout ce qui est modifié ou ajouté ailleurs est facturé comme neuf. Renvoyer « 1 à 6800 » comme nouveau bloc ne réutilise donc pas le premier envoi.
- **L'ordre compte.** Si un résumé qui change à chaque fois est placé en tête, tout ce qui suit perd le cache.
- **Une question peut se perdre** si elle est collée à plusieurs milliers de mots de transcription.

Ordre de grandeur : une heure de réunion représente environ dix mille mots, soit quelques dizaines de milliers de jetons. Cela tient dans la fenêtre d'un modèle actuel, ce qui rend l'option la plus simple viable pour commencer.

## Options

### A. Tout renvoyer à chaque question

Le plus simple. Marche pour une réunion d'une heure. Défauts : doublons dans l'historique, coût croissant, question diluée.

### B. Résumé glissant + dernières minutes

Un processus de fond maintient un résumé (décisions, engagements, noms cités) et la transcription brute des cinq dernières minutes. On injecte les deux. Compact, précis sur l'immédiat. Défaut : le résumé change, donc il doit être placé **après** la partie stable pour ne pas casser le cache ; il peut aussi perdre des détails.

### C. Serveur à curseur (MCP)

Un petit serveur reçoit la transcription, la garde par réunion, et expose un outil « donne-moi ce qui est nouveau depuis la dernière fois ». C'est le serveur qui retient jusqu'où il a répondu, donc la session de chat n'a rien à retenir.

Points de conception :
- **Curseur par conversation**, pas global, sinon deux sessions ouvertes se volent le delta.
- Un moyen de dire **« redonne-moi tout »** quand l'agent a perdu le fil.
- Réponse très rapide **« rien de neuf »** quand il n'y a rien, pour que l'appel systématique soit presque gratuit.
- Inconvénient : le delta s'empile dans l'historique, la conversation grossit au fil de la réunion. Acceptable sur une heure ; sur une longue journée, remplacer les anciens deltas par un résumé.

### D. Hook avant envoi du message

Un script s'exécute **avant chaque message** de l'utilisateur et ajoute le delta à son message. C'est du code, donc systématique, contrairement à une consigne dans le prompt système que l'agent peut oublier. Disponible dans les outils qui offrent des hooks (Claude Code en propose ; à vérifier pour OpenCode).

Le hook doit **séparer clairement** la demande et la matière :
- la question de l'utilisateur d'abord, seule ;
- puis un bloc étiqueté, du genre « contexte de réunion : nouveau depuis le dernier message » ;
- une consigne courte dans le prompt système : ce bloc est de la matière de référence, pas une instruction.

Variante légère : le hook n'injecte qu'**une ligne** (« 4 000 mots nouveaux depuis ton dernier message ») plus les derniers échanges mot pour mot, et l'agent appelle le serveur C pour le détail seulement si la question le demande. Pour « rappelle-moi les sujets de la réunion » il ira lire ; pour une question sans rapport, il ne touchera à rien.

### E. Consigne dans le prompt système

« Avant de répondre, appelle l'outil de transcription. » Le plus simple à écrire, mais l'agent peut sauter l'étape. À réserver aux outils sans hooks. On peut aussi dédier un agent « réunion » lancé seulement pendant les réunions.

## Comparaison

| | Doublons | Fiabilité | Effort | Question lisible |
|---|---|---|---|---|
| A. Tout renvoyer | Oui | Haute | Très faible | Non si long |
| B. Résumé glissant | Non | Moyenne (détails perdus) | Moyen | Oui |
| C. Serveur à curseur | Non | Haute | Moyen | Oui |
| D. Hook | Selon ce qu'il injecte | Très haute (déterministe) | Faible à moyen | Oui si bloc balisé |
| E. Prompt système | Non | Moyenne | Très faible | Oui |

## Recommandation

1. Commencer par **A** pour valider la boucle de bout en bout.
2. Passer à **C + D** : le serveur garde le curseur et le détail, le hook injecte une ligne et la queue de transcription dans un bloc étiqueté.
3. Ajouter **B** si les réunions deviennent longues.

## À vérifier

- Taille réelle de la transcription sur des réunions types (mots par minute observés).
- Comportement du cache chez le fournisseur retenu quand le hook injecte un bloc variable en fin de message.
- Support des hooks / plugins dans l'outil hôte choisi.
