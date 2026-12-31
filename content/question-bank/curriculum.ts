/** Matches seed.sql concept IDs exactly. */

export type SubconceptSpec = {
  id: string
  groupId: string
  title: string
  focus: string
}

export type GroupSpec = {
  id: string
  title: string
  subconcepts: Omit<SubconceptSpec, 'groupId'>[]
}

export const CURRICULUM: GroupSpec[] = [
  {
    id: 'networking',
    title: 'Networking',
    subconcepts: [
      { id: 'networking.latency-throughput', title: 'Latency vs throughput', focus: 'delay versus capacity' },
      { id: 'networking.protocols', title: 'Transport protocols', focus: 'TCP UDP and app protocols' },
      { id: 'networking.connection-management', title: 'Connection management', focus: 'pooling keep-alives lifecycle' },
      { id: 'networking.realtime', title: 'Realtime transports', focus: 'websockets SSE polling' },
    ],
  },
  {
    id: 'storage',
    title: 'Storage',
    subconcepts: [
      { id: 'storage.durability', title: 'Durability', focus: 'replication failure domains' },
      { id: 'storage.access-patterns', title: 'Access patterns', focus: 'sequential random object block' },
      { id: 'storage.replication', title: 'Replication strategies', focus: 'sync async failover' },
    ],
  },
  {
    id: 'caching',
    title: 'Caching',
    subconcepts: [
      { id: 'caching.placement', title: 'Cache placement', focus: 'client CDN app datastore layers' },
      { id: 'caching.invalidation', title: 'Invalidation', focus: 'TTL purge write policies' },
      { id: 'caching.stampede', title: 'Stampede & thundering herd', focus: 'miss bursts origin protection' },
    ],
  },
  {
    id: 'databases',
    title: 'Databases',
    subconcepts: [
      { id: 'databases.indexing', title: 'Indexing', focus: 'primary secondary query plans' },
      { id: 'databases.transactions', title: 'Transactions', focus: 'ACID isolation boundaries' },
      { id: 'databases.sharding', title: 'Sharding', focus: 'partition keys hotspots' },
      { id: 'databases.modeling', title: 'Data modeling', focus: 'entities SQL vs document denormalize' },
      { id: 'databases.search', title: 'Search indexes', focus: 'inverted index ranking' },
      { id: 'databases.unique-ids', title: 'Unique IDs', focus: 'snowflake uuid sequences' },
    ],
  },
  {
    id: 'load-balancing',
    title: 'Load Balancing',
    subconcepts: [
      { id: 'load-balancing.algorithms', title: 'Balancing algorithms', focus: 'round-robin least-conn hashing' },
      { id: 'load-balancing.l4-l7', title: 'L4 vs L7', focus: 'packet vs request routing TLS' },
      { id: 'load-balancing.health-checks', title: 'Health checks', focus: 'active passive drain' },
      { id: 'load-balancing.consistent-hashing', title: 'Consistent hashing', focus: 'ring virtual nodes remaps' },
    ],
  },
  {
    id: 'scalability',
    title: 'Scalability',
    subconcepts: [
      { id: 'scalability.horizontal', title: 'Horizontal scaling', focus: 'stateless shared-nothing' },
      { id: 'scalability.bottlenecks', title: 'Bottleneck analysis', focus: 'limiting resource under load' },
      { id: 'scalability.backpressure', title: 'Backpressure', focus: 'shedding queue bounds' },
      { id: 'scalability.hot-keys', title: 'Hot keys & fan-out', focus: 'celebrity keys read vs write fan-out' },
    ],
  },
  {
    id: 'reliability',
    title: 'Reliability',
    subconcepts: [
      { id: 'reliability.redundancy', title: 'Redundancy', focus: 'N+1 multi-AZ blast radius' },
      { id: 'reliability.retry-timeout', title: 'Retries & timeouts', focus: 'idempotency retry storms' },
      { id: 'reliability.disaster-recovery', title: 'Disaster recovery', focus: 'RPO RTO failover' },
    ],
  },
  {
    id: 'consistency',
    title: 'Consistency',
    subconcepts: [
      { id: 'consistency.models', title: 'Consistency models', focus: 'strong eventual causal' },
      { id: 'consistency.consensus', title: 'Consensus', focus: 'leader election quorum' },
      { id: 'consistency.conflicts', title: 'Conflict resolution', focus: 'LWW CRDT merges' },
      { id: 'consistency.locks', title: 'Distributed locks', focus: 'leases fencing tokens' },
      { id: 'consistency.cap', title: 'CAP trade-offs', focus: 'partition consistency availability' },
    ],
  },
  {
    id: 'messaging',
    title: 'Messaging',
    subconcepts: [
      { id: 'messaging.queues', title: 'Queues', focus: 'at-least-once consumer groups' },
      { id: 'messaging.pubsub', title: 'Pub/sub', focus: 'fan-out subscriptions' },
      { id: 'messaging.ordering', title: 'Ordering guarantees', focus: 'partition keys reorder' },
      { id: 'messaging.streams', title: 'Streams vs queues', focus: 'replay consumer offsets' },
    ],
  },
  {
    id: 'apis',
    title: 'APIs & Contracts',
    subconcepts: [
      { id: 'apis.design', title: 'API design', focus: 'resources error contracts' },
      { id: 'apis.versioning', title: 'Versioning', focus: 'compatible evolution deprecation' },
      { id: 'apis.pagination', title: 'Pagination & filtering', focus: 'cursor offset pushdown' },
      { id: 'apis.requirements', title: 'Requirements & NFRs', focus: 'functional scope latency durability' },
    ],
  },
  {
    id: 'security',
    title: 'Security',
    subconcepts: [
      { id: 'security.authn', title: 'Authentication', focus: 'sessions tokens identity' },
      { id: 'security.authz', title: 'Authorization', focus: 'RBAC ABAC least privilege' },
      { id: 'security.threats', title: 'Threat modeling', focus: 'abuse injection exposure' },
    ],
  },
  {
    id: 'observability',
    title: 'Observability',
    subconcepts: [
      { id: 'observability.metrics', title: 'Metrics', focus: 'SLI SLO cardinality' },
      { id: 'observability.logging', title: 'Logging', focus: 'structured sensitive data' },
      { id: 'observability.tracing', title: 'Tracing', focus: 'spans critical path' },
    ],
  },
  {
    id: 'cdn-edge',
    title: 'CDN & Edge',
    subconcepts: [
      { id: 'cdn-edge.caching', title: 'Edge caching', focus: 'cache keys vary hit ratio' },
      { id: 'cdn-edge.geo', title: 'Geo distribution', focus: 'PoPs regional failover' },
      { id: 'cdn-edge.dynamic', title: 'Dynamic edge', focus: 'edge compute personalization' },
    ],
  },
  {
    id: 'cost-capacity',
    title: 'Cost & Capacity',
    subconcepts: [
      { id: 'cost-capacity.unit-economics', title: 'Unit economics', focus: 'cost per request waste' },
      { id: 'cost-capacity.quotas', title: 'Quotas & limits', focus: 'rate limits fairness' },
      { id: 'cost-capacity.rightsizing', title: 'Rightsizing', focus: 'provisioned on-demand idle' },
      { id: 'cost-capacity.estimation', title: 'Capacity estimation', focus: 'QPS storage bandwidth numbers' },
    ],
  },
]

export function allSubconcepts(): SubconceptSpec[] {
  return CURRICULUM.flatMap((g) =>
    g.subconcepts.map((s) => ({ ...s, groupId: g.id })),
  )
}
