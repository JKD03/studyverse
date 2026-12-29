## How does a phone catch up after a tunnel?

Three messages arrive while the phone has no signal. A live connection alone has nowhere to put them, and reconnecting can repeat the last message.

Save messages with stable IDs and a conversation order. The phone can ask for everything after its last confirmed position and ignore duplicates.

## 0. What we're building

A chat system like WhatsApp, Messenger or Slack DMs: people send short messages to one person or a small group, and the other side sees them almost instantly. If the recipient is offline, the message waits and arrives (with a push notification) when they come back.

What makes chat different from most web apps is that it's **push-based and stateful**. A normal web request is client asks → server answers → connection closes. In chat, the *server* must send data to a client the moment someone else writes, so clients keep a long-lived connection open, and the server must know which connection belongs to which user.

Ways a server can push to a client:

| Technique | How | Verdict |
|---|---|---|
| Short polling | client asks "anything new?" every few seconds | wasteful, laggy |
| Long polling | client asks; server holds the request open until there's news | works, but reconnects constantly |
| Server-Sent Events | one-way stream server → client over HTTP | good for notifications, not two-way |
| **WebSocket** | full two-way connection kept open | the standard choice for chat |

## 1. Requirements

**Functional**: 1:1 and small group chats (≤ 100 members), send/receive text in real time, message history, online presence, delivered/read receipts, offline delivery when the user reconnects.
**Non-functional**: low latency (< 200 ms delivery when both online), no message loss, ordering within a conversation, high availability.
**Out of scope**: media transcoding details, end-to-end encryption internals (mention briefly), voice/video.

Also clarify: multiple devices per user (phone and laptop both receive messages)? How long is history kept? Are huge channels (100 000 members) in scope? (They change the fan-out design; see section 8.)

## 2. Estimates

50 M DAU × 40 messages/day = 2 × 10⁹ messages/day ≈ 23 000 messages/s (peak ~60 000). At ~200 B each: ~400 GB/day. Concurrent connections: maybe 10–20 M → hundreds of connection servers.

Further implications:

- **Storage**: 400 GB/day ≈ 150 TB/year before replication → a horizontally scalable store, with old messages moved to cheaper tiers.
- **Deliveries**: group messages multiply. If the average message goes to 3 recipients, that's ~70 000 deliveries/s average.
- **Connections**: at ~50 000–100 000 WebSocket connections per gateway server, 15 M concurrent users need roughly 150–300 gateways.

## 3. API and protocol

- WebSocket connection for real-time send/receive and receipts.
- REST for history: `GET /v1/conversations/{id}/messages?before=<messageId>&limit=50`.

Messages over the WebSocket are small JSON (or protobuf) frames:

```json
{ "type": "send", "clientMsgId": "c-81f2", "conversationId": "cv_19", "body": "on my way" }
{ "type": "ack", "clientMsgId": "c-81f2", "messageId": "7342918401928", "ts": "2026-11-09T10:15:02Z" }
{ "type": "message", "conversationId": "cv_19", "messageId": "7342918401928", "senderId": "u_7", "body": "on my way" }
{ "type": "receipt", "conversationId": "cv_19", "readUpTo": "7342918401928", "userId": "u_9" }
```

## 4. Data model

```text
conversations(id, type, created_at)
members(conversation_id, user_id, last_read_message_id)
messages(conversation_id PK, message_id SK, sender_id, body, created_at)
```

A wide-column store partitioned by `conversation_id` and sorted by `message_id` serves "latest N messages" efficiently. Message IDs should be **time-sortable and unique** (Snowflake-style), assigned by the server — client clocks are unreliable.

A second, denormalised table serves the inbox screen ("my conversations, most recent first"):

```text
user_conversations(user_id PK, last_message_at SK, conversation_id, last_message_preview, unread_count)
```

It's updated on every message for every member. That's extra writes, but it makes opening the app a single partition read instead of scanning every conversation.

**Very busy conversations**: a partition per conversation grows forever. Bucket it by time (`conversation_id#2026-11`) so partitions stay bounded, and read across buckets when scrolling back.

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

### The session store

A fast key-value store (Redis) maps `user_id → set of (device_id, gateway_id)`. Gateways register a device on connect, refresh it with heartbeats, and remove it on disconnect (with a TTL as a safety net if a gateway dies without cleaning up). Fan-out reads this map to know where to deliver.

### Connection gateways

- Gateways are the only stateful tier: each holds open sockets. Keep them thin (authenticate, route frames, push), with business logic in stateless services behind them.
- Load-balance new connections with least-connections; clients reconnect with exponential backoff and jitter so a gateway restart doesn't cause a reconnect storm.
- On deploy, drain gateways gradually and tell clients to reconnect elsewhere.

### Reconnect and sync

The client remembers the last `message_id` it saw per conversation (or a global sync cursor). On reconnect it asks "everything after X", so messages delivered while it was offline (or pushed to a gateway that crashed) are never lost. Real-time push is an optimisation on top of a reliable sync.

## 6. Presence and receipts

