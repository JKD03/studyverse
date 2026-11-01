## 1. Requirements

**Functional**: other services request notifications to users across push (APNs/FCM), email and SMS; templates with variables; user preferences (opt-outs per channel/category, quiet hours); scheduled sends; delivery status.
**Non-functional**: at-least-once delivery without user-visible duplicates, high throughput bursts (marketing campaigns), isolation between channels, observability of delivery rates.

## 2. Estimates

10 M notifications/day typical (~120/s), campaign bursts of 1 M in minutes (~10 000/s). Providers impose their own rate limits — the system must smooth bursts.

## 3. API

```http
POST /v1/notifications
{ "userId": "...", "category": "order_update", "template": "order_shipped",
  "data": { "orderId": "A12" }, "channels": ["push", "email"], "idempotencyKey": "order-A12-shipped" }
→ 202 { "notificationId": "..." }
```

Return **202 Accepted**: work happens asynchronously.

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

## 5. Data model

```text
notifications(id, user_id, category, template, data, status, created_at, idempotency_key UNIQUE)
deliveries(notification_id, channel, status, provider_message_id, attempts, last_error)
preferences(user_id, category, channel, enabled)
device_tokens(user_id, platform, token, updated_at)
```

## 6. Correctness details

- **Idempotency key** at the API prevents duplicate requests from producers.
- **Dedupe at send time**: workers record `(notification_id, channel)` as sent before/after calling the provider with conditional writes; at-least-once delivery means a rare duplicate is still possible if a worker dies right after the provider call — acknowledge this honestly.
- **Invalid device tokens** returned by APNs/FCM are deleted.
- **Preferences enforced server-side** before rendering.

## 7. Bottlenecks and failures

Campaign bursts → queues absorb them; autoscale workers on queue depth. Provider outage → retries with backoff, circuit breaker, fallback channel if allowed. Template errors → validate at publish time.

## Trade-offs to state

Async 202 vs. synchronous confirmation; per-channel isolation vs. simplicity; duplicates vs. loss under at-least-once delivery.
