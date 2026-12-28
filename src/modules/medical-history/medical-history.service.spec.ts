import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { PaginationDto } from '../../common/dto/pagination.dto.js';
import { MedicalHistoryService } from './medical-history.service.js';
import { MedicalHistoryEntryType } from './schemas/medical-history.schema.js';

const entry = { _id: 'entry1', patient: 'patient1', doctor: 'doctor1' };

function setup(linked = true) {
  const query = {
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockReturnThis(),
    exec: vi.fn().mockResolvedValue([entry]),
  };
  const model = {
    find: vi.fn().mockReturnValue(query),
    countDocuments: vi.fn().mockReturnValue({
      exec: vi.fn().mockResolvedValue(1),
    }),
    create: vi.fn().mockResolvedValue({ _id: 'new-entry' }),
    findById: vi.fn().mockReturnValue({
      exec: vi.fn().mockResolvedValue(entry),
    }),
    findOneAndUpdate: vi.fn().mockReturnValue({
      exec: vi.fn().mockResolvedValue({ ...entry, title: 'Updated' }),
    }),
  };
  const appointmentsService = {
    isDoctorLinkedToPatient: vi.fn().mockResolvedValue(linked),
  };
  const service = new MedicalHistoryService(model as any, appointmentsService as any);
  return { service, model, query, appointmentsService };
}

describe('MedicalHistoryService', () => {
  it('lists only the authenticated patient history, newest first', async () => {
    const { service, model, query } = setup();
    const pagination = Object.assign(new PaginationDto(), { page: 1, limit: 10 });

    const result = await service.findOwnHistory('patient1', pagination);

    expect(model.find).toHaveBeenCalledWith({ patient: 'patient1' });
    expect(query.sort).toHaveBeenCalledWith({ date: -1, _id: -1 });
    expect(result).toMatchObject({ items: [entry], total: 1, page: 1, limit: 10 });
  });

  it('lets a linked doctor read the patient history', async () => {
    const { service, appointmentsService } = setup(true);
    const pagination = Object.assign(new PaginationDto(), { page: 1, limit: 10 });

    await expect(service.findForDoctor('doctor1', 'patient1', pagination)).resolves.toBeDefined();
    expect(appointmentsService.isDoctorLinkedToPatient).toHaveBeenCalledWith('doctor1', 'patient1');
  });

  it("hides a patient's history from an unlinked doctor", async () => {
    const { service, model } = setup(false);
    const pagination = Object.assign(new PaginationDto(), { page: 1, limit: 10 });

    await expect(service.findForDoctor('doctor2', 'patient1', pagination))
      .rejects.toBeInstanceOf(NotFoundException);
    expect(model.find).not.toHaveBeenCalled();
  });

  it('sets patient and doctor from trusted route and auth values when creating', async () => {
    const { service, model } = setup(true);
    const dto = {
      type: MedicalHistoryEntryType.DIAGNOSIS,
      title: 'Seasonal allergy',
      description: 'Recorded during consultation',
      date: '2026-12-01T10:00:00.000Z',
    };

    await service.create('doctor1', 'patient1', dto);

    expect(model.create).toHaveBeenCalledWith({
      ...dto,
      date: new Date(dto.date),
      patient: 'patient1',
      doctor: 'doctor1',
    });
  });

  it('rejects creation for an unlinked patient', async () => {
    const { service, model } = setup(false);

    await expect(service.create('doctor2', 'patient1', {
      type: MedicalHistoryEntryType.OTHER,
      title: 'Note',
      description: 'A note',
      date: '2026-12-01T10:00:00.000Z',
    })).rejects.toBeInstanceOf(ForbiddenException);
    expect(model.create).not.toHaveBeenCalled();
  });

  it('allows the linked author to update their own entry', async () => {
    const { service, model } = setup(true);

    await service.update('doctor1', 'entry1', { title: 'Updated' });

    expect(model.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: 'entry1', patient: 'patient1', doctor: 'doctor1' },
      { $set: { title: 'Updated' } },
      { new: true, runValidators: true },
    );
  });

  it('does not allow another doctor to update an entry they did not create', async () => {
    const { service, model } = setup(true);

    await expect(service.update('doctor2', 'entry1', { title: 'Changed' }))
      .rejects.toBeInstanceOf(NotFoundException);
    expect(model.findOneAndUpdate).not.toHaveBeenCalled();
  });
});