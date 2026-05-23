export type DosageUnit = 'tablet' | 'capsule' | 'ml' | 'drops' | 'spoon';

export type MealRelation = 'before_meal' | 'after_meal' | 'with_meal' | 'none';

export type IntakeStatus = 'pending' | 'taken' | 'missed';

export interface MedicineSchedule {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  dosageTimes: string[];
  quantity: number;
  unit: DosageUnit;
  mealRelation: MealRelation;
  notes?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface MedicineIntake {
  id: string;
  medicineId: string;
  scheduledDateTime: string;
  quantity: number;
  unit: DosageUnit;
  mealRelation: MealRelation;
  status: IntakeStatus;
  takenAt?: string;
}

export interface MedicineWithProgress {
  schedule: MedicineSchedule;
  intakes: MedicineIntake[];
  nextIntake?: MedicineIntake;
  completedCount: number;
  missedCount: number;
  pendingCount: number;
}

export interface CalendarDayStatus {
  date: string;
  label: string;
  status: 'none' | 'future' | 'completed' | 'missed' | 'partial' | 'today';
  intakes: MedicineIntake[];
}
