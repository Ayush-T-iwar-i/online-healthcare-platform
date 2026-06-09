export interface Patient {
  patient_id: string;
  user_id: string;
  first_name: string;
  last_name: string;
  date_of_birth: Date;
  gender: 'M' | 'F' | 'Other';
  blood_group?: string;
  allergies: Allergy[];
  chronic_conditions: string[];
  current_medications: Medication[];
  emergency_contact?: EmergencyContact;
  preferred_language: string;
  abha_id?: string;
  profile_photo_url?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Allergy {
  allergen: string;
  severity: 'mild' | 'moderate' | 'severe';
  reaction: string;
}

export interface Medication {
  name: string;
  dosage: string;
  frequency: string;
  since?: string;
}

export interface EmergencyContact {
  name: string;
  phone: string;
  relationship: string;
}

export interface Doctor {
  doctor_id: string;
  user_id: string;
  hospital_id?: string;
  specialization: string;
  nmc_registration_no: string;
  degree: string;
  experience_years: number;
  consultation_fee: number;
  video_fee?: number;
  verification_status: 'pending' | 'in_review' | 'verified' | 'rejected' | 'suspended';
  avg_rating: number;
  total_consultations: number;
  is_available_now: boolean;
  subscription_tier: 'free' | 'pro' | 'enterprise';
  bio?: string;
  languages: string[];
  profile_photo_url?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Vital {
  vital_id: string;
  patient_id: string;
  vital_type: 'blood_pressure' | 'blood_glucose' | 'weight' | 'heart_rate' | 'spo2' | 'temperature' | 'steps';
  value: number;
  value_secondary?: number;
  unit: string;
  notes?: string;
  recorded_at: Date;
  created_at: Date;
}

export interface CreatePatientProfileDto {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: 'M' | 'F' | 'Other';
  blood_group?: string;
  allergies?: Allergy[];
  chronic_conditions?: string[];
  current_medications?: Medication[];
  emergency_contact?: EmergencyContact;
  preferred_language?: string;
  abha_id?: string;
}

export interface CreateDoctorProfileDto {
  first_name: string;
  last_name: string;
  specialization: string;
  nmc_registration_no: string;
  degree: string;
  experience_years: number;
  consultation_fee: number;
  video_fee?: number;
  bio?: string;
  languages?: string[];
  hospital_id?: string;
}

export interface AddVitalDto {
  vital_type: Vital['vital_type'];
  value: number;
  value_secondary?: number;
  unit: string;
  notes?: string;
  recorded_at?: string;
}