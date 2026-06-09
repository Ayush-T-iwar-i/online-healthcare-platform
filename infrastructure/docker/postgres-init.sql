CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS users (
  user_id           UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone             VARCHAR(15) UNIQUE NOT NULL,
  email             VARCHAR(120) UNIQUE,
  password_hash     VARCHAR(60),
  role              VARCHAR(20) NOT NULL CHECK (role IN ('SUPER_ADMIN','HOSPITAL_ADMIN','DOCTOR','NURSE_STAFF','PATIENT','PHARMACIST','INSURANCE_AGENT','AMBULANCE_DRIVER')),
  hospital_id       UUID,
  is_active         BOOLEAN DEFAULT true,
  is_phone_verified BOOLEAN DEFAULT false,
  last_login_at     TIMESTAMPTZ,
  failed_login_count SMALLINT DEFAULT 0,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS patients (
  patient_id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id             UUID REFERENCES users(user_id) UNIQUE NOT NULL,
  first_name          VARCHAR(60) NOT NULL,
  last_name           VARCHAR(60) NOT NULL,
  date_of_birth       DATE NOT NULL,
  gender              VARCHAR(10) CHECK (gender IN ('M','F','Other')),
  blood_group         VARCHAR(5),
  allergies           JSONB DEFAULT '[]',
  chronic_conditions  JSONB DEFAULT '[]',
  current_medications JSONB DEFAULT '[]',
  emergency_contact   JSONB,
  preferred_language  VARCHAR(10) DEFAULT 'en',
  abha_id             VARCHAR(20) UNIQUE,
  profile_photo_url   TEXT,
  created_at          TIMESTAMPTZ DEFAULT NOW(),
  updated_at          TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS hospitals (
  hospital_id       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name              VARCHAR(200) NOT NULL,
  address           TEXT,
  city              VARCHAR(100),
  state             VARCHAR(100),
  pincode           VARCHAR(10),
  phone             VARCHAR(15),
  email             VARCHAR(120),
  logo_url          TEXT,
  subdomain         VARCHAR(100) UNIQUE,
  is_active         BOOLEAN DEFAULT true,
  features          JSONB DEFAULT '{}',
  created_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS doctors (
  doctor_id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id               UUID REFERENCES users(user_id) UNIQUE NOT NULL,
  hospital_id           UUID REFERENCES hospitals(hospital_id),
  specialization        VARCHAR(80) NOT NULL,
  nmc_registration_no   VARCHAR(20) UNIQUE NOT NULL,
  degree                VARCHAR(100) NOT NULL,
  experience_years      INTEGER DEFAULT 0,
  consultation_fee      DECIMAL(10,2) NOT NULL,
  video_fee             DECIMAL(10,2),
  verification_status   VARCHAR(20) DEFAULT 'pending',
  avg_rating            DECIMAL(3,2) DEFAULT 0.0,
  total_consultations   INTEGER DEFAULT 0,
  is_available_now      BOOLEAN DEFAULT false,
  subscription_tier     VARCHAR(20) DEFAULT 'free',
  bio                   TEXT,
  languages             JSONB DEFAULT '["en"]',
  profile_photo_url     TEXT,
  created_at            TIMESTAMPTZ DEFAULT NOW(),
  updated_at            TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS vitals (
  vital_id        UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id      UUID REFERENCES patients(patient_id) NOT NULL,
  vital_type      VARCHAR(30) NOT NULL CHECK (
    vital_type IN ('blood_pressure','blood_glucose','weight','heart_rate','spo2','temperature','steps')
  ),
  value           DECIMAL(10,2) NOT NULL,
  value_secondary DECIMAL(10,2),
  unit            VARCHAR(20) NOT NULL,
  notes           TEXT,
  recorded_at     TIMESTAMPTZ NOT NULL,
  created_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS appointments (
  appointment_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id        UUID REFERENCES patients(patient_id) NOT NULL,
  doctor_id         UUID REFERENCES doctors(doctor_id) NOT NULL,
  hospital_id       UUID REFERENCES hospitals(hospital_id),
  appointment_date  DATE NOT NULL,
  start_time        TIME NOT NULL,
  end_time          TIME NOT NULL,
  type              VARCHAR(20) NOT NULL CHECK (type IN ('in_person','video','emergency')),
  status            VARCHAR(20) DEFAULT 'scheduled',
  chief_complaint   TEXT,
  payment_status    VARCHAR(20) DEFAULT 'pending',
  payment_amount    DECIMAL(10,2),
  razorpay_order_id VARCHAR(100),
  video_room_id     VARCHAR(100),
  notes             TEXT,
  created_at        TIMESTAMPTZ DEFAULT NOW(),
  updated_at        TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  audit_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES users(user_id) NOT NULL,
  action        VARCHAR(100) NOT NULL,
  resource_type VARCHAR(50),
  resource_id   UUID,
  ip_address    INET,
  hospital_id   UUID,
  timestamp     TIMESTAMPTZ DEFAULT NOW(),
  status        VARCHAR(10),
  metadata      JSONB
);

CREATE INDEX IF NOT EXISTS idx_appt_patient_date    ON appointments(patient_id, appointment_date DESC);
CREATE INDEX IF NOT EXISTS idx_appt_doctor_date     ON appointments(doctor_id, appointment_date, status);
CREATE INDEX IF NOT EXISTS idx_doctor_specialization ON doctors(specialization);
CREATE INDEX IF NOT EXISTS idx_vitals_patient_type  ON vitals(patient_id, vital_type, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_users_phone          ON users(phone);

INSERT INTO users (phone, email, role, is_active, is_phone_verified)
VALUES ('+919999999999', 'admin@healthapp.com', 'SUPER_ADMIN', true, true)
ON CONFLICT (phone) DO NOTHING;