import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { Service } from '../src/models/Service.js';
import { Incident } from '../src/models/Incident.js';

let mongod;
let app;
let createdServiceId;
let createdIncidentId;

test.before(async () => {
  process.env.NODE_ENV = 'test';
  const externalUri = process.env.TEST_MONGODB_URI;
  if (externalUri) {
    await mongoose.connect(externalUri);
    await mongoose.connection.dropDatabase();
  } else {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
  }
  await Promise.all([Service.init(), Incident.init()]);
  app = createApp();
});

test.after(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

test('GET /api/health returns healthy status when MongoDB is connected', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.body.data.database, 'connected');
});

test('POST /api/services validates required fields', async () => {
  const res = await request(app).post('/api/services').send({ name: 'A' });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.message, 'Validation failed');
  assert.ok(Array.isArray(res.body.error.details));
});

test('POST /api/services creates a service and prevents duplicate slug', async () => {
  const payload = {
    name: 'Payments API',
    description: 'Handles checkout and invoicing webhooks',
    category: 'API',
    environment: 'Production',
    ownerTeam: 'Billing Platform',
    uptimeTarget: 99.95,
    region: 'ap-south-1',
  };

  const res = await request(app).post('/api/services').send(payload);
  assert.equal(res.status, 201);
  assert.equal(res.body.data.slug, 'payments-api');
  assert.equal(res.body.data.status, 'Operational');
  createdServiceId = res.body.data.id;

  const dup = await request(app).post('/api/services').send(payload);
  assert.equal(dup.status, 409);
  assert.equal(dup.body.success, false);
});

test('POST /api/incidents creates P1 incident and auto-syncs service to Major Outage', async () => {
  const res = await request(app).post('/api/incidents').send({
    title: 'Payments checkout returning 502 errors',
    description: 'All checkout requests in ap-south-1 return upstream 502 after deploy.',
    service: createdServiceId,
    severity: 'P1',
    status: 'Investigating',
    assignee: 'Rajeev Nandan',
  });

  assert.equal(res.status, 201);
  assert.equal(res.body.data.severity, 'P1');
  assert.equal(res.body.data.timeline.length, 1);
  createdIncidentId = res.body.data.id;

  const serviceRes = await request(app).get(`/api/services/${createdServiceId}`);
  assert.equal(serviceRes.status, 200);
  assert.equal(serviceRes.body.data.status, 'Major Outage');
  assert.equal(serviceRes.body.data.openIncidentsCount, 1);
});

test('DELETE /api/services blocks deletion while open incidents exist', async () => {
  const res = await request(app).delete(`/api/services/${createdServiceId}`);
  assert.equal(res.status, 409);
  assert.match(res.body.error.message, /open incident/i);
});

test('POST /api/incidents/:id/updates resolves incident, computes MTTR, and restores service status', async () => {
  const res = await request(app)
    .post(`/api/incidents/${createdIncidentId}/updates`)
    .send({
      message: 'Rolled back faulty deployment; error rate returned to zero.',
      status: 'Resolved',
      author: 'Rajeev Nandan',
      rootCause: 'Bad upstream timeout value in release v2.8.1.',
    });

  assert.equal(res.status, 201);
  assert.equal(res.body.data.status, 'Resolved');
  assert.ok(res.body.data.resolvedAt);
  assert.equal(typeof res.body.data.resolutionMinutes, 'number');
  assert.equal(res.body.data.timeline.length, 2);

  const serviceRes = await request(app).get(`/api/services/${createdServiceId}`);
  assert.equal(serviceRes.body.data.status, 'Operational');
  assert.equal(serviceRes.body.data.openIncidentsCount, 0);
});

