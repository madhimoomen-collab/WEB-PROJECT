import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MongooseModule } from '@nestjs/mongoose';
import { DoctorsModule } from './modules/doctors/doctors.module.js';
import { UsersModule } from './modules/users/users.module.js';
import { PatientsModule } from './modules/patients/patients.module.js';
import { AppointmentsModule } from './modules/appointments/appointments.module.js';
import { ConversationsModule } from './modules/conversations/conversations.module.js';
import { MedicalFilesModule } from './modules/medical-files/medical-files.module.js';
import { MedicalHistoryModule } from './modules/medical-history/medical-history.module.js';
import { PrescriptionsModule } from './modules/prescriptions/prescriptions.module.js';
import { CertificatesModule } from './modules/certificates/certificates.module.js';
import { AdminModule } from './modules/admin/admin.module.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { APP_GUARD } from '@nestjs/core';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard.js';
import { RolesGuard } from './common/guards/roles.guard.js';

@Module({
  controllers: [AppController],
  providers: [
    AppService,
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        uri: config.get<string>('MONGO_URI'),
      }),
    }),
    DoctorsModule,
    UsersModule,
    PatientsModule,
    AppointmentsModule,
    ConversationsModule,
    MedicalFilesModule,
    MedicalHistoryModule,
    PrescriptionsModule,
    CertificatesModule,
    AdminModule,
    AuthModule,
  ],
})
export class AppModule {}