Presence = heartbeat from the client every ~30 s to the session store with a TTL; publish changes only to interested contacts (and throttle). Read receipts update `last_read_message_id` per member — much cheaper than per-message flags.

- **Presence at scale**: broadcasting every online/offline change to every contact is expensive for users with many contacts. Send presence only for conversations currently open on screen, batch updates, and show "last seen" lazily when a chat is opened.
- **Delivered vs read**: "delivered" can be acknowledged by the recipient's device automatically; "read" when the conversation is opened. Both are cursors per member, so a group of 100 stores 100 cursors, not 100 flags per message.
- **Typing indicators**: ephemeral, never stored, sent only to currently connected members, rate-limited.

## 7. Ordering, delivery and duplicates

- **Ordering**: the message service assigns IDs per conversation in order (or time-sortable IDs from a single sequencer per conversation partition). Clients sort by `message_id`, never by their own clock.
- **At-least-once delivery**: any step can be retried, so clients dedupe by `message_id`, and the server dedupes sends by `(sender_id, clientMsgId)`.
- **Persist before ack**: the sender's tick appears only after the message is durably stored, so a server crash can't lose an acknowledged message.

## 8. Groups and large channels

- **Small groups (≤ a few hundred)**: fan out on write: for each member, deliver (online) or notify (offline), and update their inbox row.
- **Large channels (thousands+)**: per-member fan-out on every message is too expensive. Store the message once; members pull channel messages when they open the channel, and only active viewers get real-time pushes. Unread counts become "messages since my cursor", computed on demand.

## 9. Multiple devices and encryption

Each device has its own connection and its own sync cursor; a message is delivered to all of a user's devices, and the read cursor syncs across them.

**End-to-end encryption** (Signal protocol) means the server only stores ciphertext: each device has keys, senders encrypt per recipient device, and features like server-side search become impossible. Mention it and its trade-offs; don't design the cryptography.

## 10. Media

Images and files go to object storage via a pre-signed upload URL; the chat message only carries a reference (`media_id`, thumbnail, size). Thumbnails are generated asynchronously; downloads go through a CDN with access-checked, short-lived URLs.

## 11. Bottlenecks and failures

- Gateway crash → clients reconnect to another gateway; nothing is lost because messages were persisted before ack and clients resync by cursor.
- Hot group chats → fan-out cost; batch and cap group size.
- Ordering → per-conversation IDs; clients display by `message_id`.
- Duplicate sends on retry → dedupe by `(sender, clientMsgId)`.
- Session store down → real-time delivery degrades to push notifications and sync-on-reconnect; messages are still stored.
- Database partition hot (very busy group) → time-bucketed partitions; cache recent messages.
- Push provider (APNs/FCM) slow → queue push jobs; they're best-effort anyway.

## Trade-offs to state

Persist-before-ack (durability) vs. latency; push presence vs. polling; storing per-message receipts vs. per-member cursors; fan-out on write for small groups vs. pull for large channels; end-to-end encryption vs. server-side features.

## Interview checklist

- Why WebSockets, and how the server finds a user's connection.
- The send path: dedupe id → persist → ack → fan-out → offline push.
- Data model partitioned by conversation, sorted by time-ordered id.
- Reconnect sync by cursor, so real-time push can fail safely.
- Presence and receipts as cheap, throttled, cursor-based state.

## In depth: delivery guarantees and fan-out

### Connection layer

Clients hold a WebSocket (or MQTT on mobile) to a **gateway** fleet. A session registry (Redis, or a consistent-hash ring) maps `user_id → gateway`. Gateways are stateless apart from their open sockets, so deploys must drain gradually and clients must reconnect with jittered backoff to avoid a reconnect storm.

### Message flow with guarantees

1. Client sends `{client_msg_id, conversation_id, body}`.
2. The chat service dedupes on `client_msg_id`, assigns a per-conversation **sequence number**, and writes the message durably.
3. Only then it acks the sender ("sent").
4. It publishes to the recipients' gateways (via pub/sub keyed by user or conversation). Online recipients get it immediately; their device acks ("delivered").
5. Offline recipients get a push notification; on reconnect, each device sends its last sequence number per conversation and syncs the gap.

Per-conversation sequence numbers give ordering and gap detection without global clocks; client message IDs make retries safe.

### Storage

A wide-column table keyed by `conversation_id`, clustered by sequence descending, serves "latest N messages" in one partition read. Very active conversations may need time-bucketed partitions (`conversation_id + month`) so partitions don't grow forever. Media goes to object storage; the message holds a reference.

### Group fan-out

Small groups: fan out on write to each member's inbox. Large groups and channels (thousands of members): store messages once per group and let members read the group stream (fan-out on read), pushing real-time events only to online members. Read receipts in large groups are aggregated or dropped.

### Presence and typing

Presence is heartbeats with TTL keys, published only to contacts who are currently online and subscribed, and rate-limited (people with thousands of contacts would otherwise generate a storm). Typing indicators are ephemeral, never stored, and throttled.

### Multi-device and encryption

Each device has its own sync cursor. With end-to-end encryption (Signal protocol), the server stores only ciphertext per device; search, previews and spam detection move to the client, and adding a new device needs key distribution.

