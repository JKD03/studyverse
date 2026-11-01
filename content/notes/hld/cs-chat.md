## 1. Requirements

**Functional**: 1:1 and small group chats (≤ 100 members), send/receive text in real time, message history, online presence, delivered/read receipts, offline delivery when the user reconnects.
**Non-functional**: low latency (< 200 ms delivery when both online), no message loss, ordering within a conversation, high availability.
**Out of scope**: media transcoding details, end-to-end encryption internals (mention briefly), voice/video.

## 2. Estimates

50 M DAU × 40 messages/day = 2 × 10⁹ messages/day ≈ 23 000 messages/s (peak ~60 000). At ~200 B each: ~400 GB/day. Concurrent connections: maybe 10–20 M → hundreds of connection servers.

## 3. API and protocol

- WebSocket connection for real-time send/receive and receipts.
- REST for history: `GET /v1/conversations/{id}/messages?before=<messageId>&limit=50`.

## 4. Data model

```text
conversations(id, type, created_at)
members(conversation_id, user_id, last_read_message_id)
messages(conversation_id PK, message_id SK, sender_id, body, created_at)
```

A wide-column store partitioned by `conversation_id` and sorted by `message_id` serves "latest N messages" efficiently. Message IDs should be **time-sortable and unique** (Snowflake-style), assigned by the server — client clocks are unreliable.

## 5. Architecture

```text
client ⇄ WebSocket gateway (chat server) ──▶ message service ──▶ messages DB
                    ▲                              │
                    │                              ▼
          presence/session store ◀── fan-out via pub/sub (per user channel)
                                              │
                                   offline → push notification service
```

**Sending a message**:
1. Client sends over its WebSocket with a client-generated `clientMsgId` (for dedupe on retry).
2. Message service assigns `message_id`, **persists**, then acknowledges the sender.
3. For each recipient, look up which gateway holds their connection (session store) and publish to it; that gateway pushes to the client.
4. If the recipient is offline, enqueue a push notification. When they reconnect, the client asks for messages after its last seen `message_id`.

## 6. Presence and receipts

Presence = heartbeat from the client every ~30 s to the session store with a TTL; publish changes only to interested contacts (and throttle). Read receipts update `last_read_message_id` per member — much cheaper than per-message flags.

## 7. Bottlenecks and failures

- Gateway crash → clients reconnect to another gateway; nothing is lost because messages were persisted before ack and clients resync by cursor.
- Hot group chats → fan-out cost; batch and cap group size.
- Ordering → per-conversation IDs; clients display by `message_id`.
- Duplicate sends on retry → dedupe by `(sender, clientMsgId)`.

## Trade-offs to state

Persist-before-ack (durability) vs. latency; push presence vs. polling; storing per-message receipts vs. per-member cursors.
