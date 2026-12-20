import test from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Service } from '../src/models/Service.js';
import { Incident } from '../src/models/Incident.js';
import {
  createServiceSchema,
  updateServiceSchema,
} from '../src/validators/serviceValidator.js';
import {
  createIncidentSchema,
  updateIncidentSchema,
  addTimelineEntrySchema,
  listIncidentsQuerySchema,
} from '../src/validators/incidentValidator.js';

process.env.NODE_ENV = 'test';
const app = createApp();

test('GET / returns API metadata and security headers', async () => {
  const res = await request(app).get('/');
  assert.equal(res.status, 200);
  assert.equal(res.body.success, true);
  assert.equal(res.headers['x-content-type-options'], 'nosniff');
  assert.equal(res.headers['x-powered-by'], undefined);
  assert.ok(res.headers['content-security-policy']);
});

test('GET /api/health reports 503 when MongoDB is disconnected', async () => {
  const res = await request(app).get('/api/health');
  assert.equal(res.status, 503);
  assert.equal(res.body.success, false);
  assert.equal(res.body.data.database, 'disconnected');
});

test('POST /api/services rejects invalid payload with 400 and field details', async () => {
  const res = await request(app).post('/api/services').send({ name: 'A' });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
  assert.equal(res.body.error.message, 'Validation failed');
  assert.ok(res.body.error.details.length >= 2);
});

test('PATCH /api/services/:id rejects empty update body and invalid ObjectId', async () => {
  const badId = await request(app).patch('/api/services/not-an-id').send({ name: 'API' });
  assert.equal(badId.status, 400);

  const emptyBody = await request(app)
    .patch('/api/services/507f1f77bcf86cd799439011')
    .send({});
  assert.equal(emptyBody.status, 400);
});

test('GET /api/incidents rejects invalid pagination query parameters', async () => {
  const res = await request(app).get('/api/incidents').query({ page: -1, limit: 500 });
  assert.equal(res.status, 400);
  assert.equal(res.body.success, false);
});

test('Malformed JSON returns clean 400 error', async () => {
  const res = await request(app)
    .post('/api/services')
    .set('Content-Type', 'application/json')
    .send('{"name": "broken');
  assert.equal(res.status, 400);
  assert.equal(res.body.error.message, 'Malformed JSON in request body');
});

test('Unknown routes return clean 404 JSON response', async () => {
  const res = await request(app).get('/api/unknown-endpoint');
  assert.equal(res.status, 404);
  assert.equal(res.body.success, false);
});

test('Zod validators enforce domain rules properly', () => {
  assert.equal(
    createServiceSchema.safeParse({ name: 'Auth API', ownerTeam: 'Core' }).success,
    true
  );
  assert.equal(updateServiceSchema.safeParse({}).success, false);
  assert.equal(
    createIncidentSchema.safeParse({
      title: 'High CPU',
      description: 'CPU usage spiked above 95% on worker nodes.',
      service: '507f1f77bcf86cd799439011',
      severity: 'P1',
    }).success,
    true
  );
  assert.equal(
    addTimelineEntrySchema.safeParse({ message: 'ok', status: 'Resolved' }).success,
    false
  );
  assert.equal(listIncidentsQuerySchema.safeParse({ sort: '-createdAt' }).success, true);
  assert.equal(updateIncidentSchema.safeParse({}).success, false);
  assert.equal(updateIncidentSchema.safeParse({ status: 'Resolved' }).success, true);
});

test('Mongoose Service schema generates slug and validates uptime bounds', async () => {
  const svc = new Service({
    name: 'Identity & Auth Service!',
    ownerTeam: 'Security Core',
    uptimeTarget: 99.95,
  });
  await svc.validate();
  assert.equal(svc.slug, 'identity-auth-service');
  assert.equal(svc.status, 'Operational');
});

test('Mongoose Incident schema auto-generates incident code and validates fields', async () => {
  const inc = new Incident({
    title: 'Database timeout spike',
    description: 'Read queries timing out after 3s on secondary replica.',
    service: '507f1f77bcf86cd799439011',
    severity: 'P2',
  });
  await inc.validate();
  assert.match(inc.code, /^INC-/);
  assert.equal(inc.status, 'Investigating');
});
