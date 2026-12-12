-- Curriculum shell: 14 concept groups × 3 subconcepts each.
-- Idempotent.
-- Question bank: also run `aws amplifygen3 local backend seed --file seeds/question-bank.sql`
-- (or concatenate after this file in ops scripts). Generated from content/question-bank/.

insert into public.concept (id, parent_id, kind, title, description, sort_order, study_priority, dependencies)
values
  ('networking', null, 'group', 'Networking', 'Latency, throughput, protocols, and connection patterns.', 1, 40, '[]'::jsonb),
  ('storage', null, 'group', 'Storage', 'Durable storage models, replication, and durability trade-offs.', 2, 45, '["networking"]'::jsonb),
  ('caching', null, 'group', 'Caching', 'Cache placement, invalidation, and consistency with origin data.', 3, 35, '["storage"]'::jsonb),
  ('databases', null, 'group', 'Databases', 'Relational and non-relational data stores, indexes, and query patterns.', 4, 30, '["storage"]'::jsonb),
  ('load-balancing', null, 'group', 'Load Balancing', 'Distributing traffic across instances and regions.', 5, 40, '["networking"]'::jsonb),
  ('scalability', null, 'group', 'Scalability', 'Horizontal growth, bottlenecks, and capacity planning.', 6, 25, '["load-balancing","caching"]'::jsonb),
  ('reliability', null, 'group', 'Reliability', 'Failure modes, redundancy, and recovery strategies.', 7, 20, '["scalability"]'::jsonb),
  ('consistency', null, 'group', 'Consistency', 'Consistency models, coordination, and conflict handling.', 8, 30, '["databases"]'::jsonb),
  ('messaging', null, 'group', 'Messaging', 'Async communication, queues, and event-driven designs.', 9, 35, '["reliability"]'::jsonb),
  ('apis', null, 'group', 'APIs & Contracts', 'API shapes, versioning, pagination, and client contracts.', 10, 40, '["networking"]'::jsonb),
  ('security', null, 'group', 'Security', 'Authn/z, secrets, threat models, and least privilege.', 11, 15, '["apis"]'::jsonb),
  ('observability', null, 'group', 'Observability', 'Metrics, logs, traces, and operational feedback loops.', 12, 35, '["reliability"]'::jsonb),
  ('cdn-edge', null, 'group', 'CDN & Edge', 'Edge delivery, geo distribution, and cacheable content.', 13, 45, '["caching","networking"]'::jsonb),
  ('cost-capacity', null, 'group', 'Cost & Capacity', 'Unit economics, quotas, and right-sizing.', 14, 50, '["scalability"]'::jsonb)
on conflict (id) do update set
  title = excluded.title,
  description = excluded.description,
  sort_order = excluded.sort_order,
  study_priority = excluded.study_priority,
  dependencies = excluded.dependencies;

