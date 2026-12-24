import { describe, it, expect, vi } from 'vitest';
import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { AppointmentsService } from './appointments.service.js';
import { AppointmentStatus } from './schemas/appointment.schema.js';

const MONDAY = '2099-01-05';

function setup() {
  const appointmentModel = {
    create: vi.fn(),
    findOneAndUpdate: vi.fn(),
    exists: vi.fn(),
  };
  const profileModel = {
    findOne: vi.fn().mockResolvedValue({
      slotDuration: 30,
      availability: [{ dayOfWeek: 1, startTime: '09:00', endTime: '11:00' }],
    }),
  };
  const service = new AppointmentsService(appointmentModel as any, profileModel as any);
  return { service, appointmentModel, profileModel };
}

const dto = { doctorId: 'doc1', date: MONDAY, startTime: '09:30' };

describe('AppointmentsService.create', () => {
  it('books a valid slot', async () => {
    const { service, appointmentModel } = setup();
    appointmentModel.create.mockResolvedValue({ id: 'a1' });

    await service.create('pat1', dto);

    expect(appointmentModel.create).toHaveBeenCalledWith(
      expect.objectContaining({ startTime: '09:30', endTime: '10:00', patient: 'pat1', doctor: 'doc1' }),
    );
  });

  it('rejects a date in the past', async () => {
    const { service } = setup();
    await expect(service.create('pat1', { ...dto, date: '2020-01-06' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects a time outside the doctor availability', async () => {
    const { service } = setup();
    await expect(service.create('pat1', { ...dto, startTime: '15:00' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });

  it('rejects an unknown doctor', async () => {
    const { service, profileModel } = setup();
    profileModel.findOne.mockResolvedValue(null);
    await expect(service.create('pat1', dto)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns a conflict when the slot is already taken', async () => {
    const { service, appointmentModel } = setup();
    appointmentModel.create.mockRejectedValue({ code: 11000 });
    await expect(service.create('pat1', dto)).rejects.toBeInstanceOf(ConflictException);
  });
});

describe('AppointmentsService status changes', () => {
  it('confirms a pending appointment of this doctor', async () => {
    const { service, appointmentModel } = setup();
    appointmentModel.findOneAndUpdate.mockResolvedValue({ status: AppointmentStatus.CONFIRMED });

    const result = await service.confirm('doc1', 'a1', {});

    expect(result.status).toBe(AppointmentStatus.CONFIRMED);
    const [filter] = appointmentModel.findOneAndUpdate.mock.calls[0];
    expect(filter.doctor).toBe('doc1');
    expect(filter.status.$in).toEqual([AppointmentStatus.PENDING]);
  });

  it('returns 404 when the appointment is not theirs', async () => {
    const { service, appointmentModel } = setup();
    appointmentModel.findOneAndUpdate.mockResolvedValue(null);
    appointmentModel.exists.mockResolvedValue(null);
    await expect(service.confirm('doc2', 'a1', {})).rejects.toBeInstanceOf(NotFoundException);
  });

  it('returns 400 when the status change is not allowed', async () => {
    const { service, appointmentModel } = setup();
    appointmentModel.findOneAndUpdate.mockResolvedValue(null);
    appointmentModel.exists.mockResolvedValue({ _id: 'a1' });
    await expect(service.complete('doc1', 'a1', {})).rejects.toBeInstanceOf(BadRequestException);
  });
});

describe('AppointmentsService.isDoctorLinkedToPatient', () => {
  it('is true when a confirmed or completed appointment exists', async () => {
    const { service, appointmentModel } = setup();
    appointmentModel.exists.mockResolvedValue({ _id: 'a1' });
    expect(await service.isDoctorLinkedToPatient('doc1', 'pat1')).toBe(true);
  });

  it('is false otherwise', async () => {
    const { service, appointmentModel } = setup();
    appointmentModel.exists.mockResolvedValue(null);
    expect(await service.isDoctorLinkedToPatient('doc1', 'pat1')).toBe(false);
  });
});