import type { ConceptMeta } from '@backend/assessment/engine'

/** Generated from content/question-bank/curriculum-meta.json — safe for the browser. */
export const CONCEPTS: ConceptMeta[] = [
  { id: 'networking', parentId: null, kind: 'group', title: "Networking", studyPriority: 40, dependencies: [], description: "Latency, throughput, protocols, and connection patterns." },
  { id: 'storage', parentId: null, kind: 'group', title: "Storage", studyPriority: 45, dependencies: ["networking"], description: "Durable storage models, replication, and durability trade-offs." },
  { id: 'caching', parentId: null, kind: 'group', title: "Caching", studyPriority: 35, dependencies: ["storage"], description: "Cache placement, invalidation, and consistency with origin data." },
  { id: 'databases', parentId: null, kind: 'group', title: "Databases", studyPriority: 30, dependencies: ["storage"], description: "Relational and non-relational data stores, indexes, and query patterns." },
  { id: 'load-balancing', parentId: null, kind: 'group', title: "Load Balancing", studyPriority: 40, dependencies: ["networking"], description: "Distributing traffic across instances and regions." },
  { id: 'scalability', parentId: null, kind: 'group', title: "Scalability", studyPriority: 25, dependencies: ["load-balancing","caching"], description: "Horizontal growth, bottlenecks, and capacity planning." },
  { id: 'reliability', parentId: null, kind: 'group', title: "Reliability", studyPriority: 20, dependencies: ["scalability"], description: "Failure modes, redundancy, and recovery strategies." },
  { id: 'consistency', parentId: null, kind: 'group', title: "Consistency", studyPriority: 30, dependencies: ["databases"], description: "Consistency models, coordination, and conflict handling." },
  { id: 'messaging', parentId: null, kind: 'group', title: "Messaging", studyPriority: 35, dependencies: ["reliability"], description: "Async communication, queues, and event-driven designs." },
  { id: 'apis', parentId: null, kind: 'group', title: "APIs & Contracts", studyPriority: 40, dependencies: ["networking"], description: "API shapes, versioning, pagination, and client contracts." },
  { id: 'security', parentId: null, kind: 'group', title: "Security", studyPriority: 15, dependencies: ["apis"], description: "Authn/z, secrets, threat models, and least privilege." },
  { id: 'observability', parentId: null, kind: 'group', title: "Observability", studyPriority: 35, dependencies: ["reliability"], description: "Metrics, logs, traces, and operational feedback loops." },
  { id: 'cdn-edge', parentId: null, kind: 'group', title: "CDN & Edge", studyPriority: 45, dependencies: ["caching","networking"], description: "Edge delivery, geo distribution, and cacheable content." },
  { id: 'cost-capacity', parentId: null, kind: 'group', title: "Cost & Capacity", studyPriority: 50, dependencies: ["scalability"], description: "Unit economics, quotas, and right-sizing." },
  { id: 'networking.latency-throughput', parentId: 'networking', kind: 'subconcept', title: "Latency vs throughput", studyPriority: 40, dependencies: [], description: "Distinguish delay from capacity; identify which metric to optimize.", focus: "delay versus capacity" },
  { id: 'networking.protocols', parentId: 'networking', kind: 'subconcept', title: "Transport protocols", studyPriority: 45, dependencies: ["networking.latency-throughput"], description: "TCP/UDP and application-level protocol choices.", focus: "TCP UDP and app protocols" },
  { id: 'networking.connection-management', parentId: 'networking', kind: 'subconcept', title: "Connection management", studyPriority: 50, dependencies: ["networking.protocols"], description: "Keep-alives, pooling, and connection lifecycle costs.", focus: "pooling keep-alives lifecycle" },
  { id: 'storage.durability', parentId: 'storage', kind: 'subconcept', title: "Durability", studyPriority: 40, dependencies: [], description: "Replication factors and failure domains for durable writes.", focus: "replication failure domains" },
  { id: 'storage.access-patterns', parentId: 'storage', kind: 'subconcept', title: "Access patterns", studyPriority: 45, dependencies: ["storage.durability"], description: "Sequential vs random I/O and object vs block semantics.", focus: "sequential random object block" },
  { id: 'storage.replication', parentId: 'storage', kind: 'subconcept', title: "Replication strategies", studyPriority: 35, dependencies: ["storage.durability"], description: "Sync vs async replication and failover implications.", focus: "sync async failover" },
  { id: 'caching.placement', parentId: 'caching', kind: 'subconcept', title: "Cache placement", studyPriority: 35, dependencies: ["storage.access-patterns"], description: "Client, CDN, application, and datastore cache layers.", focus: "client CDN app datastore layers" },
  { id: 'caching.invalidation', parentId: 'caching', kind: 'subconcept', title: "Invalidation", studyPriority: 30, dependencies: ["caching.placement"], description: "TTL, explicit purge, and write-through/write-back trade-offs.", focus: "TTL purge write policies" },
  { id: 'caching.stampede', parentId: 'caching', kind: 'subconcept', title: "Stampede & thundering herd", studyPriority: 40, dependencies: ["caching.invalidation"], description: "Protect origins under cache miss bursts.", focus: "miss bursts origin protection" },
  { id: 'databases.indexing', parentId: 'databases', kind: 'subconcept', title: "Indexing", studyPriority: 30, dependencies: ["storage.access-patterns"], description: "Primary/secondary indexes and query planning basics.", focus: "primary secondary query plans" },
  { id: 'databases.transactions', parentId: 'databases', kind: 'subconcept', title: "Transactions", studyPriority: 25, dependencies: ["databases.indexing"], description: "ACID boundaries and isolation levels.", focus: "ACID isolation boundaries" },
  { id: 'databases.sharding', parentId: 'databases', kind: 'subconcept', title: "Sharding", studyPriority: 35, dependencies: ["databases.indexing"], description: "Partition keys, hotspots, and cross-shard queries.", focus: "partition keys hotspots" },
  { id: 'load-balancing.algorithms', parentId: 'load-balancing', kind: 'subconcept', title: "Balancing algorithms", studyPriority: 40, dependencies: ["networking.connection-management"], description: "Round-robin, least-conn, and consistent hashing.", focus: "round-robin least-conn hashing" },
  { id: 'load-balancing.l4-l7', parentId: 'load-balancing', kind: 'subconcept', title: "L4 vs L7", studyPriority: 35, dependencies: ["load-balancing.algorithms"], description: "Packet vs request routing and TLS termination.", focus: "packet vs request routing TLS" },
  { id: 'load-balancing.health-checks', parentId: 'load-balancing', kind: 'subconcept', title: "Health checks", studyPriority: 40, dependencies: ["load-balancing.l4-l7"], description: "Active/passive probes and graceful drain.", focus: "active passive drain" },
  { id: 'scalability.horizontal', parentId: 'scalability', kind: 'subconcept', title: "Horizontal scaling", studyPriority: 25, dependencies: ["load-balancing.health-checks"], description: "Stateless services and shared-nothing growth.", focus: "stateless shared-nothing" },
  { id: 'scalability.bottlenecks', parentId: 'scalability', kind: 'subconcept', title: "Bottleneck analysis", studyPriority: 20, dependencies: ["scalability.horizontal"], description: "Find the limiting resource under load.", focus: "limiting resource under load" },
  { id: 'scalability.backpressure', parentId: 'scalability', kind: 'subconcept', title: "Backpressure", studyPriority: 30, dependencies: ["scalability.bottlenecks"], description: "Load shedding and queue bounds under overload.", focus: "shedding queue bounds" },
  { id: 'reliability.redundancy', parentId: 'reliability', kind: 'subconcept', title: "Redundancy", studyPriority: 20, dependencies: ["scalability.horizontal"], description: "N+1, multi-AZ, and blast-radius containment.", focus: "N+1 multi-AZ blast radius" },
  { id: 'reliability.retry-timeout', parentId: 'reliability', kind: 'subconcept', title: "Retries & timeouts", studyPriority: 25, dependencies: ["reliability.redundancy"], description: "Idempotency, budgets, and retry storms.", focus: "idempotency retry storms" },
  { id: 'reliability.disaster-recovery', parentId: 'reliability', kind: 'subconcept', title: "Disaster recovery", studyPriority: 30, dependencies: ["storage.replication","reliability.redundancy"], description: "RPO/RTO targets and failover runbooks.", focus: "RPO RTO failover" },
  { id: 'consistency.models', parentId: 'consistency', kind: 'subconcept', title: "Consistency models", studyPriority: 30, dependencies: ["databases.transactions"], description: "Strong, eventual, and causal consistency.", focus: "strong eventual causal" },
  { id: 'consistency.consensus', parentId: 'consistency', kind: 'subconcept', title: "Consensus", studyPriority: 35, dependencies: ["consistency.models"], description: "Leader election and quorum writes.", focus: "leader election quorum" },
  { id: 'consistency.conflicts', parentId: 'consistency', kind: 'subconcept', title: "Conflict resolution", studyPriority: 40, dependencies: ["consistency.models"], description: "LWW, CRDTs, and application merges.", focus: "LWW CRDT merges" },
  { id: 'messaging.queues', parentId: 'messaging', kind: 'subconcept', title: "Queues", studyPriority: 35, dependencies: ["reliability.retry-timeout"], description: "At-least-once delivery and consumer groups.", focus: "at-least-once consumer groups" },
  { id: 'messaging.pubsub', parentId: 'messaging', kind: 'subconcept', title: "Pub/sub", studyPriority: 40, dependencies: ["messaging.queues"], description: "Fan-out patterns and subscription semantics.", focus: "fan-out subscriptions" },
  { id: 'messaging.ordering', parentId: 'messaging', kind: 'subconcept', title: "Ordering guarantees", studyPriority: 45, dependencies: ["messaging.queues"], description: "Partition keys and out-of-order handling.", focus: "partition keys reorder" },
  { id: 'apis.design', parentId: 'apis', kind: 'subconcept', title: "API design", studyPriority: 40, dependencies: ["networking.protocols"], description: "Resource modeling and error contracts.", focus: "resources error contracts" },
  { id: 'apis.versioning', parentId: 'apis', kind: 'subconcept', title: "Versioning", studyPriority: 45, dependencies: ["apis.design"], description: "Compatible evolution and deprecation.", focus: "compatible evolution deprecation" },
  { id: 'apis.pagination', parentId: 'apis', kind: 'subconcept', title: "Pagination & filtering", studyPriority: 50, dependencies: ["apis.design","databases.indexing"], description: "Cursor vs offset and filter pushdown.", focus: "cursor offset pushdown" },
  { id: 'security.authn', parentId: 'security', kind: 'subconcept', title: "Authentication", studyPriority: 15, dependencies: ["apis.design"], description: "Sessions, tokens, and identity proofs.", focus: "sessions tokens identity" },
  { id: 'security.authz', parentId: 'security', kind: 'subconcept', title: "Authorization", studyPriority: 15, dependencies: ["security.authn"], description: "RBAC/ABAC and least privilege.", focus: "RBAC ABAC least privilege" },
  { id: 'security.threats', parentId: 'security', kind: 'subconcept', title: "Threat modeling", studyPriority: 20, dependencies: ["security.authz"], description: "Abuse cases, injection, and data exposure.", focus: "abuse injection exposure" },
  { id: 'observability.metrics', parentId: 'observability', kind: 'subconcept', title: "Metrics", studyPriority: 35, dependencies: ["reliability.redundancy"], description: "SLIs/SLOs and cardinality control.", focus: "SLI SLO cardinality" },
  { id: 'observability.logging', parentId: 'observability', kind: 'subconcept', title: "Logging", studyPriority: 40, dependencies: ["observability.metrics"], description: "Structured logs and sensitive-data hygiene.", focus: "structured sensitive data" },
  { id: 'observability.tracing', parentId: 'observability', kind: 'subconcept', title: "Tracing", studyPriority: 35, dependencies: ["observability.logging"], description: "Distributed spans and critical-path analysis.", focus: "spans critical path" },
  { id: 'cdn-edge.caching', parentId: 'cdn-edge', kind: 'subconcept', title: "Edge caching", studyPriority: 45, dependencies: ["caching.placement"], description: "Cache keys, vary headers, and hit ratio.", focus: "cache keys vary hit ratio" },
  { id: 'cdn-edge.geo', parentId: 'cdn-edge', kind: 'subconcept', title: "Geo distribution", studyPriority: 50, dependencies: ["cdn-edge.caching"], description: "Pop selection and regional failover.", focus: "PoPs regional failover" },
  { id: 'cdn-edge.dynamic', parentId: 'cdn-edge', kind: 'subconcept', title: "Dynamic edge", studyPriority: 55, dependencies: ["cdn-edge.caching"], description: "Edge compute vs origin for personalization.", focus: "edge compute personalization" },
  { id: 'cost-capacity.unit-economics', parentId: 'cost-capacity', kind: 'subconcept', title: "Unit economics", studyPriority: 50, dependencies: ["scalability.horizontal"], description: "Cost per request/user and waste drivers.", focus: "cost per request waste" },
  { id: 'cost-capacity.quotas', parentId: 'cost-capacity', kind: 'subconcept', title: "Quotas & limits", studyPriority: 45, dependencies: ["apis.design"], description: "Rate limits and multi-tenant fairness.", focus: "rate limits fairness" },
  { id: 'cost-capacity.rightsizing', parentId: 'cost-capacity', kind: 'subconcept', title: "Rightsizing", studyPriority: 50, dependencies: ["cost-capacity.unit-economics"], description: "Provisioned vs on-demand and idle capacity.", focus: "provisioned on-demand idle" },
]

export const CONCEPT_GROUPS = CONCEPTS.filter((c) => c.kind === 'group')

export function conceptTitle(id: string): string {
  return CONCEPTS.find((c) => c.id === id)?.title ?? id
}

export function conceptMeta(id: string): ConceptMeta | undefined {
  return CONCEPTS.find((c) => c.id === id)
}
