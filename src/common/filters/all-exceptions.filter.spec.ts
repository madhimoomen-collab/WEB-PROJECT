import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  ArgumentsHost,
  BadRequestException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { AllExceptionsFilter } from './all-exceptions.filter.js';

function setup() {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
      getRequest: () => ({ url: '/test', method: 'GET' }),
    }),
  } as unknown as ArgumentsHost;
  const run = (exception: unknown) => {
    new AllExceptionsFilter().catch(exception, host);
    return { code: status.mock.calls[0][0], body: json.mock.calls[0][0] };
  };
  return { run };
}

describe('AllExceptionsFilter', () => {
  beforeEach(() => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
  });

  it('keeps the status and message of an HttpException', () => {
    const { run } = setup();
    const { code, body } = run(new NotFoundException('Doctor not found'));
    expect(code).toBe(404);
    expect(body.message).toBe('Doctor not found');
    expect(body.error).toBe('NOT_FOUND');
    expect(body.path).toBe('/test');
    expect(body.timestamp).toBeDefined();
  });

  it('keeps the list of validation messages', () => {
    const { run } = setup();
    const { code, body } = run(new BadRequestException(['email must be an email', 'password is too short']));
    expect(code).toBe(400);
    expect(body.message).toEqual(['email must be an email', 'password is too short']);
  });

  it('turns a duplicate key error into a 409 without leaking the value', () => {
    const { run } = setup();
    const { code, body } = run({ code: 11000, keyValue: { email: 'a@b.com' } });
    expect(code).toBe(409);
    expect(body.message).toBe('email already exists');
  });

  it('turns a Mongoose validation error into a 400', () => {
    const { run } = setup();
    const { code, body } = run({
      name: 'ValidationError',
      errors: { firstName: { message: 'firstName is required' } },
    });
    expect(code).toBe(400);
    expect(body.message).toEqual(['firstName is required']);
  });

  it('turns a Mongoose cast error into a 400', () => {
    const { run } = setup();
    const { code, body } = run({ name: 'CastError', path: '_id' });
    expect(code).toBe(400);
    expect(body.message).toBe('Invalid _id');
  });

  it('hides the details of an unknown error', () => {
    const { run } = setup();
    const { code, body } = run(new Error('connection string mongodb://user:secret@host'));
    expect(code).toBe(500);
    expect(body.message).toBe('Internal server error');
  });
});