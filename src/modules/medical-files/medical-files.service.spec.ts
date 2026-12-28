import { describe, it, expect, vi } from 'vitest';
import { BadRequestException, ForbiddenException, NotFoundException } from '@nestjs/common';
import { MedicalFilesService } from './medical-files.service.js';
import { detectFileType } from './file-rules.js';
import { Role } from '../../common/enums/role.enum.js';

function setup({ linked = true, file = null as unknown } = {}) {
  const fileModel = {
    findById: vi.fn().mockReturnValue({
      select: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue(file) }),
    }),
    findOneAndUpdate: vi.fn().mockReturnValue({ exec: vi.fn().mockResolvedValue({ id: 'f1' }) }),
  };
  const appointments = { isDoctorLinkedToPatient: vi.fn().mockResolvedValue(linked) };
  const service = new MedicalFilesService(fileModel as any, appointments as any);
  return { service, fileModel };
}

const file = { patient: 'pat1', sharedWith: ['doc1'], storedName: 'missing.pdf' };

describe('detectFileType', () => {
  it('recognises a PDF', () => {
    expect(detectFileType(Buffer.from('%PDF-1.7')).extension).toBe('.pdf');
  });

  it('rejects other content', () => {
    expect(() => detectFileType(Buffer.from('<html></html>'))).toThrow(BadRequestException);
  });
});

describe('MedicalFilesService', () => {
  it('requires a file', async () => {
    const { service } = setup();
    await expect(service.upload('pat1', undefined, {})).rejects.toBeInstanceOf(BadRequestException);
  });

  it('hides a file from another patient', async () => {
    const { service } = setup({ file });
    await expect(service.download('pat2', Role.PATIENT, 'f1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('hides a file from a doctor it was not shared with', async () => {
    const { service } = setup({ file });
    await expect(service.download('doc2', Role.DOCTOR, 'f1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('hides a shared file from a doctor who is no longer linked', async () => {
    const { service } = setup({ file, linked: false });
    await expect(service.download('doc1', Role.DOCTOR, 'f1')).rejects.toBeInstanceOf(NotFoundException);
  });

  it('refuses to share with a doctor who is not linked', async () => {
    const { service, fileModel } = setup({ linked: false });
    await expect(service.share('pat1', 'f1', 'doc1')).rejects.toBeInstanceOf(ForbiddenException);
    expect(fileModel.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('shares only a file owned by the patient', async () => {
    const { service, fileModel } = setup();
    await service.share('pat1', 'f1', 'doc1');
    expect(fileModel.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: 'f1', patient: 'pat1' },
      { $addToSet: { sharedWith: 'doc1' } },
      { new: true },
    );
  });
});
