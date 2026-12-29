## Should a failed upload restart at 99 percent?

A large file takes an hour to upload. A brief connection drop near the end can wipe out almost an hour of work.

Split the file into numbered pieces and remember which ones arrived intact. Finish the file only when every required piece is present.

## 0. What we're building

A cloud file storage and sync service like Dropbox, Google Drive or OneDrive: users put files in a folder, the files are stored safely in the cloud, and every device the user owns stays in sync. Files can be shared with others and old versions restored.

The two halves of the problem are very different:

| | File **bytes** | File **metadata** |
|---|---|---|
| What | the contents (MB to GB per file) | names, folders, owners, versions, sharing |
| Size | enormous (petabytes) | small (KB per file) |
| Access | large sequential reads and writes | many small queries and transactional updates |
| Best store | object storage (S3, GCS) | relational database |

Keeping them separate is the central design decision. Bytes go straight between clients and object storage; your servers only handle metadata, which keeps them small and fast.

Key ideas you'll use: **chunking** (split files into blocks), **content hashing** (name each block by a hash of its contents), **pre-signed URLs** (let clients upload directly to object storage securely), and a **change log** for sync.

## 1. Requirements

**Functional**: upload/download files up to tens of GB; folders; sync across a user's devices; share with others; version history.
**Non-functional**: never lose data (high durability), resumable uploads on flaky networks, efficient sync (send only changes), reasonable consistency for metadata.

## 2. Estimates

50 M users, 10 GB average stored → 500 PB logical. Dedupe and compression reduce physical storage significantly. Uploads: 2 files/user/day ≈ 1 200 uploads/s.

More:

- **Metadata**: 50 M users × ~5 000 files × ~1 KB ≈ 250 TB of metadata rows across files, versions and chunk lists. Large, but a sharded relational store (by user or namespace) handles it.
- **Bandwidth**: 1 200 uploads/s × an average 2 MB ≈ 2.4 GB/s inbound, all of it direct to object storage, not through app servers.

## 3. Separate metadata from bytes

```text
metadata service (SQL): users, files, folders, versions, chunks, sharing ACLs
blob storage (S3-like): immutable chunks keyed by content hash
```

The metadata tables:

```text
files(file_id, owner_id, parent_folder_id, name, latest_version)
file_versions(file_id, version, size, created_at, chunk_list)   -- ordered chunk hashes
chunks(hash PK, size, storage_location, ref_count)
```

Folders are rows too (`parent_folder_id` makes a tree). Moving or renaming a folder is a single metadata update; no bytes move.

