## What should happen when email fails but SMS succeeds?

Retrying the whole notification sends the text twice. Giving up loses the email.

Track a separate delivery for each channel. Each can retry independently while a shared dispatcher decides which channels the recipient wants.

## The problem in plain words

Design the in-process component that sends notifications: given "tell user 42 that their order shipped", it decides which channels to use (email, SMS, push), renders the message for each channel, sends them without making the caller wait, retries temporary failures, and reports what happened.

This is the **low-level** version of the notification system: classes and their collaboration inside one service. (The HLD notification case study covers the distributed version with queues and providers.) It's a favourite because it showcases several patterns working together naturally:

| Concern | Pattern |
|---|---|
| Many channels, more coming | Strategy / a `Channel` interface (Open/Closed) |
| Retries, rate limiting, logging around sends | Decorator |
| Reacting to outcomes (metrics, audit, fallback) | Observer |
| Choosing the right channel object | Factory / registry |
| Not blocking callers | Producer–consumer with an executor |

## Requirements (typical)

- Send a notification to a user through one or more channels: email, SMS, push (more later).
- Templates with variables; user preferences decide channels.
- Retries with backoff on transient failures; give up after N attempts.
- Non-blocking for callers; observable outcomes.

Clarify: is order between notifications important? Must notifications survive a process restart? (If yes, they need persistence or a queue, which pushes towards the HLD design.) Are there priorities (OTP codes before marketing)?

## Core model

```text
«interface» Channel { send(Message): SendResult }       ← EmailChannel, SmsChannel, PushChannel
RetryingChannel(Channel inner, RetryPolicy)            ← Decorator
TemplateRenderer
PreferenceService
Dispatcher(preferences, channelsByType, renderer, executor)
NotificationEvents (Observer): onSent, onFailed
```

The message and result types:

```python
from dataclasses import dataclass
from enum import Enum, auto
from typing import Protocol

class ChannelType(Enum):
    EMAIL = auto(); SMS = auto(); PUSH = auto()

@dataclass(frozen=True)
class Message:
    id: str                 # idempotency / tracing id
    user_id: str
    channel: ChannelType
    to: str                 # address, phone number or device token
    subject: str | None
    body: str

@dataclass(frozen=True)
class SendResult:
    ok: bool
    retryable: bool = False
    error: str | None = None

class Channel(Protocol):
    def send(self, message: Message) -> SendResult: ...
```

`SendResult` distinguishes **retryable** failures (timeout, provider 5xx, rate limited) from **permanent** ones (invalid phone number, unsubscribed address). Retrying a permanent failure only wastes time and money.

```java
public interface Channel { SendResult send(Message m); }

public record SendResult(boolean ok, boolean retryable, String error) {
    static SendResult success() { return new SendResult(true, false, null); }
    static SendResult transientFailure(String e) { return new SendResult(false, true, e); }
    static SendResult permanentFailure(String e) { return new SendResult(false, false, e); }
}

public final class SmsChannel implements Channel {
    private final SmsProviderClient client;            // injected adapter around a vendor SDK
    public SmsChannel(SmsProviderClient client) { this.client = client; }
    public SendResult send(Message m) {
        try {
            client.send(m.to(), m.body());
            return SendResult.success();
        } catch (ProviderTimeoutException e) {
            return SendResult.transientFailure("timeout");
        } catch (InvalidNumberException e) {
            return SendResult.permanentFailure("invalid number");
        }
    }
}
```

Each concrete channel is also an **Adapter**: it translates the vendor SDK's API and exceptions into our `Channel` interface and `SendResult` vocabulary.

## Decorator for retries

```python
class RetryingChannel:
    def __init__(self, inner, attempts=3, base_delay=0.5, sleep=time.sleep):
        self.inner, self.attempts, self.base_delay, self.sleep = inner, attempts, base_delay, sleep

    def send(self, message):
        for attempt in range(1, self.attempts + 1):
            result = self.inner.send(message)
            if result.ok or not result.retryable:
                return result
            if attempt < self.attempts:
                self.sleep(self.base_delay * 2 ** (attempt - 1))   # exponential backoff
        return result
```

Injecting `sleep` keeps tests instant.

Other decorators with the same shape:

```python
class LoggingChannel:
    def __init__(self, inner, log): self.inner, self.log = inner, log
    def send(self, message):
        result = self.inner.send(message)
        self.log.info("sent", id=message.id, channel=message.channel.name, ok=result.ok, error=result.error)
        return result

class RateLimitedChannel:
    def __init__(self, inner, bucket): self.inner, self.bucket = inner, bucket
    def send(self, message):
        if not self.bucket.allow():
            return SendResult(ok=False, retryable=True, error="rate limited")
        return self.inner.send(message)

sms = LoggingChannel(RetryingChannel(RateLimitedChannel(SmsChannel(client), TokenBucket(10, 10))), log)
```

The order of wrapping matters and is a design decision: here, every retry attempt passes through the rate limiter, and logging records the final outcome once.

## Dispatcher

```python
class Dispatcher:
    def __init__(self, prefs, channels, renderer, executor, events):
        ...

    def notify(self, user_id, template_id, data):
        channels = self.prefs.channels_for(user_id, template_id)
        for kind in channels:
            message = self.renderer.render(template_id, kind, data)
            self.executor.submit(self._send, self.channels[kind], message)

    def _send(self, channel, message):
        result = channel.send(message)
        (self.events.on_sent if result.ok else self.events.on_failed)(message, result)
```

The executor is a bounded worker pool (producer–consumer). Callers return immediately.

