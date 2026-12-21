# 06 · État de l'art

Résumé de ce que fait le marché de l'assistance en direct. **Attention** : la plupart des chiffres viennent des éditeurs eux-mêmes, donc ce sont des résultats annoncés, pas des mesures indépendantes. Les comparatifs consultés sont souvent publiés par des concurrents.

## Famille 1 · Vente

Ces outils écoutent l'appel et affichent au commercial des fiches, des réponses ou des rappels pendant que le prospect est en ligne.

| Produit | Particularités |
|---|---|
| Revenue.io (Moments) | Natif Salesforce ; déclencheurs = phrases du client + champs du CRM ; fonctionne sur appels, Zoom, Teams, Meet et en présentiel ; cartes d'objections, checklists de questions, rappels de conformité |
| Balto | Guidage en temps réel pour centres d'appels ; score de chaque appel ; alertes au manager quand l'agent manque quelque chose |
| Nooks, Salesloft, Outreach (Kaia), Trellus, Spiky | Battlecards qui s'affichent quand une objection ou un concurrent est cité ; écoute et « souffleur » côté manager |
| Gong, Chorus | Surtout analyse après l'appel ; critiqués par des concurrents pour l'absence de live |

### Histoires

- **Le commercial et le concurrent (Revenue.io).** Le client dit qu'il regarde aussi une autre solution et demande comment se passerait la mise en place. L'outil affiche de demander le calendrier de déploiement, les besoins en équipe et qui pilotera. Le déclencheur est une phrase du client, plus des données du CRM.
- **RSC Health (Revenue.io).** L'entreprise ajoute l'outil pour que ses conseillers répondent en direct à des questions techniques difficiles et gardent le même discours sur tous les appels. Annoncé : montée en compétence plus rapide des nouveaux.
- **L'assureur (Balto).** Satisfaction client de 75 % à 94 %, 50 secondes en moins par appel, parce que les agents trouvent l'information plus vite. Une conseillère de trente ans de métier dit y avoir gagné en confiance.
- **L'agente « bonne mais pas top » (Balto, revêtements de sol).** Son taux de conversion aurait doublé en un an, sans autre changement ; autre indicateur cité : 144 % de demandes d'adresse mail en plus. Le rappel de petites étapes oubliées pèse plus qu'on ne le croit.
- **Horizon Services (Balto).** Superviseurs qui écoutaient les appels un par un ; avec l'outil, phrases de conformité imposées, montée en compétence de 6–8 semaines à 4, qualité en hausse de 5 à 10 %, revue de tous les appels remontés. Le même flux sert à l'aide live et au contrôle qualité.

## Famille 2 · Support client

| Produit | Particularités |
|---|---|
| Google Agent Assist | Suggestion d'articles de la base de connaissances, version générative, version proactive qui propose des requêtes de recherche, transcription live, score de sentiment, résumé automatique |
| Cisco Webex Real-time Assist | Suggestions pendant les appels voix et le chat, avec lien vers la source de la suggestion ; peut aussi déclencher des actions dans le bureau agent |

### Histoire

Un client appelle pour une question de facturation. Pendant qu'il parle, l'outil transcrit et propose l'article qui correspond, que le conseiller peut ouvrir ou envoyer. Dans un guide de déploiement Google, un manager montre qu'une suggestion d'article précise règle ces appels 45 secondes plus vite, et s'en sert pour transmettre les bonnes pratiques des meilleurs agents. Les éditeurs suivent aussi quelles suggestions sont utilisées, modifiées ou ignorées, ce qui révèle les trous de la base.

## Famille 3 · Réunions généralistes

| Produit | Particularités |
|---|---|
| Fireflies Live Assist | Notes live, transcription, suggestions et réponses dans un panneau |
| Hedy | Sans bot, marche en présentiel et au téléphone ; regroupe les réunions d'un même client par « topics » ; mémoire entre sessions ; option de traitement local ; suggestions automatiques |
| Cluely | Surcouche discrète sur l'écran pour appels et entretiens, 20 à 40 dollars par mois d'après des comparatifs |
| Granola | Prise de notes sans bot, pas d'assistance en direct |
| Otter | Sous-titres en direct limités ; cartes d'astuces en offre entreprise |

### Histoire

Un test de Hedy raconte qu'il se souvient qu'un client avait confirmé un budget de 200 000 dollars lors d'une réunion précédente, et le rappelle au moment de la relance. Hedy tient la mémoire pour une seule personne.

## Briques open source ou à inspiration

- **Vexa** : bot qui rejoint Meet, Teams ou Zoom, transcription live avec intervenants, serveur MCP, hébergeable chez soi. Les réunions sont aussi compilées en fichiers texte dans un dépôt. Écarté comme base : le bot invité, et la transcription est déjà couverte autrement. Source d'inspiration pour le stockage en fichiers.
- **Omi** : médaillon open source avec API, serveur MCP, webhooks pour audio et transcriptions.

## Enseignements

1. Les cas qui marchent ont un **déclencheur précis** : une phrase du client, un mot-clé, une étape oubliée. Aucun ne « réfléchit en continu ».
2. Les contenus les plus utiles sont **courts** et tirés de **vraies conversations**. Un éditeur conseille de bâtir les fiches d'objections sur des appels réels : une courte liste couvre presque tout.
3. Tous **mesurent** ce qui est affiché, utilisé, ignoré.
4. Les **sources cliquables** sur chaque suggestion permettent de vérifier sans quitter l'écran.
5. Ce qui est **rare** : un contexte client partagé par plusieurs personnes, avec mails, documents et historique sur la durée. Je ne l'ai pas trouvé dans les produits examinés, sans pouvoir l'exclure.

## Sources

- Revenue.io, Moments : https://www.revenue.io/moments
- Cas RSC Health : https://www.revenue.io/case-studies/real-time-guidance-enables-rsc-health-reps-to-answer-tough-questions-during-live-calls
- Balto, assureur : https://www.balto.ai/case-study/driving-insurance-companies-forward/
- Balto, NYPCC et Horizon : https://www.balto.ai/case-study/powering-people-driving-performance-nypccs-success-with-balto/
- Balto, revêtements de sol : https://www.balto.ai/case-study/transforming-sales-qa-and-customer-service-with-balto/
- Google Agent Assist : https://cloud.google.com/gemini-enterprise-cx/agent-assist
- Documentation Agent Assist : https://docs.cloud.google.com/contact-center/ccai-platform/docs/Agent_Assist
- Guide de déploiement Agent Assist : https://discuss.google.dev/t/the-first-90-days-with-agent-assist-a-playbook-for-maximizing-adoption-and-roi/266760
- Cisco Webex Real-time Assist : https://help.webex.com/en-us/article/nlq1g9v
- Fireflies Live Assist : https://guide.fireflies.ai/articles/6032274417-what-is-fireflies-live-assist-get-real-time-suggestions-answers-and-notes-live-during-the-meeting
- Hedy : https://www.hedy.ai/post/ai-meeting-coach/
- Comparatif d'outils de coaching temps réel : https://trellus.ai/post/real-time-call-coaching
- Alternatives à Cluely : https://dupple.com/learn/cluely-alternatives
