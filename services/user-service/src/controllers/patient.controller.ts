import { Request, Response } from 'express';
import { z } from 'zod';
import { patientService } from '../services/patient.service';

const createProfileSchema = z.object({
  first_name: z.string().min(1).max(60),
  last_name: z.string().min(1).max(60),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  gender: z.enum(['M', 'F', 'Other']),
  blood_group: z.enum(['A+','A-','B+','B-','AB+','AB-','O+','O-']).optional(),
  allergies: z.array(z.object({ allergen: z.string(), severity: z.enum(['mild','moderate','severe']), reaction: z.string() })).optional(),
  chronic_conditions: z.array(z.string()).optional(),
  current_medications: z.array(z.object({ name: z.string(), dosage: z.string(), frequency: z.string() })).optional(),
  emergency_contact: z.object({ name: z.string(), phone: z.string(), relationship: z.string() }).optional(),
  preferred_language: z.string().optional(),
  abha_id: z.string().optional(),
});

const addVitalSchema = z.object({
  vital_type: z.enum(['blood_pressure','blood_glucose','weight','heart_rate','spo2','temperature','steps']),
  value: z.number().positive(),
  value_secondary: z.number().optional(),
  unit: z.string().min(1),
  notes: z.string().optional(),
  recorded_at: z.string().optional(),
});

const handleError = (err: unknown, res: Response) => {
  const e = err as { code?: string; message?: string; status?: number };
  if (e.code && e.status) { res.status(e.status).json({ success: false, error: { code: e.code, message: e.message, timestamp: new Date().toISOString() } }); return; }
  res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'Something went wrong', timestamp: new Date().toISOString() } });
};

export const createProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = createProfileSchema.safeParse(req.body);
    if (!parsed.success) { res.status(422).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid data', details: parsed.error.errors, timestamp: new Date().toISOString() } }); return; }
    const patient = await patientService.createProfile(req.user!.userId, parsed.data);
    res.status(201).json({ success: true, data: patient });
  } catch (err) { handleError(err, res); }
};

export const getProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const patient = await patientService.getProfile(req.user!.userId);
    res.json({ success: true, data: patient });
  } catch (err) { handleError(err, res); }
};

export const updateProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const patient = await patientService.updateProfile(req.user!.userId, req.body);
    res.json({ success: true, data: patient });
  } catch (err) { handleError(err, res); }
};

export const addVital = async (req: Request, res: Response): Promise<void> => {
  try {
    const parsed = addVitalSchema.safeParse(req.body);
    if (!parsed.success) { res.status(422).json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'Invalid vital data', details: parsed.error.errors, timestamp: new Date().toISOString() } }); return; }
    const vital = await patientService.addVital(req.user!.userId, parsed.data);
    res.status(201).json({ success: true, data: vital });
  } catch (err) { handleError(err, res); }
};

export const getVitals = async (req: Request, res: Response): Promise<void> => {
  try {
    const vitals = await patientService.getVitalHistory(req.user!.userId, req.query.type as string, Number(req.query.days) || 30);
    res.json({ success: true, data: vitals });
  } catch (err) { handleError(err, res); }
};

export const getLatestVitals = async (req: Request, res: Response): Promise<void> => {
  try {
    const vitals = await patientService.getLatestVitals(req.user!.userId);
    res.json({ success: true, data: vitals });
  } catch (err) { handleError(err, res); }
};