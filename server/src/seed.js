import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { Service } from './models/Service.js';
import { Incident } from './models/Incident.js';
import { syncServiceStatus } from './utils/statusSync.js';

const hoursAgo = (h) => new Date(Date.now() - h * 60 * 60 * 1000);
const daysAgo = (d, extraHours = 0) =>
  new Date(Date.now() - (d * 24 + extraHours) * 60 * 60 * 1000);

const SAMPLE_SERVICES = [
  {
    name: 'API Gateway',
    description: 'Primary edge routing, rate limiting, and TLS termination for all client APIs.',
    category: 'Networking',
    environment: 'Production',
    ownerTeam: 'Platform Edge',
    uptimeTarget: 99.99,
    region: 'ap-south-1',
    status: 'Operational',
  },
  {
    name: 'Identity & Auth Service',
    description: 'OAuth 2.0 token issuance, SSO federation, and session validation.',
    category: 'Auth',
    environment: 'Production',
    ownerTeam: 'Security Core',
    uptimeTarget: 99.95,
    region: 'ap-south-1',
    status: 'Operational',
  },
  {
    name: 'Primary MongoDB Cluster',
    description: 'Replicated NoSQL datastore serving tenant configurations and audit logs.',
    category: 'Database',
    environment: 'Production',
    ownerTeam: 'Data Infrastructure',
    uptimeTarget: 99.95,
    region: 'ap-south-1',
    status: 'Operational',
  },
  {
    name: 'CI/CD Build Runners',
    description: 'Autoscaling container runners for pull request checks and deployments.',
    category: 'CI/CD',
    environment: 'Production',
    ownerTeam: 'DevEx',
    uptimeTarget: 99.5,
    region: 'us-east-1',
    status: 'Operational',
  },
  {
    name: 'Metrics Ingestion Pipeline',
    description: 'High-throughput telemetry collector aggregating Prometheus and log streams.',
    category: 'Observability',
    environment: 'Production',
    ownerTeam: 'SRE',
    uptimeTarget: 99.9,
    region: 'ap-south-1',
    status: 'Operational',
  },
  {
    name: 'Object Storage Gateway',
    description: 'Signed artifact uploads, backups, and static asset distribution.',
    category: 'Storage',
    environment: 'Production',
    ownerTeam: 'Cloud Core',
    uptimeTarget: 99.99,
    region: 'eu-central-1',
    status: 'Maintenance',
  },
];

