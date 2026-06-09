import { query } from '../config/database';
import { Patient, CreatePatientProfileDto } from '../models/user.model';

export class PatientRepository {
  async findByUserId(userId: string): Promise<Patient | null> {
    const result = await query('SELECT * FROM patients WHERE user_id = $1', [userId]);
    return result.rows[0] || null;
  }

  async findById(patientId: string): Promise<Patient | null> {
    const result = await query('SELECT * FROM patients WHERE patient_id = $1', [patientId]);
    return result.rows[0] || null;
  }

  async create(userId: string, dto: CreatePatientProfileDto): Promise<Patient> {
    const result = await query(
      `INSERT INTO patients (user_id, first_name, last_name, date_of_birth, gender, blood_group, allergies, chronic_conditions, current_medications, emergency_contact, preferred_language, abha_id)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING *`,
      [userId, dto.first_name, dto.last_name, dto.date_of_birth, dto.gender, dto.blood_group || null,
       JSON.stringify(dto.allergies || []), JSON.stringify(dto.chronic_conditions || []),
       JSON.stringify(dto.current_medications || []),
       dto.emergency_contact ? JSON.stringify(dto.emergency_contact) : null,
       dto.preferred_language || 'en', dto.abha_id || null]
    );
    return result.rows[0];
  }

  async update(patientId: string, dto: Partial<CreatePatientProfileDto>): Promise<Patient> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let idx = 1;
    const map: Record<string, unknown> = {
      first_name: dto.first_name, last_name: dto.last_name,
      blood_group: dto.blood_group,
      allergies: dto.allergies ? JSON.stringify(dto.allergies) : undefined,
      chronic_conditions: dto.chronic_conditions ? JSON.stringify(dto.chronic_conditions) : undefined,
      current_medications: dto.current_medications ? JSON.stringify(dto.current_medications) : undefined,
      emergency_contact: dto.emergency_contact ? JSON.stringify(dto.emergency_contact) : undefined,
      preferred_language: dto.preferred_language,
    };
    for (const [key, val] of Object.entries(map)) {
      if (val !== undefined) { fields.push(`${key} = $${idx++}`); values.push(val); }
    }
    if (!fields.length) return (await this.findById(patientId))!;
    fields.push('updated_at = NOW()');
    values.push(patientId);
    const result = await query(`UPDATE patients SET ${fields.join(', ')} WHERE patient_id = $${idx} RETURNING *`, values);
    return result.rows[0];
  }

  async updatePhotoUrl(patientId: string, photoUrl: string): Promise<void> {
    await query('UPDATE patients SET profile_photo_url = $1, updated_at = NOW() WHERE patient_id = $2', [photoUrl, patientId]);
  }
}

export const patientRepository = new PatientRepository();