Shard metadata by user (or by "namespace", a shared folder's root), so a user's whole tree lives on one shard and moves are single-shard transactions.

## 4. Upload flow (chunked, resumable)

1. Client splits the file into ~4 MB chunks and hashes each (SHA-256).
2. Client asks the metadata service which chunk hashes are new.
3. For new chunks, the service returns **pre-signed URLs**; the client uploads directly to blob storage (in parallel, resumable per chunk).
4. Client commits the new version: `{file_id, base_version, chunk_list}`.
5. The service creates the version atomically and emits a change event.

Content-addressed chunks give **deduplication** for free and make edits cheap: changing a few bytes re-uploads only the affected chunks.

```text
report.pdf (10 MB) → chunks: h1 h2 h3        (4 MB, 4 MB, 2 MB)
edit page 9        → chunks: h1 h2 h4        only h4 is new → upload 2 MB, not 10
another user uploads the same file → all hashes already exist → upload nothing
```

**Pre-signed URLs**: the metadata service signs a URL that grants permission to PUT exactly one object for a few minutes. The client talks to object storage directly; your servers never touch the bytes, and nobody can upload anywhere else.

**Resumability**: if the connection drops after 7 of 10 chunks, the client asks again which hashes are missing and uploads only those.

### Fixed-size vs content-defined chunks

Fixed 4 MB blocks are simple, but inserting one byte near the start shifts every later block boundary, so every later chunk hash changes. **Content-defined chunking** (rolling hash, cut where the hash matches a pattern) places boundaries by content, so an insertion only changes the chunk around it. It costs CPU and variable chunk sizes; it's a deep-dive point, not a must.

## 5. Download flow

The client fetches metadata for the version it wants (the chunk list), gets pre-signed GET URLs (or a CDN URL) for each chunk, downloads them in parallel, verifies each chunk's hash, and reassembles the file. Popular shared files are served through a CDN.

## 6. Sync

Each device keeps a cursor into the user's change log (`changes(user_id, seq, file_id, version)`). Devices long-poll or hold a WebSocket to a notification service; on a change event they fetch metadata since their cursor and download missing chunks.

```text
laptop saves report.pdf → commit version 8 → change log: seq 1042 (report.pdf v8)
notification service pings the user's other devices: "something changed"
phone: "give me changes after seq 1037" → gets 1038..1042 → downloads only missing chunks
```

The notification is just a hint; the change log is the source of truth. A device that was offline for a week simply asks for everything after its old cursor.

The desktop client also needs a local index (path → file id, version, chunk hashes) and a file-system watcher, so it knows what changed locally without rehashing everything.

## 7. Conflicts

Commit with `base_version`. If the current version ≠ base (someone else changed it), reject the commit and let the client create a **conflicted copy** ("report (Ana's laptop).docx"). Never silently overwrite. Real-time co-editing is a different problem (OT/CRDTs) — out of scope.

This is optimistic concurrency control: no locks while editing; a conditional write at commit time.

```sql
UPDATE files SET latest_version = 9
WHERE file_id = $1 AND latest_version = 8;   -- 0 rows → someone else committed first → conflict
```

## 8. Sharing and security

ACLs on files/folders; links with expiring tokens; pre-signed URLs are short-lived and scoped to one object; encryption at rest with managed keys.

- **Shared folders** are their own namespace that appears in several users' trees; permissions (view, edit, owner) are checked on every metadata operation.
- **Public links** carry a random token, optional password and expiry, and can be revoked.
- **Dedupe across users** leaks information in theory (an attacker can test whether a file exists by its hash). Services often dedupe only within an account, or require proof of possession of the content.

## 9. Durability

Object storage replicates across zones (and optionally regions); keep chunks referenced by any version; garbage-collect unreferenced chunks after a grace period using `ref_count`.

- **Eleven nines** of durability comes from replication or erasure coding across devices and zones (erasure coding stores data plus parity fragments, e.g. 10 + 4, surviving any 4 lost fragments with only 40% overhead instead of 200% for 3 copies).
- **Version history and trash** protect against user mistakes and ransomware: deleted or overwritten versions stay restorable for 30+ days.
- **Garbage collection** is dangerous: a chunk with `ref_count = 0` might be referenced by a commit in progress. Mark it, wait a grace period, re-check, then delete.

## 10. Bottlenecks and failures

- **Metadata hot spots**: a shared folder with thousands of active editors concentrates writes on one shard; rate-limit and batch commits.
- **Huge folders**: listing a folder with a million files needs pagination and an index on `(parent_folder_id, name)`.
- **Large uploads**: multi-part uploads to object storage with parallel parts.
- **Notification service down**: devices fall back to periodic polling of the change log.
- **Client bugs**: the server validates every commit (hashes exist, chunk list matches size) because a buggy client could otherwise corrupt metadata for every device.

## Trade-offs to state

Chunk size (dedupe granularity vs. metadata overhead), conflict copies vs. merging, strong metadata consistency vs. eventual blob replication, dedupe across users vs. privacy.

## Interview checklist

- Metadata and bytes separated; clients upload directly with pre-signed URLs.
- Chunking + content hashing for resumability, delta sync and dedupe.
- A per-user change log with device cursors for sync.
- Optimistic concurrency with conflicted copies.
- Durability through replication/erasure coding, versioning and careful garbage collection.

## In depth: chunking, sync and durability

### Chunking

Split files into chunks (fixed 4 MB, or **content-defined chunking** using a rolling hash so inserting bytes near the start only changes nearby chunks). Each chunk is named by its SHA-256 hash:

- **Deduplication**: an identical chunk is stored once, across files and users.
- **Resumable uploads**: the client asks which chunks the server lacks and uploads only those.
- **Delta sync**: editing a large file re-uploads only changed chunks.

A file version is just an ordered list of chunk hashes in the metadata database.

### Metadata service

Stores the namespace tree (folders, files, versions, permissions) and is the real bottleneck: millions of small, strongly consistent operations. Shard it by user or namespace ID, keep each user's tree on one shard, and give every change a monotonically increasing journal ID per namespace so clients can ask "what changed since journal 18 442?".

### Sync protocol

1. Device A uploads missing chunks, then commits the new file version (with the version it was based on).
2. If the base version is stale, the commit is rejected as a conflict and the client saves a "conflicted copy".
3. The notification service pushes "namespace changed" to other devices (long poll or WebSocket).
4. Device B fetches the journal entries since its cursor and downloads missing chunks.

### Durability and cost

Object stores achieve 11 nines through replication or **erasure coding** (e.g. 10 data + 4 parity fragments spread across failure domains: survives any 4 losses at 1.4× overhead instead of 3×). Lifecycle policies move cold data to cheaper tiers. Deleted chunks are garbage-collected by reference counting or mark-and-sweep, after a grace period that supports undelete.

### Sharing and security

Permissions live in metadata and are checked on every access. Downloads use short-lived presigned URLs or a CDN with signed URLs, so file bytes never pass through app servers. Per-user encryption keys enable crypto-shredding but prevent cross-user deduplication; decide which matters more.

