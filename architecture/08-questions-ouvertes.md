# 08 · Questions ouvertes et feuille de route

## Questions ouvertes

1. **Grands comptes** : acceptent-ils la transcription de leurs réunions par une IA, et sous quelles conditions ?
2. **Écriture dans le cerveau** : si chaque réunion ajoute automatiquement ses engagements et décisions, une erreur de transcription s'installe et se propage. Quel niveau de relecture ?
3. **Fraîcheur** : les notes d'une réunion doivent être versées vite, sinon un collègue voit un contexte périmé.
4. **Outil hôte** : Claude Code, OpenCode ou autre ? Critères : serveur MCP, hook ou plugin avant envoi, choix du modèle, configurabilité.
5. **Identification du client** à partir de l'invitation : règles, cas ambigus.
6. **Mails** : comment faire arriver les mails de tous les collègues dans le cerveau du client, avec quels droits ?
7. **Qualité de transcription** en français sur les noms propres : quel moteur, quelle liste de variantes ?
8. **Latence et coût** réels d'une session de réunion complète.
9. **Mesure de l'utilité** : comment saura-t-on que les suggestions servent ? (affichées / utilisées / ignorées)
10. **Vendable ?** Le socle étant générique, peut-il être proposé à d'autres équipes en consulting ?

## Feuille de route proposée

| Étape | Livrable | Pourquoi d'abord |
|---|---|---|
| 0 | Enregistrer et transcrire ses réunions (avec consentement), garder date, client, présents | Constituer le corpus de vraies questions |
| 1 | Brique 4 seule : commande de préparation de session depuis le calendrier | Utile sans le direct |
| 2 | Brique 3, option A puis C : le delta de transcription | Cœur technique |
| 3 | Hook avant envoi, bloc balisé | Rend l'usage sans effort pendant l'animation |
| 4 | Un déclencheur proactif : nom cité → fiche | Facile à juger |
| 5 | Question détectée → réponse avec source | Deuxième déclencheur |
| 6 | Mesure et module de contexte pour un 2ᵉ cas (commercial) | Vérifier que le socle est bien générique |

## Prochain pas concret

Spécifier la brique 3 en détail (formats d'entrée et de sortie, identifiants de réunion et de conversation, comportement de « redonne-moi tout »), puis choisir l'outil hôte. Aucune de ces étapes n'exige de code à ce stade.
