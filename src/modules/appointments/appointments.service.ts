import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { FilterQuery, Model } from 'mongoose';
import {
  ACTIVE_STATUSES,
  Appointment,
  AppointmentDocument,
  AppointmentStatus,
} from './schemas/appointment.schema.js';
import { CreateAppointmentDto } from './dto/create-appointment.dto.js';
import { ListAppointmentsDto } from './dto/list-appointments.dto.js';
import { UpdateStatusDto } from './dto/update-status.dto.js';
import { DoctorProfile, DoctorProfileDocument } from '../doctors/schemas/doctor-profile.schema.js';
import { Role } from '../users/schemas/user.schema.js';
import { generateSlots } from '../../common/utils/slots.util.js';

@Injectable()
export class AppointmentsService {
  constructor(
    @InjectModel(Appointment.name) private appointmentModel: Model<AppointmentDocument>,
    @InjectModel(DoctorProfile.name) private profileModel: Model<DoctorProfileDocument>,
  ) {}

  async create(patientId: string, dto: CreateAppointmentDto) {
    if (new Date(`${dto.date}T${dto.startTime}:00`) <= new Date()) {
      throw new BadRequestException('The appointment must be in the future');
    }

    const profile = await this.profileModel.findOne({ user: dto.doctorId, isVerified: true });
    if (!profile) throw new NotFoundException('Doctor not found');

    const slot = generateSlots(profile.availability, profile.slotDuration, dto.date).find(
      (item) => item.startTime === dto.startTime,
    );
    if (!slot) {
      throw new BadRequestException('This time is not available for this doctor');
    }

    try {
      return await this.appointmentModel.create({
        patient: patientId,
        doctor: dto.doctorId,
        date: dto.date,
        startTime: slot.startTime,
        endTime: slot.endTime,
        reason: dto.reason,
      });
    } catch (error: any) {
      if (error?.code === 11000) {
        throw new ConflictException('This slot is already booked');
      }
      throw error;
    }
  }

  async findMine(userId: string, role: Role, query: ListAppointmentsDto) {
    const { status, page, limit } = query;
    const filter: FilterQuery<AppointmentDocument> = {};

    if (role === Role.PATIENT) filter.patient = userId;
    if (role === Role.DOCTOR) filter.doctor = userId;
    if (status) filter.status = status;

    const [items, total] = await Promise.all([
      this.appointmentModel
        .find(filter)
        .populate('doctor', 'firstName lastName')
        .populate('patient', 'firstName lastName')
        .sort({ date: -1, startTime: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      this.appointmentModel.countDocuments(filter),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async findOne(userId: string, id: string) {
    const appointment = await this.appointmentModel
      .findOne({ _id: id, $or: [{ patient: userId }, { doctor: userId }] })
      .populate('doctor', 'firstName lastName')
      .populate('patient', 'firstName lastName');
    if (!appointment) throw new NotFoundException('Appointment not found');
    return appointment;
  }

  confirm(doctorId: string, id: string, dto: UpdateStatusDto) {
    return this.transition(
      id,
      { doctor: doctorId },
      [AppointmentStatus.PENDING],
      AppointmentStatus.CONFIRMED,
      dto.doctorNote,
    );
  }

  reject(doctorId: string, id: string, dto: UpdateStatusDto) {
    return this.transition(
      id,
      { doctor: doctorId },
      [AppointmentStatus.PENDING],
      AppointmentStatus.REJECTED,
      dto.doctorNote,
    );
  }

  complete(doctorId: string, id: string, dto: UpdateStatusDto) {
    return this.transition(
      id,
      { doctor: doctorId },
      [AppointmentStatus.CONFIRMED],
      AppointmentStatus.COMPLETED,
      dto.doctorNote,
    );
  }

  cancel(userId: string, id: string) {
    return this.transition(
      id,
      { $or: [{ patient: userId }, { doctor: userId }] },
      ACTIVE_STATUSES,
      AppointmentStatus.CANCELLED,
    );
  }

  async isDoctorLinkedToPatient(doctorId: string, patientId: string) {
    const link = await this.appointmentModel.exists({
      doctor: doctorId,
      patient: patientId,
      status: { $in: [AppointmentStatus.CONFIRMED, AppointmentStatus.COMPLETED] },
    });
    return !!link;
  }

  private async transition(
    id: string,
    owner: FilterQuery<AppointmentDocument>,
    allowedFrom: AppointmentStatus[],
    to: AppointmentStatus,
    doctorNote?: string,
  ) {
    const update: Record<string, unknown> = { status: to };
    if (doctorNote) update.doctorNote = doctorNote;

    const updated = await this.appointmentModel.findOneAndUpdate(
      { _id: id, ...owner, status: { $in: allowedFrom } },
      { $set: update },
      { new: true },
    );
    if (updated) return updated;

    const exists = await this.appointmentModel.exists({ _id: id, ...owner });
    if (!exists) throw new NotFoundException('Appointment not found');
    throw new BadRequestException(`This appointment cannot be changed to ${to}`);
  }
}