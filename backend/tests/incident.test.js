const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const app = require('../src/app');
const Service = require('../src/models/Service');
const Incident = require('../src/models/Incident');

jest.setTimeout(60000);

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  await Incident.deleteMany({});
  await Service.deleteMany({});
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongoServer) await mongoServer.stop();
});

describe('PulseOps API Integration Tests', () => {
  test('GET /api/health returns connected status', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.status).toBe('ok');
    expect(res.body.db).toBe('connected');
  });

  test('POST /api/services creates a service and rejects duplicates with 409', async () => {
    const payload = {
      name: 'Auth API',
      tier: 'Tier-1',
      ownerTeam: 'Platform',
      runbookSteps: ['Check Redis'],
    };

    const first = await request(app).post('/api/services').send(payload);
    expect(first.status).toBe(201);
    expect(first.body.data.slug).toBe('auth-api');

    const dup = await request(app).post('/api/services').send(payload);
    expect(dup.status).toBe(409);
    expect(dup.body.error.code).toBe('DUPLICATE_RESOURCE');
  });

  test('DELETE /api/services/:id blocks deletion when active incidents exist', async () => {
    const svcRes = await request(app).post('/api/services').send({
      name: 'Billing API',
      tier: 'Tier-1',
      ownerTeam: 'Billing',
    });
    const serviceId = svcRes.body.data._id;

    await request(app).post('/api/incidents').send({
      title: 'Payment webhook timeout',
      serviceId,
      severity: 'SEV-1',
    });

    const delRes = await request(app).delete(`/api/services/${serviceId}`);
    expect(delRes.status).toBe(409);
    expect(delRes.body.error.code).toBe('SERVICE_IN_USE');
  });

  test('Incident lifecycle enforces valid transitions and rootCause on Resolved', async () => {
    const svcRes = await request(app).post('/api/services').send({
      name: 'Edge Gateway',
      tier: 'Tier-1',
      ownerTeam: 'Edge',
    });
    const serviceId = svcRes.body.data._id;

    const createRes = await request(app).post('/api/incidents').send({
      title: '502 errors in eu-west',
      description: 'Health check failing',
      serviceId,
      severity: 'SEV-1',
      assignee: 'Srinath',
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.status).toBe('Open');
    expect(createRes.body.data.incidentKey).toBe('INC-101');
    const incidentId = createRes.body.data._id;

    const invalidJump = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .send({ status: 'Resolved', rootCause: 'Fixed' });
    expect(invalidJump.status).toBe(400);
    expect(invalidJump.body.error.code).toBe('INVALID_TRANSITION');

    const invRes = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .send({ status: 'Investigating', message: 'Checking upstream pods' });
    expect(invRes.status).toBe(200);
    expect(invRes.body.data.status).toBe('Investigating');

    const noRootCause = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .send({ status: 'Resolved' });
    expect(noRootCause.status).toBe(400);

    const resolvedRes = await request(app)
      .patch(`/api/incidents/${incidentId}/status`)
      .send({ status: 'Resolved', rootCause: 'Replaced unhealthy ingress node' });
    expect(resolvedRes.status).toBe(200);
    expect(resolvedRes.body.data.status).toBe('Resolved');
    expect(resolvedRes.body.data.resolvedAt).toBeTruthy();
    expect(resolvedRes.body.data.timeline.length).toBe(3);

    const metricsRes = await request(app).get('/api/incidents/metrics');
    expect(metricsRes.status).toBe(200);
    expect(metricsRes.body.data.totalOpen).toBe(0);
    expect(metricsRes.body.data.resolvedCount).toBe(1);
    expect(typeof metricsRes.body.data.mttrMinutes).toBe('number');
  });

  test('Invalid ObjectId returns 400 INVALID_ID', async () => {
    const res = await request(app).get('/api/incidents/not-a-valid-id');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_ID');
  });
});
