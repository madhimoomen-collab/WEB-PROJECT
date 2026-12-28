import { describe, it, expect, vi } from 'vitest';
import { AppointmentsService } from './appointments.service.js';
import { AppointmentStatus } from './schemas/appointment.schema.js';
import { Role } from '../../common/enums/role.enum.js';

function setup() {
  const query = {
    populate: vi.fn().mockReturnThis(),
    sort: vi.fn().mockReturnThis(),
    skip: vi.fn().mockReturnThis(),
    limit: vi.fn().mockResolvedValue([]),
  };
  const appointmentModel = {
    find: vi.fn().mockReturnValue(query),
    countDocuments: vi.fn().mockResolvedValue(11),
    findOneAndUpdate: vi.fn().mockResolvedValue({ status: AppointmentStatus.CANCELLED }),
  };
  const service = new AppointmentsService(appointmentModel as any, {} as any);
  return { service, appointmentModel };
}

describe('AppointmentsService list and cancel', () => {
  it('shows a patient only their appointments', async () => {
    const { service, appointmentModel } = setup();

    const result = await service.findMine('p1', Role.PATIENT, { page: 1, limit: 10 });

    expect(appointmentModel.find).toHaveBeenCalledWith({ patient: 'p1' });
    expect(result.totalPages).toBe(2);
  });

  it('filters a doctor list by status', async () => {
    const { service, appointmentModel } = setup();

    await service.findMine('d1', Role.DOCTOR, {
      page: 1,
      limit: 10,
      status: AppointmentStatus.PENDING,
    });

    expect(appointmentModel.find).toHaveBeenCalledWith({
      doctor: 'd1',
      status: AppointmentStatus.PENDING,
    });
  });

  it('lets only a participant cancel an active appointment', async () => {
    const { service, appointmentModel } = setup();

    await service.cancel('p1', 'a1');

    const [filter] = appointmentModel.findOneAndUpdate.mock.calls[0];
    expect(filter.$or).toEqual([{ patient: 'p1' }, { doctor: 'p1' }]);
    expect(filter.status.$in).toEqual([AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED]);
  });
});