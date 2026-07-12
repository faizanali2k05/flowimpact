# GymPro n8n Automation Setup

Use `n8n-workflows/workflow.json` as the one workflow file to import into n8n.

## 1. Import the workflow

1. Open n8n.
2. Create a new workflow.
3. Use the workflow menu and choose **Import from File**.
4. Select `n8n-workflows/workflow.json`.
5. Save the workflow.

The workflow includes three webhook paths:

| Purpose | Webhook path |
| --- | --- |
| In-app AI chat | `/webhook/gympro/ai-chat` |
| App events and Expo push notifications | `/webhook/gympro/app-event` |
| WhatsApp/Instagram/social inbound AI | `/webhook/gympro/social-inbound` |

## 2. Configure n8n environment values

Set these in your n8n server environment or replace the HTTP Request nodes with your preferred credentials/nodes:

```bash
AI_CHAT_API_URL=https://your-ai-provider-endpoint
AI_CHAT_API_KEY=your-ai-provider-key
META_ACCESS_TOKEN=your-meta-token
SOCIAL_REPLY_URL=https://graph.facebook.com/your-reply-endpoint
```

Keep these values on the server. Do not put private AI, Meta, Supabase service-role, or n8n admin keys in the Expo app.

## 3. Test webhooks in n8n

Open a Webhook node, click **Listen for test event**, then send one of these requests to the Test URL.

AI chat body:

```json
{
  "userId": "user-id",
  "memberId": "member-id",
  "message": "Can I train legs if my knee hurts?",
  "context": {
    "goal": "fat loss",
    "healthFlags": ["knee pain"]
  }
}
```

App event body:

```json
{
  "eventType": "trainer_assigned",
  "actorId": "manager-id",
  "gymId": "gym-id",
  "memberId": "member-id",
  "trainerId": "trainer-id",
  "pushTokens": [],
  "data": {
    "memberName": "Ali Khan",
    "trainerName": "Sara Ahmed"
  }
}
```

Social inbound body:

```json
{
  "channel": "whatsapp",
  "from": "+923001234567",
  "message": "What are your monthly fees?",
  "replyUrl": "https://graph.facebook.com/your-reply-endpoint"
}
```

## 4. Activate and connect the app

After testing:

1. Activate the n8n workflow.
2. Copy your production webhook base URL. It usually looks like:

```text
https://your-n8n-domain.com
```

3. Add this to your Expo `.env`:

```bash
EXPO_PUBLIC_N8N_BASE_URL=https://your-n8n-domain.com
```

The app already calls:

```text
${EXPO_PUBLIC_N8N_BASE_URL}/webhook/gympro/ai-chat
${EXPO_PUBLIC_N8N_BASE_URL}/webhook/gympro/app-event
```

## 5. App integration points

The Expo client functions are in `lib/n8n.ts`:

- `sendAiChatMessage(input, jwt?)`
- `sendAppEvent(event, jwt?)`

Use `sendAiChatMessage` from the member AI chat screen.

Use `sendAppEvent` after important actions such as:

- member created
- trainer assigned
- health record updated
- weekly progress submitted
- fee status updated
- fee due reminder

Recommended event names:

```text
member_created
trainer_assigned
health_record_updated
progress_submitted
fee_updated
fee_due_reminder
```

## 6. Production security

For production, the safest flow is:

```text
Expo app -> Supabase Auth JWT -> Supabase Edge Function or API -> n8n webhook -> external service
```

That lets your backend check the user's role, gym tenant, subscription, and enabled modules before triggering automation.

Direct Expo-to-n8n calls are fine for prototypes and low-risk flows, but n8n webhooks should use header auth or JWT validation before you expose them publicly.