test('PATCH /api/incidents/:id reopens a resolved incident and restores its outage status', async () => {
  const serviceRes = await request(app).post('/api/services').send({
    name: 'Reopen Test Service',
    ownerTeam: 'Incident Response',
  });
  assert.equal(serviceRes.status, 201);
  const serviceId = serviceRes.body.data.id;

  const incidentRes = await request(app).post('/api/incidents').send({
    title: 'Reopen test outage',
    description: 'A test incident to verify reopening clears resolution metadata.',
    service: serviceId,
    severity: 'P1',
  });
  assert.equal(incidentRes.status, 201);
  const incidentId = incidentRes.body.data.id;

  const resolvedRes = await request(app)
    .patch(`/api/incidents/${incidentId}`)
    .send({ status: 'Resolved' });
  assert.equal(resolvedRes.status, 200);
  assert.ok(resolvedRes.body.data.resolvedAt);
  assert.equal(typeof resolvedRes.body.data.resolutionMinutes, 'number');

  const reopenedRes = await request(app)
    .patch(`/api/incidents/${incidentId}`)
    .send({ status: 'Investigating' });
  assert.equal(reopenedRes.status, 200);
  assert.equal(reopenedRes.body.data.status, 'Investigating');
  assert.equal(reopenedRes.body.data.resolvedAt, null);
  assert.equal(reopenedRes.body.data.resolutionMinutes, null);

  const reopenedServiceRes = await request(app).get(`/api/services/${serviceId}`);
  assert.equal(reopenedServiceRes.status, 200);
  assert.equal(reopenedServiceRes.body.data.status, 'Major Outage');
  assert.equal(reopenedServiceRes.body.data.openIncidentsCount, 1);

  await request(app).delete(`/api/incidents/${incidentId}`);
  await request(app).delete(`/api/services/${serviceId}`);
});

test('PATCH /api/incidents/:id reassigns an open incident and syncs both services', async () => {
  const serviceARes = await request(app).post('/api/services').send({
    name: 'Reassign Source Service',
    ownerTeam: 'Source Team',
  });
  assert.equal(serviceARes.status, 201);
  const serviceAId = serviceARes.body.data.id;

  const serviceBRes = await request(app).post('/api/services').send({
    name: 'Reassign Target Service',
    ownerTeam: 'Target Team',
  });
  assert.equal(serviceBRes.status, 201);
  const serviceBId = serviceBRes.body.data.id;

  const incidentRes = await request(app).post('/api/incidents').send({
    title: 'Reassignment test outage',
    description: 'An open test incident to verify service status after reassignment.',
    service: serviceAId,
    severity: 'P2',
  });
  assert.equal(incidentRes.status, 201);
  const incidentId = incidentRes.body.data.id;

  const reassignedRes = await request(app)
    .patch(`/api/incidents/${incidentId}`)
    .send({ service: serviceBId });
  assert.equal(reassignedRes.status, 200);

  const [serviceAStatus, serviceBStatus] = await Promise.all([
    request(app).get(`/api/services/${serviceAId}`),
    request(app).get(`/api/services/${serviceBId}`),
  ]);
  assert.equal(serviceAStatus.status, 200);
  assert.equal(serviceAStatus.body.data.status, 'Operational');
  assert.equal(serviceAStatus.body.data.openIncidentsCount, 0);
  assert.equal(serviceBStatus.status, 200);
  assert.equal(serviceBStatus.body.data.status, 'Partial Outage');
  assert.equal(serviceBStatus.body.data.openIncidentsCount, 1);

  await request(app).delete(`/api/incidents/${incidentId}`);
  await request(app).delete(`/api/services/${serviceAId}`);
  await request(app).delete(`/api/services/${serviceBId}`);
});

test('GET /api/metrics/overview returns aggregated dashboard data', async () => {
  const res = await request(app).get('/api/metrics/overview');
  assert.equal(res.status, 200);
  assert.equal(res.body.data.summary.totalServices, 1);
  assert.equal(res.body.data.summary.operationalServices, 1);
  assert.equal(res.body.data.summary.resolvedIncidents, 1);
  assert.equal(res.body.data.dailyTrend.length, 14);
});

test('Invalid ObjectId and unknown routes return clean 400 and 404 responses', async () => {
  const badId = await request(app).get('/api/incidents/not-a-valid-id');
  assert.equal(badId.status, 400);
  assert.equal(badId.body.success, false);

  const missing = await request(app).get('/api/does-not-exist');
  assert.equal(missing.status, 404);
  assert.equal(missing.body.success, false);
});

test('GET /api/incidents escapes regex metacharacters safely in search queries', async () => {
  const res = await request(app).get('/api/incidents').query({ search: '502 (test)[*' });
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.deepEqual(res.body.data, []);
});

test('DELETE /api/incidents and DELETE /api/services clean up cleanly', async () => {
  const delInc = await request(app).delete(`/api/incidents/${createdIncidentId}`);
  assert.equal(delInc.status, 200);

  const delSvc = await request(app).delete(`/api/services/${createdServiceId}`);
  assert.equal(delSvc.status, 200);
});
