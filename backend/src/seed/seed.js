require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Service = require('../models/Service');
const Incident = require('../models/Incident');

async function seed() {
  await connectDB(process.env.MONGO_URI);

  await Incident.deleteMany({});
  await Service.deleteMany({});

  const services = await Service.insertMany([
    {
      name: 'Auth API',
      slug: 'auth-api',
      tier: 'Tier-1',
      ownerTeam: 'Identity Platform',
      runbookUrl: 'https://runbooks.example.com/auth-api',
      runbookSteps: [
        'Check JWT signing key rotation logs in KMS',
        'Inspect Redis session store latency and connection pool',
        'Verify OAuth callback error rate in API Gateway',
      ],
    },
    {
      name: 'Payment Gateway',
      slug: 'payment-gateway',
      tier: 'Tier-1',
      ownerTeam: 'Billing Core',
      runbookUrl: 'https://runbooks.example.com/payment-gateway',
      runbookSteps: [
        'Check upstream processor webhook timeout metrics',
        'Inspect dead-letter queue depth for failed retries',
        'Enable circuit breaker fallback if 5xx > 5%',
      ],
    },
    {
      name: 'Notification Worker',
      slug: 'notification-worker',
      tier: 'Tier-2',
      ownerTeam: 'Messaging',
      runbookUrl: 'https://runbooks.example.com/notifications',
      runbookSteps: [
        'Check SMTP/SES bounce & throttle rates',
        'Restart stuck consumer pods if lag > 5,000 messages',
      ],
    },
    {
      name: 'API Gateway',
      slug: 'api-gateway',
      tier: 'Tier-1',
      ownerTeam: 'Cloud Edge',
      runbookUrl: 'https://runbooks.example.com/api-gateway',
      runbookSteps: [
        'Verify upstream health checks across availability zones',
        'Check rate-limiter memory saturation',
      ],
    },
  ]);

  const now = Date.now();
  const minsAgo = (m) => new Date(now - m * 60000);

  await Incident.insertMany([
    {
      incidentKey: 'INC-101',
      title: 'Token validation 502 spike on US-East edge',
      description: 'Elevated 502 responses observed after Redis failover in us-east-1.',
      serviceId: services[0]._id,
      severity: 'SEV-1',
      status: 'Investigating',
      assignee: 'Srinath A.',
      createdAt: minsAgo(28),
      timeline: [
        { timestamp: minsAgo(28), status: 'Open', message: 'Incident opened via alertmanager', actor: 'AlertBot' },
        { timestamp: minsAgo(20), status: 'Investigating', message: 'Tracing Redis connection timeouts on auth pods', actor: 'Srinath A.' },
      ],
    },
    {
      incidentKey: 'INC-102',
      title: 'Webhook retry queue backlog exceeding 2,000 events',
      description: 'Delayed settlement callbacks from payment provider.',
      serviceId: services[1]._id,
      severity: 'SEV-2',
      status: 'Open',
      assignee: 'On-Call Billing',
      createdAt: minsAgo(15),
      timeline: [
        { timestamp: minsAgo(15), status: 'Open', message: 'Incident opened', actor: 'On-Call Billing' },
      ],
    },
    {
      incidentKey: 'INC-103',
      title: 'Email delivery latency on password reset flows',
      description: 'SMTP pool saturated during batch digest job.',
      serviceId: services[2]._id,
      severity: 'SEV-3',
      status: 'Resolved',
      assignee: 'Srinath A.',
      rootCause: 'Batch digest job shared the transactional SMTP connection pool; isolated pools.',
      createdAt: minsAgo(180),
      resolvedAt: minsAgo(140),
      timeline: [
        { timestamp: minsAgo(180), status: 'Open', message: 'Incident opened', actor: 'AlertBot' },
        { timestamp: minsAgo(165), status: 'Investigating', message: 'Identified shared SMTP queue contention', actor: 'Srinath A.' },
        { timestamp: minsAgo(140), status: 'Resolved', message: 'Separated transactional and batch workers', actor: 'Srinath A.' },
      ],
    },
    {
      incidentKey: 'INC-104',
      title: 'Rate-limiter config drift after canary rollout',
      description: 'Strict burst limit applied to /api/v1/profile.',
      serviceId: services[3]._id,
      severity: 'SEV-2',
      status: 'Resolved',
      assignee: 'Cloud Edge',
      rootCause: 'Canary Helm chart overrode default burst limit; rolled back config value.',
      createdAt: minsAgo(320),
      resolvedAt: minsAgo(290),
      timeline: [
        { timestamp: minsAgo(320), status: 'Open', message: 'Incident opened', actor: 'AlertBot' },
        { timestamp: minsAgo(290), status: 'Resolved', message: 'Rolled back Helm values', actor: 'Cloud Edge' },
      ],
    },
  ]);

  console.log('Seeded 4 services and 4 incidents successfully');
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});