## 1. Requirements

**Functional**: upload/download files up to tens of GB; folders; sync across a user's devices; share with others; version history.
**Non-functional**: never lose data (high durability), resumable uploads on flaky networks, efficient sync (send only changes), reasonable consistency for metadata.

## 2. Estimates

50 M users, 10 GB average stored → 500 PB logical. Dedupe and compression reduce physical storage significantly. Uploads: 2 files/user/day ≈ 1 200 uploads/s.

## 3. Separate metadata from bytes

```text
metadata service (SQL): users, files, folders, versions, chunks, sharing ACLs
blob storage (S3-like): immutable chunks keyed by content hash
```

```text
files(file_id, owner_id, parent_folder_id, name, latest_version)
file_versions(file_id, version, size, created_at, chunk_list)   -- ordered chunk hashes
chunks(hash PK, size, storage_location, ref_count)
```

## 4. Upload flow (chunked, resumable)

1. Client splits the file into ~4 MB chunks and hashes each (SHA-256).
2. Client asks the metadata service which chunk hashes are new.
3. For new chunks, the service returns **pre-signed URLs**; the client uploads directly to blob storage (in parallel, resumable per chunk).
4. Client commits the new version: `{file_id, base_version, chunk_list}`.
5. The service creates the version atomically and emits a change event.

Content-addressed chunks give **deduplication** for free and make edits cheap: changing a few bytes re-uploads only the affected chunks.

## 5. Sync

Each device keeps a cursor into the user's change log (`changes(user_id, seq, file_id, version)`). Devices long-poll or hold a WebSocket to a notification service; on a change event they fetch metadata since their cursor and download missing chunks.

## 6. Conflicts

Commit with `base_version`. If the current version ≠ base (someone else changed it), reject the commit and let the client create a **conflicted copy** ("report (Ana's laptop).docx"). Never silently overwrite. Real-time co-editing is a different problem (OT/CRDTs) — out of scope.

## 7. Sharing and security

ACLs on files/folders; links with expiring tokens; pre-signed URLs are short-lived and scoped to one object; encryption at rest with managed keys.

## 8. Durability

Object storage replicates across zones (and optionally regions); keep chunks referenced by any version; garbage-collect unreferenced chunks after a grace period using `ref_count`.

## Trade-offs to state

Chunk size (dedupe granularity vs. metadata overhead), conflict copies vs. merging, strong metadata consistency vs. eventual blob replication.
