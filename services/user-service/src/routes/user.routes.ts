import { Router } from 'express';
import * as patientController from '../controllers/patient.controller';
import * as doctorController from '../controllers/doctor.controller';
import { authenticate, authorize } from '../middleware/authenticate';

const router = Router();

router.post('/patients/profile',      authenticate, authorize('PATIENT'), patientController.createProfile);
router.get('/patients/profile',       authenticate, authorize('PATIENT'), patientController.getProfile);
router.put('/patients/profile',       authenticate, authorize('PATIENT'), patientController.updateProfile);
router.post('/patients/vitals',       authenticate, authorize('PATIENT'), patientController.addVital);
router.get('/patients/vitals',        authenticate, authorize('PATIENT', 'DOCTOR'), patientController.getVitals);
router.get('/patients/vitals/latest', authenticate, authorize('PATIENT', 'DOCTOR'), patientController.getLatestVitals);

router.get('/doctors/search',         doctorController.searchDoctors);
router.get('/doctors/:id/public',     doctorController.getPublicProfile);
router.post('/doctors/profile',       authenticate, authorize('DOCTOR'), doctorController.createProfile);
router.get('/doctors/profile',        authenticate, authorize('DOCTOR'), doctorController.getMyProfile);
router.put('/doctors/status',         authenticate, authorize('DOCTOR'), doctorController.setAvailability);

export default router;