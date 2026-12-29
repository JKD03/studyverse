## Why did one order trigger three texts?

A worker sends a message, then stops before saving the receipt. Its replacement sees unfinished work and sends it again.

Give each intended delivery a stable identity and track its outcome. Use that identity with a provider that recognizes retries, and check the user’s channel preferences before sending.

## 0. What we're building

A notification service is the shared platform that every other part of a company uses to reach users: "your order shipped" (push), "reset your password" (email), "your login code is 482913" (SMS), "Ana commented on your post" (in-app). Instead of each team integrating with Apple, Google, an email provider and an SMS provider separately, they call one internal API and the notification service handles templates, preferences, retries, rate limits and tracking.

The delivery channels and who actually delivers them:

| Channel | Delivered by | Notes |
|---|---|---|
| iOS push | Apple Push Notification service (APNs) | needs a device token; best-effort, no delivery guarantee |
| Android push | Firebase Cloud Messaging (FCM) | same idea |
| Email | an email provider (SES, SendGrid, Mailgun) | deliverability, spam rules, unsubscribe links |
| SMS | an SMS gateway (Twilio, etc.) | expensive per message; country rules |
| In-app / web | your own store + WebSocket or polling | a "bell" inbox inside the product |

The service never talks to phones directly; it talks to these providers, each with its own API, limits and failure modes. That's why isolation and retries matter so much here.

## 1. Requirements

**Functional**: other services request notifications to users across push (APNs/FCM), email and SMS; templates with variables; user preferences (opt-outs per channel/category, quiet hours); scheduled sends; delivery status.
**Non-functional**: at-least-once delivery without user-visible duplicates, high throughput bursts (marketing campaigns), isolation between channels, observability of delivery rates.

Priorities differ by type, and the design should reflect it:

- **Transactional / critical** (password reset, OTP, payment alerts): must be fast and reliable; usually can't be opted out of.
- **Social / product** (likes, comments, reminders): should respect preferences, quiet hours and batching.
- **Marketing** (campaigns): huge bursts, lowest priority, strict opt-in and unsubscribe rules.

## 2. Estimates

10 M notifications/day typical (~120/s), campaign bursts of 1 M in minutes (~10 000/s). Providers impose their own rate limits — the system must smooth bursts.

Storage is modest: 10 M notification records/day × ~1 KB ≈ 10 GB/day, kept for 30–90 days for status and debugging, then archived.

## 3. API

```http
POST /v1/notifications
{ "userId": "...", "category": "order_update", "template": "order_shipped",
  "data": { "orderId": "A12" }, "channels": ["push", "email"], "idempotencyKey": "order-A12-shipped" }
→ 202 { "notificationId": "..." }
```

Return **202 Accepted**: work happens asynchronously.

Other endpoints: `GET /v1/notifications/{id}` for status; `PUT /v1/users/{id}/preferences`; a bulk/campaign endpoint that takes a segment (a query or a list of user ids) instead of one user.

## 4. Architecture

```text
producers → notification API → validate + idempotency check
                         → preferences & quiet hours → render template
                         → per-channel queues: [push] [email] [sms]
                                    │        │        │
                               push workers  email workers  sms workers → providers
                                    └────── delivery status → status store / analytics
                                    └────── failures → retry with backoff → DLQ
```

- **Separate queues per channel** so an email provider outage doesn't block push.
- **Workers rate-limit** to provider quotas (token bucket per provider).
- **Scheduled sends**: store with `send_at`; a scheduler enqueues when due.

### Priority lanes

Within each channel, use separate queues (or topics) for **critical**, **normal** and **bulk** traffic, with dedicated workers for critical. A 5-million-user marketing blast must never delay someone's login code.

### The request lifecycle

1. **Accept**: validate the payload, check the idempotency key, store the notification as `accepted`, return 202.
2. **Decide**: load the user's preferences, quiet hours, time zone and device tokens. Drop channels the user disabled; delay non-critical sends during quiet hours.
3. **Render**: fill the template for each channel and the user's locale (push: title + short body; email: subject + HTML + plain text; SMS: ≤ 160 characters where possible).
4. **Enqueue** one delivery job per channel (and per device for push).
5. **Deliver**: workers call the provider within rate limits; record the provider's message id and status.
6. **Track**: provider callbacks (bounces, opens, clicks, delivery receipts) update the delivery record.

## 5. Data model

```text
notifications(id, user_id, category, template, data, status, created_at, idempotency_key UNIQUE)
deliveries(notification_id, channel, status, provider_message_id, attempts, last_error)
preferences(user_id, category, channel, enabled)
device_tokens(user_id, platform, token, updated_at)
templates(name, channel, locale, version, subject, body)
```

Templates are versioned, so a change can be previewed, rolled out and rolled back, and every delivery records which version it used.

## 6. Correctness details

