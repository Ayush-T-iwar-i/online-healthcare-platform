import { query } from '../config/database';
import { Vital, AddVitalDto } from '../models/user.model';

export class VitalsRepository {
  async addVital(patientId: string, dto: AddVitalDto): Promise<Vital> {
    const result = await query(
      `INSERT INTO vitals (patient_id, vital_type, value, value_secondary, unit, notes, recorded_at)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [patientId, dto.vital_type, dto.value, dto.value_secondary || null,
       dto.unit, dto.notes || null, dto.recorded_at || new Date().toISOString()]
    );
    return result.rows[0];
  }

  async getHistory(patientId: string, vitalType?: string, days = 30): Promise<Vital[]> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);
    if (vitalType) {
      const result = await query(
        'SELECT * FROM vitals WHERE patient_id = $1 AND vital_type = $2 AND recorded_at >= $3 ORDER BY recorded_at DESC',
        [patientId, vitalType, cutoff.toISOString()]
      );
      return result.rows;
    }
    const result = await query(
      'SELECT * FROM vitals WHERE patient_id = $1 AND recorded_at >= $2 ORDER BY recorded_at DESC',
      [patientId, cutoff.toISOString()]
    );
    return result.rows;
  }

  async getLatestPerType(patientId: string): Promise<Record<string, Vital>> {
    const result = await query(
      'SELECT DISTINCT ON (vital_type) * FROM vitals WHERE patient_id = $1 ORDER BY vital_type, recorded_at DESC',
      [patientId]
    );
    const map: Record<string, Vital> = {};
    result.rows.forEach((row: Vital) => { map[row.vital_type] = row; });
    return map;
  }
}

export const vitalsRepository = new VitalsRepository();