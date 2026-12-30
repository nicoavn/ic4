/**
 * One-shot authoring helper: add L3 alternatives, rewrite joke distractors,
 * and reconnect later-level prompts to pack scenarios.
 * Safe to re-run; overwrites rankAlt and patched fields.
 */
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const packs = JSON.parse(readFileSync(join(here, 'packs.json'), 'utf8'))

const jokeBad = {
  'networking.latency-throughput': 'Counting only HTTP 500s and ignoring percentile latency and queue wait',
  'networking.protocols': 'Choosing a transport from the on-call engineer’s preferred code editor',
  'storage.access-patterns': 'Picking object vs block storage from the quarterly brand-color palette',
  'storage.replication': 'Using the bastion host desktop background as the replica lag target',
  'databases.indexing': 'Adding an index only when the table name looks memorable in a slide',
  'databases.transactions': 'Selecting isolation from the ORM project’s marketing color',
  'databases.sharding': 'Sharding because a conference talk used the word “scale”',
  'load-balancing.algorithms': 'Picking the algorithm whose vendor logo fits the architecture slide',
  'load-balancing.l4-l7': 'Choosing L4 vs L7 from the appliance front-panel LED color',
  'scalability.bottlenecks': 'Declaring the bottleneck from how polished the architecture diagram looks',
  'consistency.models': 'Choosing a consistency model from that week’s social-media trend',
}

const promptPatch = {
  'networking.protocols': {
    multi: 'The game already uses loss-tolerant UDP updates. For a separate service-to-service path, which factors should drive HTTP/1.1 vs HTTP/2 vs gRPC selection?',
    weighted: 'The game path stays on UDP. You terminate TLS at a Layer-7 proxy for the companion HTTP APIs and forward plain HTTP inland. Which consequence matters most?',
  },
  'storage.access-patterns': {
    weighted: 'The media path is sequential video reads. Separately, choose a storage approach for append-only analytics events. Which option is strongest?',
  },
  'security.authn': {
    weighted: 'The SPA currently keeps a long-lived bearer token in localStorage. You are redesigning login for a fintech app. Which choice is strongest?',
  },
}

