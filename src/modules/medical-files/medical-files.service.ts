/// <reference types="multer" />
import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  StreamableFile,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { access, mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { MedicalFile, MedicalFileDocument } from './schemas/medical-file.schema.js';
import { CreateMedicalFileDto } from './dto/create-medical-file.dto.js';
import { ListFilesDto } from './dto/list-files.dto.js';
import { detectFileType } from './file-rules.js';
import { AppointmentsService } from '../appointments/appointments.service.js';
import { Role } from '../../common/enums/role.enum.js';

const UPLOAD_DIR = join(process.cwd(), 'uploads');

@Injectable()
export class MedicalFilesService {
  constructor(
    @InjectModel(MedicalFile.name) private readonly fileModel: Model<MedicalFileDocument>,
    private readonly appointmentsService: AppointmentsService,
  ) {}

  async upload(patientId: string, file: Express.Multer.File | undefined, dto: CreateMedicalFileDto) {
    if (!file) throw new BadRequestException('A file is required');
    const type = detectFileType(file.buffer);

    // The disk name is random: the client's name is never used as a path
    const storedName = `${randomUUID()}${type.extension}`;
    await mkdir(UPLOAD_DIR, { recursive: true });
    await writeFile(join(UPLOAD_DIR, storedName), file.buffer);

    try {
      const created = await this.fileModel.create({
        patient: patientId,
        uploadedBy: patientId,
        originalName: file.originalname,
        storedName,
        mimeType: type.mimeType,
        size: file.size,
        category: dto.category,
      });
      const { storedName: _hidden, ...result } = created.toObject();
      return result;
    } catch (error) {
      // Do not keep a file that has no database record
      await rm(join(UPLOAD_DIR, storedName), { force: true });
      throw error;
    }
  }

  async findAll(userId: string, role: Role, { category, q, sort = '-createdAt', page, limit }: ListFilesDto) {
    const filter: Record<string, unknown> =
      role === Role.PATIENT
        ? { patient: userId }
        : { sharedWith: userId, patient: { $in: await this.linkedPatients(userId) } };

    if (category) filter.category = category;
    if (q) filter.originalName = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');

    const [data, total] = await Promise.all([
      this.fileModel
        .find(filter)
        .sort(`${sort} _id`)
        .skip((page - 1) * limit)
        .limit(limit)
        .exec(),
      this.fileModel.countDocuments(filter).exec(),
    ]);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  async download(userId: string, role: Role, id: string) {
    const file = await this.fileModel.findById(id).select('+storedName').exec();
    // Same 404 for "does not exist" and "not yours", so ids reveal nothing
    if (!file || !(await this.canRead(userId, role, file))) {
      throw new NotFoundException('File not found');
    }

    const path = join(UPLOAD_DIR, file.storedName);
    await access(path).catch(() => {
      throw new NotFoundException('File not found');
    });

    return new StreamableFile(createReadStream(path), {
      type: file.mimeType,
      length: file.size,
      disposition: `attachment; filename*=UTF-8''${encodeURIComponent(file.originalName)}`,
    });
  }

  async share(patientId: string, id: string, doctorId: string) {
    const linked = await this.appointmentsService.isDoctorLinkedToPatient(doctorId, patientId);
    if (!linked) {
      throw new ForbiddenException('You can only share files with a doctor you are linked to');
    }
    // $addToSet: sharing twice does not add the doctor twice
    return this.updateOwn(patientId, id, { $addToSet: { sharedWith: doctorId } });
  }

  unshare(patientId: string, id: string, doctorId: string) {
    return this.updateOwn(patientId, id, { $pull: { sharedWith: doctorId } });
  }

  async remove(patientId: string, id: string) {
    const file = await this.fileModel
      .findOneAndDelete({ _id: id, patient: patientId })
      .select('+storedName')
      .exec();
    if (!file) throw new NotFoundException('File not found');
    await rm(join(UPLOAD_DIR, file.storedName), { force: true });
  }

  // ---------- helpers ----------

  private async updateOwn(patientId: string, id: string, update: Record<string, unknown>) {
    const file = await this.fileModel
      .findOneAndUpdate({ _id: id, patient: patientId }, update, { new: true })
      .exec();
    if (!file) throw new NotFoundException('File not found');
    return file;
  }

  // A doctor needs both: the file was shared with them AND they are still linked
  private async canRead(userId: string, role: Role, file: MedicalFileDocument) {
    const patientId = String(file.patient);
    if (role === Role.PATIENT) return patientId === userId;
    if (!file.sharedWith.some((doctor) => String(doctor) === userId)) return false;
    return this.appointmentsService.isDoctorLinkedToPatient(userId, patientId);
  }

  private async linkedPatients(doctorId: string) {
    const patients = await this.fileModel.find({ sharedWith: doctorId }).distinct('patient').exec();
    const linked = await Promise.all(
      patients.map((patient) =>
        this.appointmentsService.isDoctorLinkedToPatient(doctorId, String(patient)),
      ),
    );
    return patients.filter((_patient, index) => linked[index]);
  }
}