### Templates and preferences

```python
class TemplateRenderer:
    def __init__(self, templates):       # (template_id, channel) → template object
        self.templates = templates
    def render(self, template_id, channel, data):
        t = self.templates[(template_id, channel)]
        return t.subject.format(**data) if t.subject else None, t.body.format(**data)

class PreferenceService:
    def channels_for(self, user_id, template_id):
        prefs = self.repo.load(user_id)
        category = CATEGORY_OF[template_id]                 # e.g. "security", "marketing"
        if category == "security":
            return [ChannelType.EMAIL, ChannelType.SMS]     # mandatory, ignores opt-outs
        return [c for c in prefs.enabled_channels(category)]
```

Rendering failures (a missing variable) should be caught when templates are created or deployed, not at 3 a.m. when the first notification goes out.

### Observing outcomes

```python
class NotificationEvents:
    def __init__(self):
        self._sent, self._failed = [], []
    def subscribe_sent(self, fn): self._sent.append(fn)
    def subscribe_failed(self, fn): self._failed.append(fn)
    def on_sent(self, message, result):
        for fn in self._sent: fn(message, result)
    def on_failed(self, message, result):
        for fn in self._failed: fn(message, result)

events.subscribe_sent(metrics.count_sent)
events.subscribe_failed(metrics.count_failed)
events.subscribe_failed(fallback_to_email)        # e.g. push failed → try email
```

The dispatcher doesn't know about metrics, audit logs or fallbacks; it just announces outcomes.

## Extensibility

- **New channel** (Slack): implement `Channel`, register it — no edits to existing channels or the dispatcher (OCP).
- **Rate limiting per channel**: another decorator.
- **Batching/digests**: a channel decorator that buffers.
- **Priorities**: separate executors (or priority queues) for critical and bulk notifications.
- **Persistence**: write each message to a store before submitting, mark it sent after; on restart, resubmit unsent ones (the outbox idea).

## Concurrency notes

- Channels must be thread-safe (or one instance per worker), since several workers call them at once.
- The executor's queue is bounded; when it's full, the dispatcher should either block briefly, reject with an error, or drop low-priority work, by explicit policy.
- Shutting down: stop accepting new work, let the executor drain, then exit.

## Tests worth writing

- Preferences opt-out → no send.
- Transient failure twice then success → one result ok, three calls.
- Permanent failure → no retries.
- New fake channel registered and used without code changes.
- With a synchronous fake executor, `notify` sends on every preferred channel and fires `on_sent` for each.

```python
class FlakyChannel:
    def __init__(self, failures): self.calls, self.failures = 0, failures
    def send(self, m):
        self.calls += 1
        return SendResult(ok=self.calls > self.failures, retryable=True)

def test_retries_until_success():
    inner = FlakyChannel(failures=2)
    ch = RetryingChannel(inner, attempts=3, sleep=lambda s: None)
    assert ch.send(msg()).ok and inner.calls == 3
```

## Discussion points

Idempotency to avoid duplicate sends, persistence of pending notifications across restarts, ordering guarantees, and moving to a queue-based distributed design (see the HLD notification case study).

## In depth: a notification dispatcher walkthrough

### Interfaces

```python
from abc import ABC, abstractmethod

class Channel(ABC):
    name: str
    @abstractmethod
    def send(self, user, message) -> None: ...

class RetryingChannel(Channel):
    def __init__(self, inner, attempts=3, sleep=lambda s: None):
        self.inner, self.attempts, self.sleep = inner, attempts, sleep
        self.name = inner.name

    def send(self, user, message):
        for attempt in range(self.attempts):
            try:
                return self.inner.send(user, message)
            except ConnectionError:
                if attempt == self.attempts - 1:
                    raise
                self.sleep(2 ** attempt)        # injectable for tests

class Dispatcher:
    def __init__(self, channels, preferences, dedupe):
        self.channels = {c.name: c for c in channels}
        self.preferences, self.dedupe = preferences, dedupe

    def notify(self, event_id, user, message):
        for name in self.preferences.channels_for(user, message.category):
            key = (event_id, user.id, name)
            if self.dedupe.seen(key):
                continue
            self.channels[name].send(user, message)
            self.dedupe.mark(key)
```

### Design points

- **Channels as plug-ins** (strategy + registry): adding WhatsApp is one class.
- **Decorators** for cross-cutting behaviour: retries, logging, metrics, rate limiting, provider failover (a composite that tries a list of channels).
- **Preferences and policies** as separate filters before sending: opt-outs, quiet hours, per-user rate limits.
- **Templates** rendered per channel and locale by a separate renderer.
- **Async delivery**: an in-memory or persistent queue per priority with a worker pool; OTPs bypass bulk queues.
- **Idempotency**: dedupe keys so retries and duplicate events don't double-send.
- **Shutdown**: stop accepting, drain or persist queued work, then stop workers.

### Tests to write

Preference filtering, dedupe on repeat events, retry then success, retry exhaustion to a dead-letter store, failover to a secondary provider, priority ordering, and concurrent dispatches.

## Common mistakes

- A `send` method with `if channel == "email" … elif "sms" …`.
- Retrying inside every channel class (duplicated logic) instead of one decorator.
- Blocking the caller's thread on slow providers.
- Treating every failure as retryable.

## Recap

- `Channel` interface + adapters per vendor; decorators for retries, limits and logging.
- Preferences and templates decide what is sent where.
- An executor makes sending asynchronous; observers handle outcomes.
- Distinguish transient from permanent failures; inject sleep and clocks for fast tests.
