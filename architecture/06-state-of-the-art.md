# 06 · State of the art

Summary of what the live-assistance market does. **Caution**: most figures come from the vendors themselves, so they are announced results, not independent measurements. The comparisons consulted are often published by competitors.

## Family 1 · Sales

These tools listen to the call and show the salesperson cards, answers or reminders while the prospect is on the line.

| Product | Particularities |
|---|---|
| Revenue.io (Moments) | Salesforce-native; triggers = customer phrases + CRM fields; works on calls, Zoom, Teams, Meet and in person; objection cards, question checklists, compliance reminders |
| Balto | Real-time guidance for call centers; scores each call; alerts the manager when the agent misses something |
| Nooks, Salesloft, Outreach (Kaia), Trellus, Spiky | Battlecards that appear when an objection or competitor is mentioned; manager-side listening and "whisper" coaching |
| Gong, Chorus | Mostly post-call analysis; criticized by competitors for lacking live features |

### Stories

- **The salesperson and the competitor (Revenue.io).** The customer says they are also looking at another solution and asks how the rollout would go. The tool displays prompts to ask for the deployment timeline, team needs and who will lead. The trigger is a customer phrase, plus CRM data.
- **RSC Health (Revenue.io).** The company adds the tool so its reps can answer difficult technical questions live and keep the same pitch across all calls. Announced: faster ramp-up of new hires.
- **The insurer (Balto).** Customer satisfaction from 75% to 94%, 50 seconds less per call, because agents find the information faster. An agent with thirty years in the job says she gained confidence.
- **The "good but not great" agent (Balto, flooring).** Her conversion rate reportedly doubled in a year, with no other change; another indicator cited: 144% more email address requests. Reminders of small forgotten steps weigh more than you would think.
- **Horizon Services (Balto).** Supervisors who used to listen to calls one by one; with the tool, mandatory compliance phrases, ramp-up from 6–8 weeks down to 4, quality up 5 to 10%, review of all flagged calls. The same flow serves live assistance and quality control.

## Family 2 · Customer support

| Product | Particularities |
|---|---|
| Google Agent Assist | Knowledge base article suggestions, generative version, proactive version that proposes search queries, live transcription, sentiment score, automatic summary |
| Cisco Webex Real-time Assist | Suggestions during voice calls and chat, with a link to the suggestion's source; can also trigger actions in the agent desktop |

### Story

A customer calls with a billing question. While they speak, the tool transcribes and suggests the matching article, which the agent can open or send. In a Google deployment guide, a manager shows that a precise article suggestion resolves these calls 45 seconds faster, and uses it to pass on the best practices of the top agents. Vendors also track which suggestions are used, modified or ignored, which reveals gaps in the knowledge base.

## Family 3 · General-purpose meetings

| Product | Particularities |
|---|---|
| Fireflies Live Assist | Live notes, transcription, suggestions and answers in a panel |
| Hedy | No bot, works in person and by phone; groups meetings of the same client by "topics"; memory across sessions; local processing option; automatic suggestions |
| Cluely | Discreet overlay on screen for calls and interviews, 20 to 40 dollars per month according to comparisons |
| Granola | Note-taking without a bot, no live assistance |
| Otter | Limited live captions; tip cards in the enterprise plan |

### Story

A Hedy test tells how it remembers that a client had confirmed a budget of 200,000 dollars in a previous meeting, and reminds the user of it at the time of the follow-up. Hedy holds the memory for a single person.

## Open-source or inspirational building blocks

- **Vexa**: bot that joins Meet, Teams or Zoom, live transcription with speakers, MCP server, self-hostable. Meetings are also compiled into text files in a repository. Ruled out as a base: the invited bot, and transcription is already covered otherwise. A source of inspiration for file-based storage.
- **Omi**: open-source pendant with an API, MCP server, webhooks for audio and transcripts.

## Lessons

1. The cases that work have a **precise trigger**: a customer phrase, a keyword, a forgotten step. None of them "thinks continuously".
2. The most useful content is **short** and drawn from **real conversations**. One vendor advises building objection cards from real calls: a short list covers almost everything.
3. All of them **measure** what is displayed, used, ignored.
4. **Clickable sources** on each suggestion allow verification without leaving the screen.
5. What is **rare**: a client context shared by several people, with emails, documents and history over time. I did not find it in the products examined, without being able to rule it out.

## Sources

- Revenue.io, Moments: https://www.revenue.io/moments
- RSC Health case: https://www.revenue.io/case-studies/real-time-guidance-enables-rsc-health-reps-to-answer-tough-questions-during-live-calls
- Balto, insurer: https://www.balto.ai/case-study/driving-insurance-companies-forward/
- Balto, NYPCC and Horizon: https://www.balto.ai/case-study/powering-people-driving-performance-nypccs-success-with-balto/
- Balto, flooring: https://www.balto.ai/case-study/transforming-sales-qa-and-customer-service-with-balto/
- Google Agent Assist: https://cloud.google.com/gemini-enterprise-cx/agent-assist
- Agent Assist documentation: https://docs.cloud.google.com/contact-center/ccai-platform/docs/Agent_Assist
- Agent Assist deployment guide: https://discuss.google.dev/t/the-first-90-days-with-agent-assist-a-playbook-for-maximizing-adoption-and-roi/266760
- Cisco Webex Real-time Assist: https://help.webex.com/en-us/article/nlq1g9v
- Fireflies Live Assist: https://guide.fireflies.ai/articles/6032274417-what-is-fireflies-live-assist-get-real-time-suggestions-answers-and-notes-live-during-the-meeting
- Hedy: https://www.hedy.ai/post/ai-meeting-coach/
- Comparison of real-time coaching tools: https://trellus.ai/post/real-time-call-coaching
- Cluely alternatives: https://dupple.com/learn/cluely-alternatives
