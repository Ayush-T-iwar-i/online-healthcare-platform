import { query } from '../config/database';
import { Doctor, CreateDoctorProfileDto } from '../models/user.model';

export class DoctorRepository {
  async findByUserId(userId: string): Promise<Doctor | null> {
    const result = await query('SELECT * FROM doctors WHERE user_id = $1', [userId]);
    return result.rows[0] || null;
  }

  async findById(doctorId: string): Promise<Doctor | null> {
    const result = await query('SELECT * FROM doctors WHERE doctor_id = $1', [doctorId]);
    return result.rows[0] || null;
  }

  async create(userId: string, dto: CreateDoctorProfileDto): Promise<Doctor> {
    const result = await query(
      `INSERT INTO doctors (user_id, hospital_id, specialization, nmc_registration_no, degree, experience_years, consultation_fee, video_fee, bio, languages)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
      [userId, dto.hospital_id || null, dto.specialization, dto.nmc_registration_no, dto.degree,
       dto.experience_years, dto.consultation_fee, dto.video_fee || null, dto.bio || null,
       JSON.stringify(dto.languages || ['en'])]
    );
    return result.rows[0];
  }

  async updatePhotoUrl(doctorId: string, photoUrl: string): Promise<void> {
    await query('UPDATE doctors SET profile_photo_url = $1, updated_at = NOW() WHERE doctor_id = $2', [photoUrl, doctorId]);
  }

  async updateAvailability(doctorId: string, isAvailable: boolean): Promise<void> {
    await query('UPDATE doctors SET is_available_now = $1, updated_at = NOW() WHERE doctor_id = $2', [isAvailable, doctorId]);
  }

  async search(filters: { specialization?: string; min_fee?: number; max_fee?: number; is_available?: boolean; page?: number; limit?: number }): Promise<{ doctors: Doctor[]; total: number }> {
    const conditions = ["d.verification_status = 'verified'"];
    const values: unknown[] = [];
    let idx = 1;
    if (filters.specialization) { conditions.push(`d.specialization ILIKE $${idx++}`); values.push(`%${filters.specialization}%`); }
    if (filters.min_fee !== undefined) { conditions.push(`d.consultation_fee >= $${idx++}`); values.push(filters.min_fee); }
    if (filters.max_fee !== undefined) { conditions.push(`d.consultation_fee <= $${idx++}`); values.push(filters.max_fee); }
    if (filters.is_available) conditions.push('d.is_available_now = true');
    const where = `WHERE ${conditions.join(' AND ')}`;
    const countResult = await query(`SELECT COUNT(*) FROM doctors d ${where}`, values);
    const total = parseInt(countResult.rows[0].count, 10);
    const page = filters.page || 1;
    const limit = filters.limit || 20;
    const limitIdx = idx++;
    const offsetIdx = idx++;
    const dataResult = await query(
      `SELECT d.*, u.first_name, u.last_name, h.name AS hospital_name
       FROM doctors d JOIN users u ON u.user_id = d.user_id
       LEFT JOIN hospitals h ON h.hospital_id = d.hospital_id
       ${where} ORDER BY d.avg_rating DESC LIMIT $${limitIdx} OFFSET $${offsetIdx}`,
      [...values, limit, (page - 1) * limit]
    );
    return { doctors: dataResult.rows, total };
  }
}

export const doctorRepository = new DoctorRepository();