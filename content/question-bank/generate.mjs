/**
 * Generates bank.json + seeds/question-bank.sql from knowledge cards.
 * Run: node content/question-bank/generate.mjs
 */
import { writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')
const BANK_VERSION = '1.0.0'

/** @typedef {{ id: string, groupId: string, title: string, focus: string, correctFact: string, misconception: string, signals: string[], distractors: string[], steps: string[], weights: {best:string,good:string,weak:string,bad:string} }} Card */

/** @type {Card[]} */
const cards = [
  { id: 'networking.latency-throughput', groupId: 'networking', title: 'Latency vs throughput', focus: 'delay versus capacity',
    correctFact: 'Latency is per-request delay; throughput is completed work per time.',
    misconception: 'Raising bandwidth always removes latency on every path.',
    signals: ['Percentile latency (p95/p99)', 'Completed requests per second', 'Queue and link saturation'],
    distractors: ['Office thermostat readings', 'CSS bundle gzip level only', 'Marketing campaign colors'],
    steps: ['Confirm load and success rate are stable', 'Compare latency percentiles with saturation', 'Isolate the slow stage or lock', 'Fix the bottleneck and remeasure tails'],
    weights: { best: 'Profile queueing and critical-path waits', good: 'Scale a contended shared resource carefully', weak: 'Increase payload size without measuring', bad: 'Disable timeouts so slow calls never fail' } },
  { id: 'networking.protocols', groupId: 'networking', title: 'Transport protocols', focus: 'TCP UDP and app protocols',
    correctFact: 'TCP prioritizes reliable ordered delivery; UDP favors timely best-effort datagrams.',
    misconception: 'TCP is always lower latency than UDP on lossy networks.',
    signals: ['Loss tolerance of the workload', 'Need for multiplexing', 'Proxy and client ecosystem support'],
    distractors: ['IDE theme preference', 'Cable jacket color', 'Desk chair height'],
    steps: ['Capture latency and reliability constraints', 'Survey library and proxy support', 'Prototype serialization cost', 'Standardize with documented exceptions'],
    weights: { best: 'Match transport to loss and ordering needs', good: 'Terminate TLS at a hardened L7 proxy intentionally', weak: 'Assume HTTP/1.1 is obsolete for every case', bad: 'Ignore head-of-line blocking entirely' } },
  { id: 'networking.connection-management', groupId: 'networking', title: 'Connection management', focus: 'pooling keep-alives lifecycle',
    correctFact: 'Reusing pooled connections amortizes TCP/TLS setup under load.',
    misconception: 'Unbounded connection pools cannot harm file descriptors or dependencies.',
    signals: ['Connect vs wait time in pools', 'Active connection counts', 'Idle and connect timeouts'],
    distractors: ['Mouse DPI setting', 'Slide deck font', 'Snack preference'],
    steps: ['Measure connect, wait, and active connections', 'Cap pools from dependency capacity', 'Add timeouts and breakers', 'Burst-test and watch dependency errors'],
    weights: { best: 'Bound pools and set explicit timeouts', good: 'Prefer keep-alive reuse where safe', weak: 'Open a fresh TLS session per call', bad: 'Never recycle sockets after errors' } },
  { id: 'storage.durability', groupId: 'storage', title: 'Durability', focus: 'replication failure domains',
    correctFact: 'Durability requires redundant persistence across failure domains before acknowledging critical writes.',
    misconception: 'Acknowledging a write in memory alone is durable enough for ledgers.',
    signals: ['Replication/erasure coding across AZs', 'Checksum verification', 'Immutable versioning'],
    distractors: ['Single laptop SSD as sole copy', 'UI animation polish', 'Random emoji in filenames'],
    steps: ['Define failure domains and loss targets', 'Map ack semantics to media', 'Inject failures and recover', 'Publish RPO evidence'],
    weights: { best: 'Multi-AZ durable replication before ack', good: 'Regular restore drills', weak: 'Single-disk RAID myths without domain diversity', bad: 'Ack on volatile cache only' } },
  { id: 'storage.access-patterns', groupId: 'storage', title: 'Access patterns', focus: 'sequential random object block',
    correctFact: 'Sequential large reads favor throughput-oriented layouts; random small I/O needs different optimization.',
    misconception: 'Object storage is always ideal for frequent tiny partial updates.',
    signals: ['Read/write size distribution', 'Need for POSIX locking', 'Key/object vs block API'],
    distractors: ['CEO favorite color', 'Cafe Wi-Fi name', 'Sticker count on laptops'],
    steps: ['Characterize sizes and locality', 'Map consistency needs', 'Choose storage class', 'Benchmark with realistic traces'],
    weights: { best: 'Align layout to sequential vs random access', good: 'Use immutable objects when CDN-friendly', weak: 'Force OLTP indexes on bulk video bytes', bad: 'Rewrite entire objects on every tiny append without need' } },
  { id: 'storage.replication', groupId: 'storage', title: 'Replication strategies', focus: 'sync async failover',
    correctFact: 'Synchronous replication strengthens ack durability at higher write latency cost.',
    misconception: 'Async replicas never risk losing recent data on failover.',
    signals: ['Sync vs async mode', 'Lag thresholds', 'Encryption in transit'],
    distractors: ['Bastion wallpaper', 'Coffee roast level', 'Badge lanyard color'],
    steps: ['Drain or pause primary writes', 'Confirm replica catch-up', 'Promote and redirect clients', 'Validate data and monitor'],
    weights: { best: 'Treat lag as data-loss risk on async failover', good: 'Monitor replication delay continuously', weak: 'Fail over without checking lag', bad: 'Assume async equals zero RPO' } },
  { id: 'caching.placement', groupId: 'caching', title: 'Cache placement', focus: 'client CDN app datastore layers',
    correctFact: 'Cache layers should sit where hit ratio and invalidation complexity justify the complexity.',
    misconception: 'Caching every layer with the same key design always improves correctness.',
    signals: ['Hit ratio by layer', 'Invalidation path clarity', 'TTL suitability'],
    distractors: ['Random cache keys per request', 'Caching authorization decisions forever without review', 'Ignoring stampede risk'],
    steps: ['Identify expensive recomputation', 'Pick the narrowest useful layer', 'Design keys and TTLs', 'Measure hit ratio and correctness'],
    weights: { best: 'Cache stable, expensive read results near callers', good: 'Use CDN for public static assets', weak: 'Cache highly personalized private data at shared edges casually', bad: 'Skip invalidation design entirely' } },
  { id: 'caching.invalidation', groupId: 'caching', title: 'Invalidation', focus: 'TTL purge write policies',
    correctFact: 'Invalidation strategy must match freshness requirements and write paths.',
    misconception: 'Infinite TTL with no purge path is fine if the UI looks fast.',
    signals: ['TTL vs explicit purge', 'Write-through vs write-back', 'Versioned keys'],
    distractors: ['Deleting unrelated logs', 'Restarting laptops daily', 'Changing CSS variables'],
    steps: ['State freshness requirements', 'Choose TTL and/or explicit invalidation', 'Instrument stale-read incidents', 'Tune after measuring'],
    weights: { best: 'Pair TTLs with explicit invalidation for mutable data', good: 'Version keys on breaking content changes', weak: 'Rely only on hope', bad: 'Serve forever-stale sensitive prices' } },
  { id: 'caching.stampede', groupId: 'caching', title: 'Stampede & thundering herd', focus: 'miss bursts origin protection',
    correctFact: 'Stampede control limits concurrent origin recomputation on a miss.',
    misconception: 'More concurrent cache fillers always make misses faster and safer.',
    signals: ['Singleflight/locking on miss', 'Soft TTL refresh', 'Origin concurrency caps'],
    distractors: ['Disabling the cache under load', 'Infinite retries without jitter', 'Synchronized expiry for all keys'],
    steps: ['Detect synchronized expiry patterns', 'Add request coalescing', 'Add jittered TTLs', 'Load test miss storms'],
    weights: { best: 'Coalesce concurrent misses for one key', good: 'Jitter expirations', weak: 'Let every instance hit origin at once', bad: 'Synchronize TTLs to the same instant' } },
  { id: 'databases.indexing', groupId: 'databases', title: 'Indexing', focus: 'primary secondary query plans',
    correctFact: 'Indexes speed targeted lookups at write and storage cost.',
    misconception: 'Adding every possible secondary index only helps and never hurts writes.',
    signals: ['Query predicates and selectivity', 'Write amplification', 'Explain plans'],
    distractors: ['Index on a column never filtered', 'Duplicate indexes with same leading columns', 'Ignoring maintenance windows'],
    steps: ['Capture slow queries', 'Inspect plans and selectivity', 'Add or adjust indexes', 'Measure read gain vs write cost'],
    weights: { best: 'Index high-selectivity filters used in hot queries', good: 'Cover frequent projections when justified', weak: 'Index low-selectivity boolean flags blindly', bad: 'Never review unused indexes' } },
  { id: 'databases.transactions', groupId: 'databases', title: 'Transactions', focus: 'ACID isolation boundaries',
    correctFact: 'Transaction boundaries should match the business atomic unit without holding locks too long.',
    misconception: 'Serializing the entire user session in one DB transaction is always best.',
    signals: ['Isolation level needs', 'Lock duration', 'Idempotent retries'],
    distractors: ['UI spinner color', 'ORM logo', 'Table name poetry'],
    steps: ['Define atomic business invariants', 'Keep transactions short', 'Choose isolation deliberately', 'Test concurrent interleavings'],
    weights: { best: 'Keep transactions short around invariants', good: 'Use idempotency keys for retries', weak: 'Hold locks while calling remote HTTP', bad: 'Ignore isolation anomalies in money flows' } },
  { id: 'databases.sharding', groupId: 'databases', title: 'Sharding', focus: 'partition keys hotspots',
    correctFact: 'Shard keys should spread load while keeping related queries local.',
    misconception: 'Any random UUID shard key automatically fixes hot partitions and cross-shard joins.',
    signals: ['Partition key cardinality', 'Hot key detection', 'Cross-shard query rate'],
    distractors: ['Sharding only because it sounds cool', 'Ignoring rebalancing cost', 'Storing all hot users on one shard intentionally'],
    steps: ['Measure skew and growth', 'Choose a key with balanced access', 'Plan resharding', 'Limit cross-shard transactions'],
    weights: { best: 'Pick keys that balance load and locality', good: 'Monitor hot partitions', weak: 'Shard prematurely without evidence', bad: 'Assume cross-shard joins are free' } },
  { id: 'load-balancing.algorithms', groupId: 'load-balancing', title: 'Balancing algorithms', focus: 'round-robin least-conn hashing',
    correctFact: 'Algorithm choice should reflect connection cost, session needs, and backend variance.',
    misconception: 'Round-robin is always optimal regardless of request cost variance.',
    signals: ['Request cost variance', 'Session stickiness needs', 'Consistent hashing for caches'],
    distractors: ['Picking algorithms by logo', 'Ignoring slow backends', 'Sticky sessions without affinity expiry'],
    steps: ['Profile request cost distribution', 'Choose RR/least-conn/hashing accordingly', 'Add health-aware removal', 'Verify under uneven backends'],
    weights: { best: 'Use least-conn when request costs vary widely', good: 'Use consistent hashing for cache-friendly affinity', weak: 'Force stickiness without need', bad: 'Send traffic to known-sick nodes' } },
  { id: 'load-balancing.l4-l7', groupId: 'load-balancing', title: 'L4 vs L7', focus: 'packet vs request routing TLS',
    correctFact: 'L4 routes connections; L7 can route on HTTP attributes and terminate TLS.',
    misconception: 'L4 balancers can always read HTTP paths without TLS termination somewhere.',
    signals: ['Need for path-based routing', 'TLS termination placement', 'Protocol beyond HTTP'],
    distractors: ['Balancer chassis color', 'Rack sticker fonts', 'Vendor swag quality'],
    steps: ['List routing attributes required', 'Decide TLS termination point', 'Choose L4 vs L7', 'Test failure and drain behavior'],
    weights: { best: 'Use L7 when routing needs HTTP metadata', good: 'Use L4 for simple TCP scale-out', weak: 'Terminate TLS on every app instance without reason', bad: 'Expose raw backends without health checks' } },
  { id: 'load-balancing.health-checks', groupId: 'load-balancing', title: 'Health checks', focus: 'active passive drain',
    correctFact: 'Health checks should reflect dependency readiness, not only process liveness.',
    misconception: 'A process that accepts TCP is always safe to receive full production traffic.',
    signals: ['Shallow vs deep checks', 'Graceful drain', 'Fail-open vs fail-closed policy'],
    distractors: ['Checking only disk free on a laptop', 'Health endpoints that always return 200', 'No drain on deploys'],
    steps: ['Define readiness vs liveness', 'Implement accurate health signals', 'Configure graceful drain', 'Test deploy and failure cases'],
    weights: { best: 'Separate liveness from readiness', good: 'Drain connections before shutdown', weak: 'Always-200 health stubs', bad: 'Hard-kill all connections mid-request routinely' } },
  { id: 'scalability.horizontal', groupId: 'scalability', title: 'Horizontal scaling', focus: 'stateless shared-nothing',
    correctFact: 'Horizontal scale works best when instances are interchangeable and state is externalized.',
    misconception: 'Sticky in-memory session state on one box scales horizontally without shared stores.',
    signals: ['Stateless app tier', 'Externalized session/data stores', 'Autoscaling signals'],
    distractors: ['Vertical-only forever without measuring', 'Hidden local disk state', 'Manual SSH snowflakes'],
    steps: ['Remove instance-local critical state', 'Externalize sessions and files', 'Autoscale on proven signals', 'Chaos-test instance loss'],
    weights: { best: 'Keep app nodes disposable and stateless', good: 'Scale out on CPU/RPS/lag signals', weak: 'Pin users to one VM permanently', bad: 'Store durable state only in container ephemeral disk' } },
  { id: 'scalability.bottlenecks', groupId: 'scalability', title: 'Bottleneck analysis', focus: 'limiting resource under load',
    correctFact: 'The bottleneck is the resource that saturates first and limits end-to-end progress.',
    misconception: 'Optimizing a non-critical stage always improves system throughput.',
    signals: ['Saturation metrics', 'Queue growth', 'Stage timing breakdown'],
    distractors: ['Random micro-optimizations', 'Premature caching of tiny constants', 'Ignoring lock contention'],
    steps: ['Measure end-to-end and per-stage time', 'Find the saturated resource', 'Improve or parallelize that stage', 'Remeasure the whole path'],
    weights: { best: 'Fix the saturated limiting stage first', good: 'Use traces to locate waits', weak: 'Tune idle components', bad: 'Guess without data' } },
  { id: 'scalability.backpressure', groupId: 'scalability', title: 'Backpressure', focus: 'shedding queue bounds',
    correctFact: 'Backpressure sheds or slows intake when downstream capacity is exceeded.',
    misconception: 'Unbounded queues protect users by never rejecting work.',
    signals: ['Bounded queues', 'Load shedding', 'Retry budgets with jitter'],
    distractors: ['Infinite buffers', 'Synchronized client retries', 'Ignoring producer rate'],
    steps: ['Detect overload signals', 'Bound queues and apply shedding', 'Propagate pressure upstream', 'Test brownout behavior'],
    weights: { best: 'Bound queues and shed early', good: 'Use retry budgets and jitter', weak: 'Buffer without limit', bad: 'Retry storms without backoff' } },
  { id: 'reliability.redundancy', groupId: 'reliability', title: 'Redundancy', focus: 'N+1 multi-AZ blast radius',
    correctFact: 'Redundancy only helps if replicas fail independently and traffic can shift.',
    misconception: 'Two copies in the same failure domain provide strong multi-AZ resilience.',
    signals: ['Independent failure domains', 'Automated failover', 'Capacity for N+1'],
    distractors: ['Duplicate configs on one disk', 'Single AZ "HA"', 'Manual-only failover with no drills'],
    steps: ['Map failure domains', 'Place redundant capacity across them', 'Automate failover', 'Run game days'],
    weights: { best: 'Spread redundant capacity across domains', good: 'Keep N+1 headroom', weak: 'Replica in the same rack only', bad: 'No failover path' } },
  { id: 'reliability.retry-timeout', groupId: 'reliability', title: 'Retries & timeouts', focus: 'idempotency retry storms',
    correctFact: 'Retries need timeouts, idempotency, and budgets to avoid amplifying outages.',
    misconception: 'Immediate unlimited retries improve availability under partial outages.',
    signals: ['Per-attempt timeouts', 'Idempotency keys', 'Retry budgets/jitter'],
    distractors: ['Infinite tight loops', 'No deadlines', 'Retrying non-idempotent POSTs blindly'],
    steps: ['Classify idempotent operations', 'Set timeouts and budgets', 'Add jittered backoff', 'Verify under dependency failure'],
    weights: { best: 'Combine timeouts, idempotency, and budgets', good: 'Prefer hedging only with care', weak: 'Retry forever immediately', bad: 'No timeout on outbound calls' } },
  { id: 'reliability.disaster-recovery', groupId: 'reliability', title: 'Disaster recovery', focus: 'RPO RTO failover',
    correctFact: 'RPO/RTO targets drive backup, replication, and failover design.',
    misconception: 'Untested backups guarantee restorability within any RTO.',
    signals: ['Documented RPO/RTO', 'Restore drills', 'Runbooks'],
    distractors: ['Backups never restored', 'Single-region hope', 'Secrets only in chat logs'],
    steps: ['Set RPO/RTO with stakeholders', 'Implement matching replication/backups', 'Rehearse restores', 'Fix gaps found in drills'],
    weights: { best: 'Test restores against stated RTO', good: 'Align replication to RPO', weak: 'Assume backups work untested', bad: 'No offline recovery path' } },
  { id: 'consistency.models', groupId: 'consistency', title: 'Consistency models', focus: 'strong eventual causal',
    correctFact: 'Strong consistency simplifies reasoning but can raise latency and availability trade-offs.',
    misconception: 'Eventual consistency means clients never observe stale or conflicting values.',
    signals: ['Read-after-write needs', 'Multi-region latency', 'Conflict likelihood'],
    distractors: ['Ignoring stale reads in checkout', 'Forcing strong consistency for static assets', 'Mixing models without documentation'],
    steps: ['List user-visible invariants', 'Choose model per data class', 'Document stale-read windows', 'Test concurrent behaviors'],
    weights: { best: 'Use strong consistency where invariants demand it', good: 'Allow eventual for tolerant read-heavy data', weak: 'One model for everything blindly', bad: 'Hide conflict risks from API consumers' } },
  { id: 'consistency.consensus', groupId: 'consistency', title: 'Consensus', focus: 'leader election quorum',
    correctFact: 'Quorum consensus coordinates agreement at the cost of coordination latency.',
    misconception: 'A single unsynchronized primary with no fencing is a complete consensus protocol.',
    signals: ['Quorum size', 'Leader leases/fencing', 'Majority ack rules'],
    distractors: ['Split-brain denial', 'Even cluster sizes without care', 'No fencing tokens'],
    steps: ['Identify data needing agreement', 'Choose a consensus mechanism', 'Configure quorum and fencing', 'Test partitions'],
    weights: { best: 'Require quorum and fencing for leadership', good: 'Prefer mature consensus implementations', weak: 'Home-grown election without proofs', bad: 'Two primaries writing concurrently' } },
  { id: 'consistency.conflicts', groupId: 'consistency', title: 'Conflict resolution', focus: 'LWW CRDT merges',
    correctFact: 'Conflict strategies must preserve domain invariants, not only last writer convenience.',
    misconception: 'Last-write-wins is always correct for counters and collaborative edits.',
    signals: ['Conflict type (overwrite vs merge)', 'CRDT suitability', 'User-visible merge UX'],
    distractors: ['Silent data clobbering', 'Wall-clock trust across skew', 'No audit of merges'],
    steps: ['Classify conflict cases', 'Pick LWW/merge/CRDT/app logic', 'Add instrumentation', 'Validate with concurrent tests'],
    weights: { best: 'Choose merge semantics that protect invariants', good: 'Use CRDTs for commutative collaboration', weak: 'LWW for additive counters', bad: 'Drop conflicting writes unnoticed' } },
  { id: 'messaging.queues', groupId: 'messaging', title: 'Queues', focus: 'at-least-once consumer groups',
    correctFact: 'At-least-once delivery requires idempotent consumers.',
    misconception: 'Queueing systems guarantee exactly-once processing without consumer design.',
    signals: ['Ack semantics', 'Visibility timeout', 'Consumer concurrency'],
    distractors: ['Ignoring duplicate deliveries', 'Acking before durable side effects', 'One giant poison message blocking forever'],
    steps: ['Make handlers idempotent', 'Tune visibility/ack', 'Isolate poison messages', 'Monitor lag and failures'],
    weights: { best: 'Design consumers for duplicates', good: 'Ack after successful side effects', weak: 'Ack immediately on receive', bad: 'Assume exactly-once by default' } },
  { id: 'messaging.pubsub', groupId: 'messaging', title: 'Pub/sub', focus: 'fan-out subscriptions',
    correctFact: 'Pub/sub fan-out decouples producers from the set of consumers.',
    misconception: 'Publishers must know and call every subscriber endpoint directly.',
    signals: ['Subscription model', 'Filtering', 'Retry/DLQ per subscriber'],
    distractors: ['Hard-coding subscriber lists in producers', 'Shared mutable globals for delivery', 'No per-subscriber failure isolation'],
    steps: ['Define event contracts', 'Create independent subscriptions', 'Isolate failures per consumer', 'Evolve schemas carefully'],
    weights: { best: 'Keep publishers decoupled from subscriber sets', good: 'Give each consumer its own retry/DLQ', weak: 'One failing consumer blocks all', bad: 'Break schemas without versioning' } },
  { id: 'messaging.ordering', groupId: 'messaging', title: 'Ordering guarantees', focus: 'partition keys reorder',
    correctFact: 'Ordering is typically guaranteed per partition key, not globally across all keys.',
    misconception: 'Total global order is free in all distributed queues at any scale.',
    signals: ['Partition key choice', 'Consumer parallelism per key', 'Reorder buffers when needed'],
    distractors: ['Random keys when order matters', 'Assuming global FIFO', 'Ignoring duplicate reorder'],
    steps: ['Decide required order scope', 'Choose keys accordingly', 'Limit concurrency per key', 'Test reordering cases'],
    weights: { best: 'Use keys that preserve needed order', good: 'Document order guarantees clearly', weak: 'Promise global order cheaply', bad: 'Parallelize same-key consumers carelessly' } },
  { id: 'apis.design', groupId: 'apis', title: 'API design', focus: 'resources error contracts',
    correctFact: 'Stable resource models and explicit error contracts reduce client coupling.',
    misconception: 'Returning opaque 500s for all client mistakes is fine API design.',
    signals: ['Resource naming', 'Error codes/fields', 'Idempotent methods'],
    distractors: ['Exposing internal table names casually', 'Breaking field meanings silently', 'No pagination on large lists'],
    steps: ['Model resources and relationships', 'Define error envelope', 'Document idempotency', 'Review with client teams'],
    weights: { best: 'Expose clear resources and actionable errors', good: 'Prefer additive changes', weak: 'Overloaded multipurpose endpoints without schema', bad: 'Silent breaking field changes' } },
  { id: 'apis.versioning', groupId: 'apis', title: 'Versioning', focus: 'compatible evolution deprecation',
    correctFact: 'Compatible evolution and explicit deprecation windows beat surprise breaks.',
    misconception: 'Shipping breaking changes without notice is acceptable if deployed on a Friday.',
    signals: ['Additive fields', 'Deprecation headers/docs', 'Version strategy'],
    distractors: ['Renaming fields weekly', 'Removing enums used by old clients', 'No sunset policy'],
    steps: ['Prefer additive changes', 'Announce deprecations', 'Support overlap windows', 'Remove only after metrics allow'],
    weights: { best: 'Additive changes with deprecation windows', good: 'Version only when necessary', weak: 'Big-bang breaks', bad: 'Delete fields still used in production' } },
  { id: 'apis.pagination', groupId: 'apis', title: 'Pagination & filtering', focus: 'cursor offset pushdown',
    correctFact: 'Cursor pagination scales better than large offsets on growing datasets.',
    misconception: 'OFFSET 1_000_000 is as cheap as a keyset cursor on huge tables.',
    signals: ['Stable sort key', 'Cursor opacity', 'Filter pushdown'],
    distractors: ['Unbounded list responses', 'Changing sort between pages', 'Leaking internal raw SQL in cursors carelessly'],
    steps: ['Pick a stable order', 'Implement cursor/keyset pagination', 'Push filters to the store', 'Test deep pages'],
    weights: { best: 'Use keyset/cursor pagination for large lists', good: 'Document cursor opacity', weak: 'Deep OFFSET as default', bad: 'Return entire tables' } },
  { id: 'security.authn', groupId: 'security', title: 'Authentication', focus: 'sessions tokens identity',
    correctFact: 'Authentication verifies identity; tokens/sessions must be protected and expirable.',
    misconception: 'Long-lived bearer tokens in localStorage without rotation are ideal for all apps.',
    signals: ['Credential storage', 'Session expiry/rotation', 'MFA for sensitive actions'],
    distractors: ['Shared passwords in chat', 'No logout', 'Predictable session IDs'],
    steps: ['Choose session/token model', 'Protect credentials in transit/at rest', 'Expire and rotate', 'Monitor auth anomalies'],
    weights: { best: 'Short-lived credentials with rotation', good: 'MFA on sensitive paths', weak: 'Forever tokens in insecure storage', bad: 'Plain-text password logs' } },
  { id: 'security.authz', groupId: 'security', title: 'Authorization', focus: 'RBAC ABAC least privilege',
    correctFact: 'Authorization must enforce least privilege on every sensitive operation.',
    misconception: 'UI hiding alone is sufficient authorization.',
    signals: ['Server-side checks', 'Role/attribute policies', 'Deny by default'],
    distractors: ['Client-only role flags', 'Admin for everyone', 'No audit trail'],
    steps: ['Inventory sensitive operations', 'Define roles/attributes', 'Enforce server-side', 'Audit and review grants'],
    weights: { best: 'Enforce least privilege server-side', good: 'Deny by default', weak: 'Trust the UI layer alone', bad: 'Grant admin broadly for convenience' } },
  { id: 'security.threats', groupId: 'security', title: 'Threat modeling', focus: 'abuse injection exposure',
    correctFact: 'Threat modeling enumerates abuse cases before controls are chosen.',
    misconception: 'Encryption alone stops injection and broken access control.',
    signals: ['STRIDE-like categories', 'Trust boundaries', 'Data exposure paths'],
    distractors: ['Security by obscurity alone', 'Skipping input validation', 'Public debug endpoints'],
    steps: ['Draw trust boundaries', 'List abuse cases', 'Prioritize impacts', 'Implement and retest controls'],
    weights: { best: 'Model threats at trust boundaries', good: 'Validate inputs and outputs', weak: 'Rely on obscurity', bad: 'Expose verbose errors with secrets' } },
  { id: 'observability.metrics', groupId: 'observability', title: 'Metrics', focus: 'SLI SLO cardinality',
    correctFact: 'SLIs/SLOs need careful label cardinality to stay affordable and useful.',
    misconception: 'Unbounded high-cardinality labels on every metric are free.',
    signals: ['SLI definitions', 'Error budget', 'Label cardinality'],
    distractors: ['Metrics without owners', 'Alerting on raw noise', 'User IDs as metric labels at huge scale'],
    steps: ['Define user-centric SLIs', 'Set SLOs and budgets', 'Control cardinality', 'Alert on burn rate'],
    weights: { best: 'Align metrics to SLIs with bounded labels', good: 'Use error budgets', weak: 'Alert on every blip', bad: 'Explosive cardinality labels' } },
  { id: 'observability.logging', groupId: 'observability', title: 'Logging', focus: 'structured sensitive data',
    correctFact: 'Structured logs with redaction enable search without leaking secrets.',
    misconception: 'Logging raw secrets and PII is acceptable for easier debugging.',
    signals: ['Structured fields', 'Redaction', 'Correlation IDs'],
    distractors: ['Unstructured spam', 'Logging passwords', 'No request IDs'],
    steps: ['Adopt structured logging', 'Redact sensitive fields', 'Add correlation IDs', 'Set retention'],
    weights: { best: 'Structure and redact logs', good: 'Propagate correlation IDs', weak: 'String-concat only', bad: 'Log secrets in plaintext' } },
  { id: 'observability.tracing', groupId: 'observability', title: 'Tracing', focus: 'spans critical path',
    correctFact: 'Traces show critical-path waits across services via spans and context propagation.',
    misconception: 'A single host CPU graph replaces distributed tracing for microservice latency.',
    signals: ['Context propagation', 'Span timing', 'Tail sampling'],
    distractors: ['No trace IDs across HTTP', 'Tracing only in staging forever', '100% verbose spans without sampling plan'],
    steps: ['Propagate context across boundaries', 'Instrument key spans', 'Sample thoughtfully', 'Use traces to find waits'],
    weights: { best: 'Propagate trace context end-to-end', good: 'Focus spans on critical path', weak: 'Metrics-only for cross-service latency', bad: 'Break context at every hop' } },
  { id: 'cdn-edge.caching', groupId: 'cdn-edge', title: 'Edge caching', focus: 'cache keys vary hit ratio',
    correctFact: 'Cache keys and Vary rules determine correctness and hit ratio at the edge.',
    misconception: 'Caching personalized authenticated HTML at a shared edge without Vary is always safe.',
    signals: ['Cache-Control/Vary', 'Hit ratio', 'Key normalization'],
    distractors: ['Ignoring cookies in keys when content varies', 'Caching error pages long-term', 'No purge plan'],
    steps: ['Classify cacheable responses', 'Design keys and Vary', 'Measure hit ratio', 'Add purge/versioning'],
    weights: { best: 'Include varying request dimensions in the cache key', good: 'Cache public static assets aggressively', weak: 'Cache private pages shared widely', bad: 'Serve one user data to another via bad keys' } },
  { id: 'cdn-edge.geo', groupId: 'cdn-edge', title: 'Geo distribution', focus: 'PoPs regional failover',
    correctFact: 'Geo distribution reduces latency by serving from nearby PoPs with failover paths.',
    misconception: 'A single origin in one region equals a global edge network.',
    signals: ['PoP coverage', 'Origin failover', 'Health-based routing'],
    distractors: ['One region for all users forever', 'No anycast/DNS failover plan', 'Ignoring country regulations'],
    steps: ['Map user geos', 'Enable edge presence', 'Configure origin failover', 'Measure regional latency'],
    weights: { best: 'Serve from nearby healthy PoPs', good: 'Plan regional failover', weak: 'Hairpin all users to one distant origin', bad: 'No health-based routing' } },
  { id: 'cdn-edge.dynamic', groupId: 'cdn-edge', title: 'Dynamic edge', focus: 'edge compute personalization',
    correctFact: 'Edge compute helps for low-latency personalization that does not need heavy centralized state.',
    misconception: 'All business logic and strongly consistent writes should move to the edge by default.',
    signals: ['Latency sensitivity', 'State needs', 'Consistency requirements'],
    distractors: ['Putting primary DB writes only at random PoPs', 'Duplicating secrets unsafely', 'No observability at edge'],
    steps: ['Identify latency-sensitive read tweaks', 'Keep strong writes centralized as needed', 'Ship small edge functions', 'Observe and limit blast radius'],
    weights: { best: 'Use edge for cacheable or weakly consistent personalization', good: 'Keep critical consistent writes origin-side', weak: 'Move the entire monolith to every PoP', bad: 'Skip auth checks at the edge' } },
  { id: 'cost-capacity.unit-economics', groupId: 'cost-capacity', title: 'Unit economics', focus: 'cost per request waste',
    correctFact: 'Unit cost metrics reveal waste better than only monthly totals.',
    misconception: 'Absolute cloud spend alone explains efficiency without tying to usage units.',
    signals: ['Cost per request/user', 'Idle resources', 'Data transfer costs'],
    distractors: ['Ignoring egress', 'Oversized always-on replicas', 'No attribution tags'],
    steps: ['Define usage units', 'Allocate costs to units', 'Find hotspots', 'Optimize largest waste first'],
    weights: { best: 'Track cost per meaningful unit', good: 'Tag resources for attribution', weak: 'Only watch the monthly invoice total', bad: 'Ignore idle capacity' } },
  { id: 'cost-capacity.quotas', groupId: 'cost-capacity', title: 'Quotas & limits', focus: 'rate limits fairness',
    correctFact: 'Quotas protect shared systems and enforce fairness across tenants.',
    misconception: 'Unlimited client rates are fine if the marketing team wants growth.',
    signals: ['Per-tenant limits', 'Burst vs sustained rates', 'Throttle responses'],
    distractors: ['No limits on expensive APIs', 'Global lockout from one noisy neighbor', 'Silent drops without clients knowing'],
    steps: ['Identify expensive operations', 'Set tenant quotas', 'Return explicit throttle errors', 'Tune from observed abuse'],
    weights: { best: 'Enforce fair per-tenant rate limits', good: 'Communicate throttle contracts', weak: 'Unlimited expensive endpoints', bad: 'Let one tenant starve others' } },
  { id: 'cost-capacity.rightsizing', groupId: 'cost-capacity', title: 'Rightsizing', focus: 'provisioned on-demand idle',
    correctFact: 'Rightsizing matches provisioned capacity to measured demand with headroom.',
    misconception: 'The largest instance type is always the cheapest reliable choice.',
    signals: ['Utilization histograms', 'Autoscaling policies', 'Reserved vs on-demand mix'],
    distractors: ['Guessing sizes', 'No scale-down', 'Paying for always-max capacity'],
    steps: ['Collect utilization', 'Pick fitting shapes', 'Enable scale policies', 'Revisit after load changes'],
    weights: { best: 'Size from utilization with deliberate headroom', good: 'Mix committed and flexible capacity', weak: 'Overprovision permanently “just in case”', bad: 'Ignore sustained low utilization' } },
]

if (cards.length !== 42) {
  throw new Error(`expected 42 cards, got ${cards.length}`)
}

function slugPart(id) {
  return id.replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
}

function buildQuestions(card, index) {
  const weightedType = index % 2 === 0 ? 'trade_off' : 'consequence'
  const base = {
    conceptGroupId: card.groupId,
    subconceptId: card.id,
    bankVersion: BANK_VERSION,
  }
  const opt = (id, label) => ({ id, label })

  const q1 = {
    ...base,
    id: `q-${slugPart(card.id)}-l1-a`,
    level: 1,
    type: 'single',
    prompt: `Regarding ${card.title.toLowerCase()}, which statement is most accurate?`,
    scenario: `A team is reviewing ${card.focus} while designing a production path that must stay correct under load.`,
    options: [
      opt('a', card.distractors[0] ?? 'An unrelated cosmetic preference.'),
      opt('b', card.correctFact),
      opt('c', card.distractors[1] ?? 'A detail that does not address the core trade-off.'),
      opt('d', card.misconception),
    ],
    evaluation: {
      correctOptionIds: ['b'],
      weights: {},
      rankingIdeal: null,
      scoringRules: {},
      explanation: `${card.correctFact} The misconception to avoid: ${card.misconception}`,
    },
  }

  const q2 = {
    ...base,
    id: `q-${slugPart(card.id)}-l1-b`,
    level: 1,
    type: 'incorrect_assumption',
    prompt: `Which assumption about ${card.title.toLowerCase()} is incorrect?`,
    scenario: `During a design review, someone states several claims about ${card.focus}. Identify the flawed assumption.`,
    options: [
      opt('a', card.misconception),
      opt('b', card.correctFact),
      opt('c', `Operationally, teams should watch signals such as: ${card.signals[0]}.`),
      opt('d', `A practical next step often includes: ${card.steps[0]}.`),
    ],
    evaluation: {
      correctOptionIds: ['a'],
      weights: {},
      rankingIdeal: null,
      scoringRules: {},
      explanation: `The incorrect assumption is: ${card.misconception}`,
    },
  }

  const q3 = {
    ...base,
    id: `q-${slugPart(card.id)}-l2-a`,
    level: 2,
    type: 'multi_select',
    prompt: `Which signals or practices are relevant when assessing ${card.title.toLowerCase()}?`,
    scenario: `You are selecting diagnostics for ${card.focus} before changing production configuration.`,
    options: [
      opt('a', card.signals[0]),
      opt('b', card.signals[1]),
      opt('c', card.distractors[0] ?? 'An irrelevant environmental preference.'),
      opt('d', card.signals[2]),
    ],
    evaluation: {
      correctOptionIds: ['a', 'b', 'd'],
      weights: {},
      rankingIdeal: null,
      scoringRules: {},
      explanation: `Relevant signals include ${card.signals.join('; ')}.`,
    },
  }

  const q4 = {
    ...base,
    id: `q-${slugPart(card.id)}-l2-b`,
    level: 2,
    type: weightedType,
    prompt:
      weightedType === 'trade_off'
        ? `Which choice best balances trade-offs for ${card.title.toLowerCase()} in production?`
        : `Which consequence should weigh most when changing ${card.title.toLowerCase()}?`,
    scenario: `Stakeholders disagree about ${card.focus}. Pick the strongest production-minded option.`,
    options: [
      opt('a', card.weights.best),
      opt('b', card.weights.good),
      opt('c', card.weights.weak),
      opt('d', card.weights.bad),
    ],
    evaluation: {
      correctOptionIds: [],
      weights: { a: 1, b: 0.55, c: 0.2, d: -0.45 },
      rankingIdeal: null,
      scoringRules: {},
      explanation: `Prefer "${card.weights.best}" over weaker or harmful options for ${card.focus}.`,
    },
  }

  const q5 = {
    ...base,
    id: `q-${slugPart(card.id)}-l3-a`,
    level: 3,
    type: 'ranking',
    prompt: `Order the steps to improve ${card.title.toLowerCase()} responsibly.`,
    scenario: `You must sequence work for ${card.focus} without creating avoidable outages.`,
    options: [
      opt('a', card.steps[0]),
      opt('b', card.steps[1]),
      opt('c', card.steps[2]),
      opt('d', card.steps[3]),
    ],
    evaluation: {
      correctOptionIds: [],
      weights: {},
      rankingIdeal: ['a', 'b', 'c', 'd'],
      scoringRules: {},
      explanation: `Recommended order: ${card.steps.join(' → ')}.`,
    },
  }

  return [q1, q2, q3, q4, q5]
}

const questions = cards.flatMap((card, i) => buildQuestions(card, i))
if (questions.length !== 210) throw new Error(`expected 210 questions, got ${questions.length}`)

const ids = new Set(questions.map((q) => q.id))
if (ids.size !== 210) throw new Error('duplicate question ids')

const types = new Set(questions.map((q) => q.type))
for (const t of ['single', 'multi_select', 'incorrect_assumption', 'trade_off', 'consequence', 'ranking']) {
  if (!types.has(t)) throw new Error(`missing type ${t}`)
}

function sqlStr(s) {
  return `'${String(s).replace(/'/g, "''")}'`
}

function sqlJson(v) {
  return sqlStr(JSON.stringify(v))
}

const questionSql = questions
  .map(
    (q) =>
      `  (${sqlStr(q.id)}, ${sqlStr(q.conceptGroupId)}, ${sqlStr(q.subconceptId)}, ${q.level}, ${sqlStr(q.type)}, ${sqlStr(q.prompt)}, ${sqlStr(q.scenario)}, ${sqlJson(q.options)}::jsonb, ${sqlStr(q.bankVersion)})`,
  )
  .join(',\n')

const evalSql = questions
  .map((q) => {
    const e = q.evaluation
    return `  (${sqlStr(q.id)}, ${sqlJson(e.correctOptionIds)}::jsonb, ${sqlJson(e.weights)}::jsonb, ${
      e.rankingIdeal ? `${sqlJson(e.rankingIdeal)}::jsonb` : 'null'
    }, ${sqlJson(e.scoringRules)}::jsonb, ${sqlStr(e.explanation)})`
  })
  .join(',\n')

const seed = `-- Question bank ${BANK_VERSION}: ${questions.length} questions + protected evaluation.
-- Idempotent. Generated by content/question-bank/generate.mjs — do not hand-edit.

insert into public.question (
  id, concept_group_id, subconcept_id, level, type, prompt, scenario, options, bank_version
) values
${questionSql}
on conflict (id) do update set
  concept_group_id = excluded.concept_group_id,
  subconcept_id = excluded.subconcept_id,
  level = excluded.level,
  type = excluded.type,
  prompt = excluded.prompt,
  scenario = excluded.scenario,
  options = excluded.options,
  bank_version = excluded.bank_version;

insert into private.question_evaluation (
  question_id, correct_option_ids, weights, ranking_ideal, scoring_rules, explanation, updated_at
) values
${evalSql.replace(/\)$/gm, ', now())')}
on conflict (question_id) do update set
  correct_option_ids = excluded.correct_option_ids,
  weights = excluded.weights,
  ranking_ideal = excluded.ranking_ideal,
  scoring_rules = excluded.scoring_rules,
  explanation = excluded.explanation,
  updated_at = now();
`

// Fix eval insert - I made a mess with replace. Rebuild eval properly.
const evalRows = questions
  .map((q) => {
    const e = q.evaluation
    return `  (${sqlStr(q.id)}, ${sqlJson(e.correctOptionIds)}::jsonb, ${sqlJson(e.weights)}::jsonb, ${
      e.rankingIdeal ? `${sqlJson(e.rankingIdeal)}::jsonb` : 'null'
    }, ${sqlJson(e.scoringRules)}::jsonb, ${sqlStr(e.explanation)}, now())`
  })
  .join(',\n')

const seedFinal = `-- Question bank ${BANK_VERSION}: ${questions.length} questions + protected evaluation.
-- Idempotent. Generated by content/question-bank/generate.mjs — do not hand-edit.

insert into public.question (
  id, concept_group_id, subconcept_id, level, type, prompt, scenario, options, bank_version
) values
${questionSql}
on conflict (id) do update set
  concept_group_id = excluded.concept_group_id,
  subconcept_id = excluded.subconcept_id,
  level = excluded.level,
  type = excluded.type,
  prompt = excluded.prompt,
  scenario = excluded.scenario,
  options = excluded.options,
  bank_version = excluded.bank_version;

insert into private.question_evaluation (
  question_id, correct_option_ids, weights, ranking_ideal, scoring_rules, explanation, updated_at
) values
${evalRows}
on conflict (question_id) do update set
  correct_option_ids = excluded.correct_option_ids,
  weights = excluded.weights,
  ranking_ideal = excluded.ranking_ideal,
  scoring_rules = excluded.scoring_rules,
  explanation = excluded.explanation,
  updated_at = now();
`

const publicQuestions = questions.map(({ evaluation: _e, ...pub }) => pub)

mkdirSync(join(root, 'seeds'), { recursive: true })
writeFileSync(join(root, 'content/question-bank/bank.json'), JSON.stringify({ bankVersion: BANK_VERSION, questions }, null, 2))
writeFileSync(
  join(root, 'content/question-bank/public-bank.json'),
  JSON.stringify({ bankVersion: BANK_VERSION, questions: publicQuestions }, null, 2),
)
mkdirSync(join(root, 'src/data'), { recursive: true })
writeFileSync(
  join(root, 'src/data/public-bank.json'),
  JSON.stringify({ bankVersion: BANK_VERSION, questions: publicQuestions }, null, 2),
)
writeFileSync(join(root, 'seeds/question-bank.sql'), seedFinal)
writeFileSync(
  join(root, 'content/question-bank/index.ts'),
  `import { readFileSync } from 'node:fs'\nimport path from 'node:path'\nimport { fileURLToPath } from 'node:url'\nimport { BankQuestionSchema, EXPECTED_QUESTION_COUNT, type BankQuestion } from './types'\n\nconst dir = path.dirname(fileURLToPath(import.meta.url))\nconst raw = JSON.parse(readFileSync(path.join(dir, 'bank.json'), 'utf8')) as {\n  bankVersion: string\n  questions: unknown[]\n}\n\nexport const bankVersion = raw.bankVersion\nexport const bankQuestions: BankQuestion[] = raw.questions.map((q) => BankQuestionSchema.parse(q))\n\nif (bankQuestions.length !== EXPECTED_QUESTION_COUNT) {\n  throw new Error(\`bank size \${bankQuestions.length} != \${EXPECTED_QUESTION_COUNT}\`)\n}\n`,
)

console.log(`wrote ${questions.length} questions; types=${[...types].sort().join(',')}`)