async function seed() {
  await connectDB(env.mongodbUri);

  console.log('Clearing existing services and incidents...');
  await Incident.deleteMany({});
  await Service.deleteMany({});

  const services = await Service.insertMany(SAMPLE_SERVICES);
  const byName = new Map(services.map((s) => [s.name, s]));

  const incidents = [
    {
      code: 'INC-2401A',
      title: 'Elevated p99 latency on API Gateway routes',
      description:
        'Requests hitting /v2/deployments in ap-south-1 are experiencing 1.8s–3.2s p99 latency following an upstream ingress rollout.',
      service: byName.get('API Gateway')._id,
      severity: 'P2',
      status: 'Identified',
      assignee: 'Rajeev Nandan',
      impactSummary: '~18% of regional API traffic sees slower response times; no hard failures.',
      rootCause: 'Connection pool exhaustion on newly deployed ingress pods due to lowered keep-alive limit.',
      startedAt: hoursAgo(3),
      timeline: [
        {
          message: 'Alert triggered: p99 latency exceeded 1,500ms threshold for 5 consecutive minutes.',
          status: 'Investigating',
          author: 'PagerDuty Bot',
          createdAt: hoursAgo(3),
        },
        {
          message: 'Correlated latency spike with canary ingress config change; rolling out tuned keep-alive settings.',
          status: 'Identified',
          author: 'Rajeev Nandan',
          createdAt: hoursAgo(1.5),
        },
      ],
    },
    {
      code: 'INC-2402B',
      title: 'CI/CD runner queue delays on Linux pool',
      description:
        'Container build jobs are waiting 6–10 minutes before acquiring a runner during peak merge hours.',
      service: byName.get('CI/CD Build Runners')._id,
      severity: 'P3',
      status: 'Monitoring',
      assignee: 'Ananya Rao',
      impactSummary: 'Deployment pipelines delayed by up to 10 minutes; production traffic unaffected.',
      rootCause: 'Autoscaler cooldown was set to 8 minutes instead of 2 minutes after recent node template upgrade.',
      startedAt: hoursAgo(6),
      timeline: [
        {
          message: 'Engineers reported stalled PR checks; inspecting autoscaling group metrics.',
          status: 'Investigating',
          author: 'Ananya Rao',
          createdAt: hoursAgo(6),
        },
        {
          message: 'Increased warm runner pool from 4 to 10 nodes and adjusted cooldown policy.',
          status: 'Monitoring',
          author: 'Ananya Rao',
          createdAt: hoursAgo(2),
        },
      ],
    },
    {
      code: 'INC-2403C',
      title: 'Brief SSO callback timeout during certificate rotation',
      description:
        'Users attempting OAuth login received intermittent 504 errors while edge certificates propagated.',
      service: byName.get('Identity & Auth Service')._id,
      severity: 'P1',
      status: 'Resolved',
      assignee: 'Kiran Verma',
      impactSummary: 'New login attempts failed for 11 minutes; existing sessions remained valid.',
      rootCause: 'Stale JWKS cache entry on two auth pods after automated key rotation.',
      startedAt: daysAgo(1, 5),
      resolvedAt: new Date(daysAgo(1, 5).getTime() + 42 * 60000),
      timeline: [
        {
          message: 'Spike in 504 responses on /oauth/callback detected by synthetic probes.',
          status: 'Investigating',
          author: 'Kiran Verma',
          createdAt: daysAgo(1, 5),
        },
        {
          message: 'Flushed JWKS cache and performed rolling restart of auth replicas.',
          status: 'Monitoring',
          author: 'Kiran Verma',
          createdAt: new Date(daysAgo(1, 5).getTime() + 26 * 60000),
        },
        {
          message: 'Error rate returned to 0.01% across all regions. Postmortem scheduled.',
          status: 'Resolved',
          author: 'Kiran Verma',
          createdAt: new Date(daysAgo(1, 5).getTime() + 42 * 60000),
        },
      ],
    },
    {
      code: 'INC-2404D',
      title: 'Delayed metric scrape intervals in telemetry pipeline',
      description:
        'Dashboard graphs lagged by roughly 4 minutes due to Kafka consumer rebalance loop.',
      service: byName.get('Metrics Ingestion Pipeline')._id,
      severity: 'P3',
      status: 'Resolved',
      assignee: 'Meera Iyer',
      impactSummary: 'Delayed observability charts; alerting rules evaluated on fallback path.',
      rootCause: 'Batch size spike caused consumer poll timeout and repeated rebalances.',
      startedAt: daysAgo(3, 2),
      resolvedAt: new Date(daysAgo(3, 2).getTime() + 65 * 60000),
      timeline: [
        {
          message: 'Investigating consumer lag alert on telemetry-raw topic.',
          status: 'Investigating',
          author: 'Meera Iyer',
          createdAt: daysAgo(3, 2),
        },
        {
          message: 'Reduced max.poll.records and scaled consumer group to 6 partitions.',
          status: 'Resolved',
          author: 'Meera Iyer',
          createdAt: new Date(daysAgo(3, 2).getTime() + 65 * 60000),
        },
      ],
    },
    {
      code: 'INC-2405E',
      title: 'Primary MongoDB read replica lag spike',
      description:
        'Secondary replica fell 18 seconds behind primary during scheduled analytics export.',
      service: byName.get('Primary MongoDB Cluster')._id,
      severity: 'P2',
      status: 'Resolved',
      assignee: 'Vikram Patel',
      impactSummary: 'Read-heavy reporting queries returned slightly stale records.',
      rootCause: 'Unindexed aggregation pipeline triggered high disk I/O during backup window.',
      startedAt: daysAgo(5, 4),
      resolvedAt: new Date(daysAgo(5, 4).getTime() + 50 * 60000),
      timeline: [
        {
          message: 'Replica lag alert fired at 18s behind primary.',
          status: 'Investigating',
          author: 'Vikram Patel',
          createdAt: daysAgo(5, 4),
        },
        {
          message: 'Paused export job, added compound index, and confirmed lag dropped below 1s.',
          status: 'Resolved',
          author: 'Vikram Patel',
          createdAt: new Date(daysAgo(5, 4).getTime() + 50 * 60000),
        },
      ],
    },
    {
      code: 'INC-2406F',
      title: 'TLS cipher mismatch for legacy webhook clients',
      description:
        'Three enterprise webhook subscribers failed handshakes after tightening edge TLS policy.',
      service: byName.get('API Gateway')._id,
      severity: 'P4',
      status: 'Resolved',
      assignee: 'Rajeev Nandan',
      impactSummary: 'Affected only legacy TLS 1.2 clients without modern cipher suites.',
      rootCause: 'Edge policy inadvertently dropped ECDHE-RSA-AES128-GCM-SHA256.',
      startedAt: daysAgo(8, 1),
      resolvedAt: new Date(daysAgo(8, 1).getTime() + 30 * 60000),
      timeline: [
        {
          message: 'Reproduced handshake failure against staging endpoint.',
          status: 'Identified',
          author: 'Rajeev Nandan',
          createdAt: daysAgo(8, 1),
        },
        {
          message: 'Restored approved cipher suite and notified affected subscribers.',
          status: 'Resolved',
          author: 'Rajeev Nandan',
          createdAt: new Date(daysAgo(8, 1).getTime() + 30 * 60000),
        },
      ],
    },
    {
      code: 'INC-2407G',
      title: 'Transient DNS resolution errors on EU storage endpoint',
      description:
        'Intermittent NXDOMAIN responses observed from eu-central-1 health probes.',
      service: byName.get('Object Storage Gateway')._id,
      severity: 'P3',
      status: 'Resolved',
      assignee: 'Ananya Rao',
      impactSummary: 'Retry logic masked most errors; 0.3% of uploads needed a manual retry.',
      rootCause: 'Short TTL during DNS provider migration caused brief cache misses.',
      startedAt: daysAgo(11, 3),
      resolvedAt: new Date(daysAgo(11, 3).getTime() + 35 * 60000),
      timeline: [
        {
          message: 'DNS propagation stabilized and probe pass rate returned to 100%.',
          status: 'Resolved',
          author: 'Ananya Rao',
          createdAt: new Date(daysAgo(11, 3).getTime() + 35 * 60000),
        },
      ],
    },
  ];

  for (const data of incidents) {
    const doc = new Incident(data);
    await doc.save();
  }

  for (const service of services) {
    await syncServiceStatus(service._id);
  }

  console.log(`Seeded ${services.length} services and ${incidents.length} incidents.`);
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err.message);
  await disconnectDB();
  process.exit(1);
});