const rankAlt = {
  'networking.latency-throughput': {
    prompt: 'Order a follow-up after checkout p95 rose while RPS stayed flat.',
    steps: [
      'Verify the p95 jump is not a single noisy client',
      'Compare queue wait vs service time on the slow path',
      'Fix the contended hop without cutting peak order throughput',
      'Confirm p99 recovered at the same successful RPS',
    ],
    expl: 'Confirm the signal, split wait from work, fix the hop, then remeasure at the same load.',
  },
  'networking.protocols': {
    prompt: 'Order protocol work for the realtime game plus its companion APIs.',
    steps: [
      'Keep loss-tolerant 30ms updates on a UDP-style path',
      'List reliability needs for the companion request/response APIs',
      'Pick HTTP or RPC multiplexing for those APIs',
      'Document where TLS terminates on each path',
    ],
    expl: 'Separate the game datagram path from API RPC, then place TLS.',
  },
  'networking.connection-management': {
    prompt: 'Order the fix for a new TLS handshake on every outbound call.',
    steps: [
      'Measure handshake rate and pool wait at peak',
      'Enable keep-alive and a bounded pool per dependency',
      'Align idle timeouts with the dependency and balancer',
      'Retest peak traffic for handshake storms',
    ],
    expl: 'Measure churn, reuse connections, align timeouts, then verify.',
  },
  'storage.durability': {
    prompt: 'Order a durability review for payment receipts that must survive two disk losses in one rack.',
    steps: [
      'List the failure domains the receipts must survive',
      'Require independent copies before acknowledging writes',
      'Keep copies out of a single rack',
      'Restore a receipt from the surviving copies in a drill',
    ],
    expl: 'Name domains, ack only after independent copies, then prove restore.',
  },
  'storage.access-patterns': {
    prompt: 'Order storage choices for sequential video plus a new analytics feed.',
    steps: [
      'Keep large sequential video reads on object storage',
      'Measure random-seek rate on the media path',
      'Place append-only analytics events on a write-friendly layout',
      'Avoid forcing both workloads onto one I/O assumption',
    ],
    expl: 'Honor the video sequential path, then give analytics its own layout.',
  },
  'storage.replication': {
    prompt: 'Order a safe failover from region A to the async replica in region B.',
    steps: [
      'Measure replica lag against the allowed RPO',
      'Fence writes in region A',
      'Promote region B and verify recent orders',
      'Reopen writes and watch for split-brain',
    ],
    expl: 'Know the lag, fence the old primary, promote, then reopen carefully.',
  },
  'caching.placement': {
    prompt: 'Order cache placement for anonymous product pages vs private carts.',
    steps: [
      'Cache anonymous rendered pages on a shared key',
      'Keep personalized carts off that shared key',
      'Measure hit ratio separately for each class',
      'Add invalidation only after the key design is safe',
    ],
    expl: 'Share anonymous pages, isolate carts, then measure and invalidate.',
  },
  'caching.invalidation': {
    prompt: 'Order the work to stop yesterday’s catalog price at checkout.',
    steps: [
      'Identify every writer that changes a price',
      'Purge or version the checkout cache on those writes',
      'Keep a short TTL as a backstop',
      'Replay a price change and confirm checkout reads the new value',
    ],
    expl: 'Find writers, purge on write, bound TTL, then prove freshness.',
  },
  'caching.stampede': {
    prompt: 'Order protection after a popular key expiry stampeded the origin.',
    steps: [
      'Confirm many instances missed the same key together',
      'Coalesce rebuilds so one filler loads origin',
      'Jitter TTLs so hot keys do not expire in lockstep',
      'Shed origin load if the miss storm returns',
    ],
    expl: 'Confirm the herd, coalesce, jitter expiry, then shed if needed.',
  },
  'databases.indexing': {
    prompt: 'Order indexing work for the slow customer_id + created_at checkout query.',
    steps: [
      'Capture the query plan after traffic grew',
      'Add a selective index matching the filter and sort',
      'Recheck write cost on order inserts',
      'Confirm checkout p95 recovered',
    ],
    expl: 'Plan first, index the actual predicate, watch writes, remeasure.',
  },
  'databases.transactions': {
    prompt: 'Order a safe debit-and-ledger write that also calls other services.',
    steps: [
      'Keep the wallet debit and ledger insert in one transaction',
      'Commit before any HTTP side effect',
      'Make retries idempotent with a payment key',
      'Reconcile timeouts against the ledger',
    ],
    expl: 'Atomic money write, then side effects, then idempotent retry.',
  },
  'databases.sharding': {
    prompt: 'Order sharding for per-user timelines on a CPU-bound primary.',
    steps: [
      'Confirm the primary is the limiter, not a missing index',
      'Shard timelines by user id',
      'Keep rare admin reports off the hot path',
      'Plan resharding before the first hotspot appears',
    ],
    expl: 'Prove the need, pick a user key, isolate admin scans, plan growth.',
  },
  'load-balancing.algorithms': {
    prompt: 'Order algorithm choice when some API calls last 5ms and reports last 30s.',
    steps: [
      'Measure request-duration variance',
      'Prefer least-connections over naive round-robin',
      'Avoid hashing that pins long reports to one node',
      'Recheck queueing on the slow backends',
    ],
    expl: 'Uneven durations need least-conn; hashing can pin long work.',
  },
  'load-balancing.l4-l7': {
    prompt: 'Order the L4 vs L7 decision for /api/billing vs /api/search with client TLS.',
    steps: [
      'Confirm routing must inspect the HTTP path',
      'Terminate TLS where the path is visible',
      'Send billing and search to separate pools',
      'Keep identical TCP-only fleets on L4 if path routing is unneeded',
    ],
    expl: 'Path routing needs L7 and TLS termination; plain TCP can stay L4.',
  },
  'load-balancing.health-checks': {
    prompt: 'Order health checks for instances that accept TCP before caches and databases are ready.',
    steps: [
      'Fail readiness until dependencies answer',
      'Keep liveness separate from warmup',
      'Drain in-flight requests on deploy',
      'Only then replace the instance',
    ],
    expl: 'Readiness waits for deps, drain on deploy, then replace.',
  },
  'scalability.horizontal': {
    prompt: 'Order the fix for random logouts after adding API instances.',
    steps: [
      'Confirm sessions live only in local memory',
      'Move session state to a shared store',
      'Make instances share-nothing behind the balancer',
      'Add replicas and verify logins survive instance loss',
    ],
    expl: 'Externalize sessions, then scale out.',
  },
  'scalability.bottlenecks': {
    prompt: 'Order bottleneck analysis when API CPU is idle but one Redis shard is saturated.',
    steps: [
      'Ignore idle API CPU as proof of spare capacity',
      'Inspect Redis CPU and queue depth',
      'Fix or split the hot shard before adding API replicas',
      'Remeasure p99 after the limiter moves',
    ],
    expl: 'The limiter is Redis, not the idle API tier.',
  },
  'scalability.backpressure': {
    prompt: 'Order the response when a worker queue grows without bound.',
    steps: [
      'Cap queue depth and in-flight retries',
      'Reject or delay producers with a clear error',
      'Stop synchronized retry amplification',
      'Scale consumers only after the bound holds',
    ],
    expl: 'Bound the queue, shed, stop retry storms, then add consumers.',
  },
  'reliability.redundancy': {
    prompt: 'Order redundancy work after three replicas in one zone failed together.',
    steps: [
      'Map the availability zone as the shared fate',
      'Place replicas across zones',
      'Size spare capacity for one zone loss',
      'Fail a zone in a drill and confirm the API stays up',
    ],
    expl: 'Leave the shared zone, spread replicas, then drill.',
  },
  'reliability.retry-timeout': {
    prompt: 'Order client hardening after a flaky dependency became a retry storm.',
    steps: [
      'Set a timeout inside the user budget',
      'Cap retries and add jitter',
      'Retry only idempotent calls',
      'Shed load if the dependency error rate stays high',
    ],
    expl: 'Timeout, budgeted jittered retries, idempotency, then shed.',
  },
  'reliability.disaster-recovery': {
    prompt: 'Order DR work when nobody has tested a restore this year.',
    steps: [
      'Write RPO and RTO the business will accept',
      'Restore a backup into an isolated environment',
      'Time the restore against the RTO',
      'Schedule the next drill and record gaps',
    ],
    expl: 'Targets, restore test, time it, then repeat.',
  },
  'consistency.models': {
    prompt: 'Order consistency choices for stale like counts vs transfer balances.',
    steps: [
      'Mark like counts as safe to lag',
      'Mark post-transfer balances as needing a fresh read',
      'Place strong reads only on the money path',
      'Document the lag users may see on the feed',
    ],
    expl: 'Split product operations by the anomaly users would notice.',
  },
  'consistency.consensus': {
    prompt: 'Order leader election so only one controller mutates cluster metadata.',
    steps: [
      'Require a quorum before electing a leader',
      'Fence the old leader after a partition',
      'Allow metadata writes only on the current leader',
      'Rejoin the minority as followers',
    ],
    expl: 'Quorum, fence, single writer, then rejoin.',
  },
  'consistency.conflicts': {
    prompt: 'Order conflict handling when two offline clients edit the same note.',
    steps: [
      'Detect concurrent title and checklist edits',
      'Merge checklist items when the type allows',
      'Surface title conflicts instead of silent last-write-wins',
      'Store both versions until the user resolves the title',
    ],
    expl: 'Detect, merge what is mergeable, and do not silently drop a title.',
  },
  'messaging.queues': {
    prompt: 'Order consumer safety for at-least-once order-placement events.',
    steps: [
      'Treat redelivery as normal',
      'Make charge handling idempotent',
      'Ack only after the ledger write succeeds',
      'Dead-letter poison messages after a bound',
    ],
    expl: 'Expect duplicates, idempotent charges, ack after work.',
  },
  'messaging.pubsub': {
    prompt: 'Order adoption of pub/sub for order.placed without producer fan-out calls.',
    steps: [
      'Publish one order.placed event',
      'Give inventory, email, and analytics separate subscriptions',
      'Keep the producer unaware of new teams',
      'Handle replay per subscriber',
    ],
    expl: 'One event, independent subscriptions, producer stays decoupled.',
  },
  'messaging.ordering': {
    prompt: 'Order the design that keeps one chat conversation in send order.',
    steps: [
      'Partition messages by conversation id',
      'Process each conversation on one ordered lane',
      'Allow different conversations in parallel',
      'Make retries preserve the conversation key',
    ],
    expl: 'Per-conversation keys give order without a global lock.',
  },
  'apis.design': {
    prompt: 'Order the API cleanup after every failure returns HTTP 500 and lists expose table names.',
    steps: [
      'Replace generic 500 bodies with stable error codes',
      'Rename list fields away from raw table names',
      'Keep field meanings stable for the mobile client',
      'Publish the error contract before the next app release',
    ],
    expl: 'Stable errors and resource names first, then the client release.',
  },
  'apis.versioning': {
    prompt: 'Order a compatible rename of a response field already parsed in production.',
    steps: [
      'Add the new field beside the old one',
      'Teach servers to accept both request forms',
      'Deprecate the old field with a sunset window',
      'Remove the old field only after clients move',
    ],
    expl: 'Add, dual-support, deprecate, then remove.',
  },
  'apis.pagination': {
    prompt: 'Order the fix for an admin list that returns 2 million users.',
    steps: [
      'Cap page size immediately',
      'Add a cursor instead of deep offsets',
      'Push filters into the query',
      'Index the filter and sort the cursor uses',
    ],
    expl: 'Bound the list, cursor it, filter in the store, then index.',
  },
  'security.authn': {
    prompt: 'Order authentication hardening for a SPA that keeps a long-lived bearer token in localStorage.',
    steps: [
      'Stop storing long-lived tokens where scripts can read them',
      'Issue short-lived credentials with rotation',
      'Add logout and revocation',
      'Retest XSS impact on session lifetime',
    ],
    expl: 'Shrink token lifetime, rotate, revoke, then retest.',
  },
  'security.authz': {
    prompt: 'Order authorization work when the UI hides Delete user but the API still accepts it.',
    steps: [
      'Enforce the admin check on the API, not only the UI',
      'Default deny delete for non-admins',
      'Scope support-tool access to the minimum role',
      'Audit denied delete attempts',
    ],
    expl: 'Server-side deny, least privilege, then audit.',
  },
  'security.threats': {
    prompt: 'Order a pre-launch threat pass when injection, uploads, and scraping were never listed.',
    steps: [
      'List assets and abuse cases',
      'Validate query and upload inputs',
      'Limit private-data scrape paths',
      'Record residual risk before launch',
    ],
    expl: 'Assets, controls, scrape limits, then residual risk.',
  },
  'observability.metrics': {
    prompt: 'Order an SLO plan for checkout success without a per-user metric label.',
    steps: [
      'Define checkout success as the SLI',
      'Set an SLO the on-call team can defend',
      'Keep labels to a small bounded set',
      'Alert on error-budget burn, not on user-id series',
    ],
    expl: 'SLI, SLO, bounded labels, burn alerts.',
  },
  'observability.logging': {
    prompt: 'Order logging cleanup after debug logs printed authorization headers and emails.',
    steps: [
      'Redact authorization headers and emails',
      'Switch free-form lines to structured fields',
      'Attach a request id',
      'Set retention that matches the new sensitivity',
    ],
    expl: 'Redact, structure, correlate, then retain.',
  },
  'observability.tracing': {
    prompt: 'Order tracing work for slow checkout across five services with healthy host CPU.',
    steps: [
      'Propagate one trace id across the five hops',
      'Record spans on the checkout critical path',
      'Find the hop that holds the tail latency',
      'Fix that hop and remeasure checkout p99',
    ],
    expl: 'Propagate, span the path, find the hop, remeasure.',
  },
  'cdn-edge.caching': {
    prompt: 'Order the fix for authenticated HTML cached at the CDN on URL path only.',
    steps: [
      'Stop caching responses that include a user’s name',
      'Key remaining public assets without private cookies',
      'Vary or bypass cache for authenticated HTML',
      'Purge the leaked objects and retest two users',
    ],
    expl: 'Private HTML leaves the shared cache; public assets keep a safe key.',
  },
  'cdn-edge.geo': {
    prompt: 'Order geo work for 300ms Asia latency to a single US origin.',
    steps: [
      'Measure Asia latency to the US origin',
      'Serve cacheable content from a nearby PoP',
      'Add regional failover if that PoP is unhealthy',
      'Keep dynamic origin calls on a planned path',
    ],
    expl: 'Measure, place cacheable content nearby, then fail over.',
  },
  'cdn-edge.dynamic': {
    prompt: 'Order edge adoption for A/B banners while checkout stays strongly consistent at origin.',
    steps: [
      'Keep checkout charges at origin',
      'Run banner personalization at the edge',
      'Avoid copying database credentials to every PoP',
      'Fall back to origin if the edge function fails',
    ],
    expl: 'Personalize banners at the edge; keep money and secrets at origin.',
  },
  'cost-capacity.unit-economics': {
    prompt: 'Order a cost review after the AWS bill rose 40% with no unit metric.',
    steps: [
      'Compute cost per checkout for last month and this month',
      'Separate traffic growth from unit-cost growth',
      'Inspect egress and idle capacity on the hot path',
      'Change the waste driver and remeasure the unit',
    ],
    expl: 'Unit cost first, then waste, then a targeted change.',
  },
  'cost-capacity.quotas': {
    prompt: 'Order quota work after one tenant’s batch job starved interactive traffic.',
    steps: [
      'Identify the tenant key and the expensive API',
      'Set a burst and sustain limit per tenant',
      'Return a clear reject instead of timing out everyone',
      'Watch interactive latency after the noisy job returns',
    ],
    expl: 'Key the limit, bound burst, reject clearly, then verify neighbors.',
  },
  'cost-capacity.rightsizing': {
    prompt: 'Order a rightsizing pass on 24/7 instances sitting at 8% CPU.',
    steps: [
      'Measure peak vs average utilization',
      'Keep headroom for the real peak, not for fear',
      'Move spare capacity to autoscaling or smaller instances',
      'Watch SLOs after the cut',
    ],
    expl: 'Measure peak, keep honest headroom, then shrink and watch SLOs.',
  },
}

