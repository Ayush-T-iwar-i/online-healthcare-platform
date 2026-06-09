import { doctorRepository } from '../repositories/doctor.repository';
import { Doctor, CreateDoctorProfileDto } from '../models/user.model';
import { logger } from '../utils/logger';

export class DoctorService {
  async createProfile(userId: string, dto: CreateDoctorProfileDto): Promise<Doctor> {
    const existing = await doctorRepository.findByUserId(userId);
    if (existing) throw { code: 'DUPLICATE_ENTRY', message: 'Doctor profile already exists', status: 409 };
    const doctor = await doctorRepository.create(userId, dto);
    logger.info('Doctor profile created', { doctorId: doctor.doctor_id });
    return doctor;
  }

  async getMyProfile(userId: string): Promise<Doctor> {
    const doctor = await doctorRepository.findByUserId(userId);
    if (!doctor) throw { code: 'RESOURCE_NOT_FOUND', message: 'Doctor profile not found', status: 404 };
    return doctor;
  }

  async getPublicProfile(doctorId: string): Promise<Doctor> {
    const doctor = await doctorRepository.findById(doctorId);
    if (!doctor) throw { code: 'RESOURCE_NOT_FOUND', message: 'Doctor not found', status: 404 };
    if (doctor.verification_status !== 'verified') throw { code: 'NOT_VERIFIED', message: 'Doctor profile not available', status: 403 };
    return doctor;
  }

  async setAvailability(userId: string, isAvailable: boolean): Promise<void> {
    const doctor = await doctorRepository.findByUserId(userId);
    if (!doctor) throw { code: 'RESOURCE_NOT_FOUND', message: 'Doctor profile not found', status: 404 };
    await doctorRepository.updateAvailability(doctor.doctor_id, isAvailable);
  }

  async searchDoctors(filters: { specialization?: string; min_fee?: number; max_fee?: number; is_available?: boolean; page?: number; limit?: number }) {
    return doctorRepository.search(filters);
  }
}

export const doctorService = new DoctorService();