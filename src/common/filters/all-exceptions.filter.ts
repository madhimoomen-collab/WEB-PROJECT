import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

interface NormalizedError {
  statusCode: number;
  message: string | string[];
}

interface DuckError {
  name?: string;
  code?: number;
  status?: number;
  message?: string;
  path?: string;
  keyValue?: Record<string, unknown>;
  errors?: Record<string, { message: string }>;
}

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const { statusCode, message } = this.normalize(exception);

    if (statusCode >= 500) {
      const stack = exception instanceof Error ? exception.stack : String(exception);
      this.logger.error(`${request.method} ${request.url}`, stack);
    }

    response.status(statusCode).json({
      statusCode,
      error: HttpStatus[statusCode] ?? 'ERROR',
      message,
      path: request.url,
      timestamp: new Date().toISOString(),
    });
  }

  private normalize(exception: unknown): NormalizedError {
    if (exception instanceof HttpException) {
      const body = exception.getResponse();
      const message =
        typeof body === 'string'
          ? body
          : ((body as { message?: string | string[] }).message ?? exception.message);
      return { statusCode: exception.getStatus(), message };
    }

    const error = (exception ?? {}) as DuckError;

    if (error.code === 11000) {
      const fields = Object.keys(error.keyValue ?? {}).join(', ') || 'value';
      return { statusCode: HttpStatus.CONFLICT, message: `${fields} already exists` };
    }

    if (error.name === 'ValidationError' && error.errors) {
      return {
        statusCode: HttpStatus.BAD_REQUEST,
        message: Object.values(error.errors).map((item) => item.message),
      };
    }

    if (error.name === 'CastError') {
      return { statusCode: HttpStatus.BAD_REQUEST, message: `Invalid ${error.path ?? 'value'}` };
    }

    if (typeof error.status === 'number' && error.status >= 400 && error.status < 500) {
      return { statusCode: error.status, message: error.message ?? 'Bad request' };
    }

    return { statusCode: HttpStatus.INTERNAL_SERVER_ERROR, message: 'Internal server error' };
  }
}