function tokens(s) {
  return new Set((s.toLowerCase().match(/[a-z]{5,}/g) ?? []))
}

function overlap(a, b) {
  const A = tokens(a)
  for (const t of tokens(b)) if (A.has(t)) return true
  return false
}

for (const pack of packs) {
  if (jokeBad[pack.id]) {
    pack.multi.bad = jokeBad[pack.id]
    if (pack.multi.expl.length < 24) pack.multi.expl = `${pack.multi.expl} Joke distractors do not belong in the scored set.`
  }
  const patch = promptPatch[pack.id]
  if (patch?.multi) pack.multi.prompt = patch.multi
  if (patch?.weighted) pack.weighted.prompt = patch.weighted

  if (!overlap(pack.multi.prompt, pack.context)) {
    pack.multi.prompt = `${pack.context.replace(/\.$/, '')}. ${pack.multi.prompt}`
  }
  if (!overlap(pack.weighted.prompt, pack.context)) {
    pack.weighted.prompt = `${pack.context.replace(/\.$/, '')}. ${pack.weighted.prompt}`
  }
  if (!overlap(pack.rank.prompt, pack.context)) {
    pack.rank.prompt = `${pack.context.replace(/\.$/, '')}. ${pack.rank.prompt}`
  }

  const alt = rankAlt[pack.id]
  if (!alt) throw new Error(`missing rankAlt for ${pack.id}`)
  pack.rankAlt = alt
}

writeFileSync(join(here, 'packs.json'), JSON.stringify(packs, null, 2) + '\n')
console.log(`updated ${packs.length} packs`)
