import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { PaginationDto } from '../../common/dto/pagination.dto.js';
import { AppointmentsService } from '../appointments/appointments.service.js';
import { CreateMedicalHistoryDto } from './dto/create-medical-history.dto.js';
import { UpdateMedicalHistoryDto } from './dto/update-medical-history.dto.js';
import {
  MedicalHistoryEntry,
  MedicalHistoryEntryDocument,
} from './schemas/medical-history.schema.js';

@Injectable()
export class MedicalHistoryService {
  constructor(
    @InjectModel(MedicalHistoryEntry.name)
    private readonly historyModel: Model<MedicalHistoryEntryDocument>,
    private readonly appointmentsService: AppointmentsService,
  ) {}

  findOwnHistory(patientId: string, query: PaginationDto) {
    return this.listForPatient(patientId, query);
  }

  async findForDoctor(
    doctorId: string,
    patientId: string,
    query: PaginationDto,
  ) {
    const linked = await this.appointmentsService.isDoctorLinkedToPatient(
      doctorId,
      patientId,
    );
    if (!linked) throw new NotFoundException('Medical history not found');
    return this.listForPatient(patientId, query);
  }

  async create(
    doctorId: string,
    patientId: string,
    dto: CreateMedicalHistoryDto,
  ) {
    const linked = await this.appointmentsService.isDoctorLinkedToPatient(
      doctorId,
      patientId,
    );
    if (!linked) {
      throw new ForbiddenException(
        'You can only add history for a linked patient',
      );
    }

    return this.historyModel.create({
      ...dto,
      date: new Date(dto.date),
      patient: patientId,
      doctor: doctorId,
    });
  }

  async update(
    doctorId: string,
    entryId: string,
    dto: UpdateMedicalHistoryDto,
  ) {
    const entry = await this.historyModel.findById(entryId).exec();
    if (!entry || String(entry.doctor) !== doctorId) {
      throw new NotFoundException('Medical history entry not found');
    }

    const patientId = String(entry.patient);
    const linked = await this.appointmentsService.isDoctorLinkedToPatient(
      doctorId,
      patientId,
    );
    if (!linked) throw new NotFoundException('Medical history entry not found');

    const updated = await this.historyModel
      .findOneAndUpdate(
        { _id: entryId, patient: entry.patient, doctor: doctorId },
        { $set: dto },
        { new: true, runValidators: true },
      )
      .exec();
    if (!updated)
      throw new NotFoundException('Medical history entry not found');
    return updated;
  }

  private async listForPatient(
    patientId: string,
    { page, limit }: PaginationDto,
  ) {
    const filter = { patient: patientId };
    const [items, total] = await Promise.all([
      this.historyModel
        .find(filter)
        .sort({ date: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.historyModel.countDocuments(filter).exec(),
    ]);

    return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
  }
}