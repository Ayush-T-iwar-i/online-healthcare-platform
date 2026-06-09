import { patientRepository } from '../repositories/patient.repository';
import { vitalsRepository } from '../repositories/vitals.repository';
import { Patient, CreatePatientProfileDto, AddVitalDto } from '../models/user.model';
import { logger } from '../utils/logger';

export class PatientService {
  async createProfile(userId: string, dto: CreatePatientProfileDto): Promise<Patient> {
    const existing = await patientRepository.findByUserId(userId);
    if (existing) throw { code: 'DUPLICATE_ENTRY', message: 'Profile already exists', status: 409 };
    const patient = await patientRepository.create(userId, dto);
    logger.info('Patient profile created', { patientId: patient.patient_id });
    return patient;
  }

  async getProfile(userId: string): Promise<Patient> {
    const patient = await patientRepository.findByUserId(userId);
    if (!patient) throw { code: 'RESOURCE_NOT_FOUND', message: 'Patient profile not found', status: 404 };
    return patient;
  }

  async updateProfile(userId: string, dto: Partial<CreatePatientProfileDto>): Promise<Patient> {
    const patient = await patientRepository.findByUserId(userId);
    if (!patient) throw { code: 'RESOURCE_NOT_FOUND', message: 'Patient profile not found', status: 404 };
    return patientRepository.update(patient.patient_id, dto);
  }

  async addVital(userId: string, dto: AddVitalDto) {
    const patient = await patientRepository.findByUserId(userId);
    if (!patient) throw { code: 'RESOURCE_NOT_FOUND', message: 'Patient profile not found', status: 404 };
    return vitalsRepository.addVital(patient.patient_id, dto);
  }

  async getVitalHistory(userId: string, vitalType?: string, days = 30) {
    const patient = await patientRepository.findByUserId(userId);
    if (!patient) throw { code: 'RESOURCE_NOT_FOUND', message: 'Patient profile not found', status: 404 };
    return vitalsRepository.getHistory(patient.patient_id, vitalType, days);
  }

  async getLatestVitals(userId: string) {
    const patient = await patientRepository.findByUserId(userId);
    if (!patient) throw { code: 'RESOURCE_NOT_FOUND', message: 'Patient profile not found', status: 404 };
    return vitalsRepository.getLatestPerType(patient.patient_id);
  }
}

export const patientService = new PatientService();