- **Idempotency key** at the API prevents duplicate requests from producers.
- **Dedupe at send time**: workers record `(notification_id, channel)` as sent before/after calling the provider with conditional writes; at-least-once delivery means a rare duplicate is still possible if a worker dies right after the provider call — acknowledge this honestly.
- **Invalid device tokens** returned by APNs/FCM are deleted.
- **Preferences enforced server-side** before rendering.

Some providers accept their own idempotency keys (passing `notification_id` through), which closes most of the duplicate window.

## 7. User experience rules

- **Batching / digests**: "Ana and 14 others liked your post" instead of 15 pushes. Hold social notifications for a short window and merge by `(user, category, object)`.
- **Frequency caps**: at most N marketing messages per user per day/week.
- **Quiet hours** in the user's own time zone; critical messages may bypass them.
- **Collapse keys**: push providers can replace an older, unread notification with a newer one (e.g. updated delivery ETA).
- **Unsubscribe** links in every marketing email (legally required in many countries), processed immediately.

## 8. Campaigns at scale

A campaign is "send template X to segment Y at time T":

```text
campaign scheduler → resolve segment in batches (e.g. 10 000 user ids per job)
                   → bulk queue → workers apply preferences, render, enqueue per-channel jobs
                   → provider rate limits shape the actual send speed
```

Throttle deliberately: sending 5 M pushes at once can overload your own backend when users tap them simultaneously. Spreading a campaign over 30–60 minutes is often a product requirement, not just a technical one.

## 9. Bottlenecks and failures

Campaign bursts → queues absorb them; autoscale workers on queue depth. Provider outage → retries with backoff, circuit breaker, fallback channel if allowed. Template errors → validate at publish time.

More failure modes:

- **Poison messages** (a template that always fails to render for some data) → DLQ after N attempts, alert, fix, replay.
- **Provider throttling** (`429`s) → slow the worker's token bucket down adaptively.
- **Email reputation** → monitor bounce and complaint rates; stop sending to addresses that hard-bounce; separate IPs/domains for transactional and marketing mail.
- **SMS cost and fraud** → rate-limit OTP requests per phone number and IP; block premium-rate destinations ("SMS pumping" fraud).

## 10. Observability

Track per channel, category and provider: accepted → sent → delivered → opened rates, latency from request to provider acceptance, queue depth and age, retries, DLQ size, and invalid-token rates. A sudden drop in delivery rate for one provider should page someone; a drop in open rate after a template change should alert the owning team.

## Trade-offs to state

Async 202 vs. synchronous confirmation; per-channel isolation vs. simplicity; duplicates vs. loss under at-least-once delivery; immediacy vs. batching (fewer, better notifications).

## Interview checklist

- A single async API with idempotency keys.
- Preferences, quiet hours and templates applied before sending.
- Per-channel, per-priority queues with rate-limited workers.
- Retries with backoff, DLQs, and honest at-least-once semantics.
- Provider callbacks for status, and metrics on the whole funnel.

## In depth: reliable multi-channel delivery

### Pipeline

```text
event (order shipped)
  → notification service: who? which template? preferences? quiet hours? dedupe?
  → per-channel priority queues (push, email, SMS, in-app)
  → channel workers → providers (APNs/FCM, SES/SendGrid, Twilio)
  → delivery status events → analytics + retries
```

### Correctness concerns

- **Idempotency**: dedupe on `(event_id, user_id, channel)` before sending, because upstream events and queue redeliveries both duplicate.
- **Priorities**: OTPs and security alerts go through a separate high-priority lane with reserved capacity, so a 10-million-user marketing campaign can't delay a login code.
- **Preferences and consent**: opt-outs per channel and category, unsubscribe links (legally required for marketing email), regional rules, quiet hours in the user's time zone.
- **Rate limits**: per user (avoid fatigue), per provider (avoid throttling) and per campaign.

### Provider realities

Providers time out, throttle and fail. Retry with backoff, fail over to a secondary provider for critical messages, and treat a timeout as "unknown" (the message may have been sent), so prefer providers that accept idempotency keys. Process feedback: remove invalid push tokens, suppress hard-bounced email addresses, and handle SMS opt-out keywords. Email deliverability depends on SPF, DKIM and DMARC plus a good sender reputation.

### Scheduling and digests

Scheduled sends are stored with a due time and bucketed by minute; a scheduler scans due buckets and enqueues. Digests ("12 people liked your post") buffer events per user for a window and render one notification.

### Templates

Store versioned, localised templates outside code, render with variables at send time, and preview them. Keep payloads within limits (APNs 4 KB).

### Observability

Track sent, delivered, opened, clicked, bounced and failed per channel and template; alert on provider error rates and queue lag. A dashboard of "time from event to delivery" per priority lane shows whether OTPs are meeting their latency target.