insert into public.concept (id, parent_id, kind, title, description, sort_order, study_priority, dependencies)
values
  -- networking
  ('networking.latency-throughput', 'networking', 'subconcept', 'Latency vs throughput', 'Distinguish delay from capacity; identify which metric to optimize.', 1, 40, '[]'::jsonb),
  ('networking.protocols', 'networking', 'subconcept', 'Transport protocols', 'TCP/UDP and application-level protocol choices.', 2, 45, '[]'::jsonb),
  ('networking.connection-management', 'networking', 'subconcept', 'Connection management', 'Keep-alives, pooling, and connection lifecycle costs.', 3, 50, '[]'::jsonb),
  -- storage
  ('storage.durability', 'storage', 'subconcept', 'Durability', 'Replication factors and failure domains for durable writes.', 1, 40, '[]'::jsonb),
  ('storage.access-patterns', 'storage', 'subconcept', 'Access patterns', 'Sequential vs random I/O and object vs block semantics.', 2, 45, '[]'::jsonb),
  ('storage.replication', 'storage', 'subconcept', 'Replication strategies', 'Sync vs async replication and failover implications.', 3, 35, '[]'::jsonb),
  -- caching
  ('caching.placement', 'caching', 'subconcept', 'Cache placement', 'Client, CDN, application, and datastore cache layers.', 1, 35, '[]'::jsonb),
  ('caching.invalidation', 'caching', 'subconcept', 'Invalidation', 'TTL, explicit purge, and write-through/write-back trade-offs.', 2, 30, '[]'::jsonb),
  ('caching.stampede', 'caching', 'subconcept', 'Stampede & thundering herd', 'Protect origins under cache miss bursts.', 3, 40, '[]'::jsonb),
  -- databases
  ('databases.indexing', 'databases', 'subconcept', 'Indexing', 'Primary/secondary indexes and query planning basics.', 1, 30, '[]'::jsonb),
  ('databases.transactions', 'databases', 'subconcept', 'Transactions', 'ACID boundaries and isolation levels.', 2, 25, '[]'::jsonb),
  ('databases.sharding', 'databases', 'subconcept', 'Sharding', 'Partition keys, hotspots, and cross-shard queries.', 3, 35, '[]'::jsonb),
  -- load-balancing
  ('load-balancing.algorithms', 'load-balancing', 'subconcept', 'Balancing algorithms', 'Round-robin, least-conn, and consistent hashing.', 1, 40, '[]'::jsonb),
  ('load-balancing.l4-l7', 'load-balancing', 'subconcept', 'L4 vs L7', 'Packet vs request routing and TLS termination.', 2, 35, '[]'::jsonb),
  ('load-balancing.health-checks', 'load-balancing', 'subconcept', 'Health checks', 'Active/passive probes and graceful drain.', 3, 40, '[]'::jsonb),
  -- scalability
  ('scalability.horizontal', 'scalability', 'subconcept', 'Horizontal scaling', 'Stateless services and shared-nothing growth.', 1, 25, '[]'::jsonb),
  ('scalability.bottlenecks', 'scalability', 'subconcept', 'Bottleneck analysis', 'Find the limiting resource under load.', 2, 20, '[]'::jsonb),
  ('scalability.backpressure', 'scalability', 'subconcept', 'Backpressure', 'Load shedding and queue bounds under overload.', 3, 30, '[]'::jsonb),
  -- reliability
  ('reliability.redundancy', 'reliability', 'subconcept', 'Redundancy', 'N+1, multi-AZ, and blast-radius containment.', 1, 20, '[]'::jsonb),
  ('reliability.retry-timeout', 'reliability', 'subconcept', 'Retries & timeouts', 'Idempotency, budgets, and retry storms.', 2, 25, '[]'::jsonb),
  ('reliability.disaster-recovery', 'reliability', 'subconcept', 'Disaster recovery', 'RPO/RTO targets and failover runbooks.', 3, 30, '[]'::jsonb),
  -- consistency
  ('consistency.models', 'consistency', 'subconcept', 'Consistency models', 'Strong, eventual, and causal consistency.', 1, 30, '[]'::jsonb),
  ('consistency.consensus', 'consistency', 'subconcept', 'Consensus', 'Leader election and quorum writes.', 2, 35, '[]'::jsonb),
  ('consistency.conflicts', 'consistency', 'subconcept', 'Conflict resolution', 'LWW, CRDTs, and application merges.', 3, 40, '[]'::jsonb),
  -- messaging
  ('messaging.queues', 'messaging', 'subconcept', 'Queues', 'At-least-once delivery and consumer groups.', 1, 35, '[]'::jsonb),
  ('messaging.pubsub', 'messaging', 'subconcept', 'Pub/sub', 'Fan-out patterns and subscription semantics.', 2, 40, '[]'::jsonb),
  ('messaging.ordering', 'messaging', 'subconcept', 'Ordering guarantees', 'Partition keys and out-of-order handling.', 3, 45, '[]'::jsonb),
  -- apis
  ('apis.design', 'apis', 'subconcept', 'API design', 'Resource modeling and error contracts.', 1, 40, '[]'::jsonb),
  ('apis.versioning', 'apis', 'subconcept', 'Versioning', 'Compatible evolution and deprecation.', 2, 45, '[]'::jsonb),
  ('apis.pagination', 'apis', 'subconcept', 'Pagination & filtering', 'Cursor vs offset and filter pushdown.', 3, 50, '[]'::jsonb),
  -- security
  ('security.authn', 'security', 'subconcept', 'Authentication', 'Sessions, tokens, and identity proofs.', 1, 15, '[]'::jsonb),
  ('security.authz', 'security', 'subconcept', 'Authorization', 'RBAC/ABAC and least privilege.', 2, 15, '[]'::jsonb),
  ('security.threats', 'security', 'subconcept', 'Threat modeling', 'Abuse cases, injection, and data exposure.', 3, 20, '[]'::jsonb),
  -- observability
  ('observability.metrics', 'observability', 'subconcept', 'Metrics', 'SLIs/SLOs and cardinality control.', 1, 35, '[]'::jsonb),
  ('observability.logging', 'observability', 'subconcept', 'Logging', 'Structured logs and sensitive-data hygiene.', 2, 40, '[]'::jsonb),
  ('observability.tracing', 'observability', 'subconcept', 'Tracing', 'Distributed spans and critical-path analysis.', 3, 35, '[]'::jsonb),
  -- cdn-edge
  ('cdn-edge.caching', 'cdn-edge', 'subconcept', 'Edge caching', 'Cache keys, vary headers, and hit ratio.', 1, 45, '[]'::jsonb),
  ('cdn-edge.geo', 'cdn-edge', 'subconcept', 'Geo distribution', 'Pop selection and regional failover.', 2, 50, '[]'::jsonb),
  ('cdn-edge.dynamic', 'cdn-edge', 'subconcept', 'Dynamic edge', 'Edge compute vs origin for personalization.', 3, 55, '[]'::jsonb),
  -- cost-capacity
  ('cost-capacity.unit-economics', 'cost-capacity', 'subconcept', 'Unit economics', 'Cost per request/user and waste drivers.', 1, 50, '[]'::jsonb),
  ('cost-capacity.quotas', 'cost-capacity', 'subconcept', 'Quotas & limits', 'Rate limits and multi-tenant fairness.', 2, 45, '[]'::jsonb),
  ('cost-capacity.rightsizing', 'cost-capacity', 'subconcept', 'Rightsizing', 'Provisioned vs on-demand and idle capacity.', 3, 50, '[]'::jsonb)
on conflict (id) do update set
  parent_id = excluded.parent_id,
  title = excluded.title,
  description = excluded.description,
  sort_order = excluded.sort_order,
  study_priority = excluded.study_priority,
  dependencies = excluded.dependencies;
