import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { getConnectionToken } from '@nestjs/mongoose';
import request from 'supertest';

describe('Auth flow (e2e)', () => {
  let app: INestApplication;
  let token: string;
  const user = {
    email: 'e2e@test.com',
    password: 'Password123',
    firstName: 'Test',
    lastName: 'User',
    role: 'PATIENT',
  };

  beforeAll(async () => {
    process.env.MONGO_URI = 'mongodb://127.0.0.1:27017/medilink_test';
    const { AppModule } = await import('../src/app.module.js');
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    await app.init();
  });

  afterAll(async () => {
    const connection = app.get(getConnectionToken());
    if (connection.name === 'medilink_test') await connection.dropDatabase();
    await app.close();
  });

  it('registers a patient', async () => {
    const res = await request(app.getHttpServer()).post('/auth/register').send(user).expect(201);
    token = res.body.accessToken;
    expect(token).toBeDefined();
  });

  it('refuses a duplicate email', async () => {
    await request(app.getHttpServer()).post('/auth/register').send(user).expect(409);
  });

  it('refuses self-registration as admin', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ ...user, email: 'x@test.com', role: 'ADMIN' })
      .expect(400);
  });

  it('protects the profile route', async () => {
    await request(app.getHttpServer()).get('/users/me').expect(401);
    await request(app.getHttpServer())
      .get('/users/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(200);
  });

  it('blocks a patient from admin routes', async () => {
    await request(app.getHttpServer())
      .get('/admin/users')
      .set('Authorization', `Bearer ${token}`)
      .expect(403);
  });
});