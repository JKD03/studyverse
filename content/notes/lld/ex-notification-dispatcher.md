## Requirements (typical)

- Send a notification to a user through one or more channels: email, SMS, push (more later).
- Templates with variables; user preferences decide channels.
- Retries with backoff on transient failures; give up after N attempts.
- Non-blocking for callers; observable outcomes.

## Core model

```text
«interface» Channel { send(Message): SendResult }       ← EmailChannel, SmsChannel, PushChannel
RetryingChannel(Channel inner, RetryPolicy)            ← Decorator
TemplateRenderer
PreferenceService
Dispatcher(preferences, channelsByType, renderer, executor)
NotificationEvents (Observer): onSent, onFailed
```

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

## Extensibility

- **New channel** (Slack): implement `Channel`, register it — no edits to existing channels or the dispatcher (OCP).
- **Rate limiting per channel**: another decorator.
- **Batching/digests**: a channel decorator that buffers.

## Tests worth writing

- Preferences opt-out → no send.
- Transient failure twice then success → one result ok, three calls.
- Permanent failure → no retries.
- New fake channel registered and used without code changes.

## Discussion points

Idempotency to avoid duplicate sends, persistence of pending notifications across restarts, ordering guarantees, and moving to a queue-based distributed design (see the HLD notification case study).
