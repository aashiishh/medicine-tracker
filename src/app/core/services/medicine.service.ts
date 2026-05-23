import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

import {
  CalendarDayStatus,
  DosageUnit,
  IntakeStatus,
  MealRelation,
  MedicineIntake,
  MedicineSchedule,
  MedicineWithProgress,
} from '../models/medicine.model';
import { NotificationService } from './notification.service';

interface MedicineStore {
  schedules: MedicineSchedule[];
  intakes: MedicineIntake[];
}

export interface MedicineFormValue {
  name: string;
  startDate: string;
  endDate: string;
  dosageTimes: string[];
  quantity: number;
  unit: DosageUnit;
  mealRelation: MealRelation;
  notes?: string;
}

@Injectable({
  providedIn: 'root',
})
export class MedicineService {
  private readonly storageKey = 'medicine-tracker-store-v1';
  private readonly storeSubject = new BehaviorSubject<MedicineStore>(this.readStore());

  readonly store$ = this.storeSubject.asObservable();

  constructor(private readonly notificationService: NotificationService) {}

  getSnapshot(): MedicineStore {
    return this.storeSubject.value;
  }

  getMedicinesWithProgress(): MedicineWithProgress[] {
    const { schedules, intakes } = this.getSnapshot();

    return schedules
      .map((schedule) => {
        const medicineIntakes = intakes
          .filter((intake) => intake.medicineId === schedule.id)
          .map((intake) => this.withEffectiveStatus(intake))
          .sort((a, b) => a.scheduledDateTime.localeCompare(b.scheduledDateTime));
        const nextIntake = medicineIntakes.find((intake) => intake.status === 'pending');

        return {
          schedule,
          intakes: medicineIntakes,
          nextIntake,
          completedCount: medicineIntakes.filter((intake) => intake.status === 'taken').length,
          missedCount: medicineIntakes.filter((intake) => intake.status === 'missed').length,
          pendingCount: medicineIntakes.filter((intake) => intake.status === 'pending').length,
        };
      })
      .sort((a, b) => {
        const aTime = a.nextIntake ? new Date(a.nextIntake.scheduledDateTime).getTime() : Number.MAX_SAFE_INTEGER;
        const bTime = b.nextIntake ? new Date(b.nextIntake.scheduledDateTime).getTime() : Number.MAX_SAFE_INTEGER;
        return aTime - bTime;
      });
  }

  async addMedicine(value: MedicineFormValue): Promise<boolean> {
    const now = new Date().toISOString();
    const schedule: MedicineSchedule = {
      id: crypto.randomUUID(),
      ...value,
      dosageTimes: this.normalizeTimes(value.dosageTimes),
      quantity: Number(value.quantity),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };
    const intakes = this.generateIntakes(schedule);
    const store = this.getSnapshot();

    this.saveStore({
      schedules: [schedule, ...store.schedules],
      intakes: [...intakes, ...store.intakes],
    });

    const notificationsReady = await this.notificationService.requestPermission();
    if (notificationsReady) {
      await this.notificationService.scheduleMedicineReminders(schedule, intakes);
    }

    return notificationsReady;
  }

  async updateMedicine(medicineId: string, value: MedicineFormValue): Promise<boolean> {
    const store = this.getSnapshot();
    const currentSchedule = store.schedules.find((schedule) => schedule.id === medicineId);

    if (!currentSchedule) {
      return false;
    }

    const existingIntakes = store.intakes.filter((intake) => intake.medicineId === medicineId);
    const updatedSchedule: MedicineSchedule = {
      ...currentSchedule,
      ...value,
      dosageTimes: this.normalizeTimes(value.dosageTimes),
      quantity: Number(value.quantity),
      isActive: true,
      updatedAt: new Date().toISOString(),
    };
    // Editing a schedule changes the dose grid, so reminders and generated intake rows are rebuilt together.
    const newIntakes = this.generateIntakes(updatedSchedule);

    this.saveStore({
      schedules: store.schedules.map((schedule) => (schedule.id === medicineId ? updatedSchedule : schedule)),
      intakes: [...store.intakes.filter((intake) => intake.medicineId !== medicineId), ...newIntakes],
    });

    await this.notificationService.cancelMedicineReminders(existingIntakes);
    const notificationsReady = await this.notificationService.requestPermission();
    if (notificationsReady) {
      await this.notificationService.scheduleMedicineReminders(updatedSchedule, newIntakes);
    }

    return notificationsReady;
  }

  async closeMedicine(medicineId: string): Promise<void> {
    const store = this.getSnapshot();
    const intakesToCancel = store.intakes.filter((intake) => intake.medicineId === medicineId);

    this.saveStore({
      ...store,
      schedules: store.schedules.map((schedule) =>
        schedule.id === medicineId
          ? {
              ...schedule,
              isActive: false,
              updatedAt: new Date().toISOString(),
            }
          : schedule,
      ),
    });

    await this.notificationService.cancelMedicineReminders(intakesToCancel);
  }

  async deleteMedicine(medicineId: string): Promise<void> {
    const store = this.getSnapshot();
    const intakesToRemove = store.intakes.filter((intake) => intake.medicineId === medicineId);

    this.saveStore({
      schedules: store.schedules.filter((schedule) => schedule.id !== medicineId),
      intakes: store.intakes.filter((intake) => intake.medicineId !== medicineId),
    });

    await this.notificationService.cancelMedicineReminders(intakesToRemove);
  }

  updateIntakeStatus(intakeId: string, status: IntakeStatus): void {
    const store = this.getSnapshot();

    this.saveStore({
      ...store,
      intakes: store.intakes.map((intake) =>
        intake.id === intakeId
          ? {
              ...intake,
              status,
              takenAt: status === 'taken' ? new Date().toISOString() : undefined,
            }
          : intake,
      ),
    });
  }

  getCalendar(schedule: MedicineSchedule): CalendarDayStatus[] {
    const { intakes } = this.getSnapshot();
    const medicineIntakes = intakes
      .filter((intake) => intake.medicineId === schedule.id)
      .map((intake) => this.withEffectiveStatus(intake));
    const days = this.eachDate(schedule.startDate, schedule.endDate);

    return days.map((date) => {
      const dayIntakes = medicineIntakes.filter((intake) => intake.scheduledDateTime.startsWith(date));
      const status = this.resolveDayStatus(date, dayIntakes);

      return {
        date,
        label: new Date(`${date}T00:00:00`).getDate().toString(),
        status,
        intakes: dayIntakes,
      };
    });
  }

  private generateIntakes(schedule: MedicineSchedule): MedicineIntake[] {
    return this.eachDate(schedule.startDate, schedule.endDate).reduce<MedicineIntake[]>((intakes, date) => {
      const dayIntakes = schedule.dosageTimes.map((time) => ({
        id: crypto.randomUUID(),
        medicineId: schedule.id,
        scheduledDateTime: `${date}T${time}:00`,
        quantity: schedule.quantity,
        unit: schedule.unit,
        mealRelation: schedule.mealRelation,
        status: 'pending' as IntakeStatus,
      }));

      return [...intakes, ...dayIntakes];
    }, []);
  }

  private resolveDayStatus(date: string, intakes: MedicineIntake[]): CalendarDayStatus['status'] {
    if (!intakes.length) {
      return 'none';
    }

    const today = this.dateOnly(new Date());

    if (date === today && intakes.some((intake) => intake.status === 'pending')) {
      return 'today';
    }

    if (intakes.every((intake) => intake.status === 'pending')) {
      return 'future';
    }

    if (intakes.every((intake) => intake.status === 'taken')) {
      return 'completed';
    }

    if (intakes.some((intake) => intake.status === 'missed')) {
      return intakes.every((intake) => intake.status === 'missed') ? 'missed' : 'partial';
    }

    return 'partial';
  }

  private withEffectiveStatus(intake: MedicineIntake): MedicineIntake {
    if (intake.status !== 'pending') {
      return intake;
    }

    return new Date(intake.scheduledDateTime).getTime() < Date.now()
      ? { ...intake, status: 'missed' }
      : intake;
  }

  private eachDate(startDate: string, endDate: string): string[] {
    const dates: string[] = [];
    const cursor = new Date(`${startDate}T00:00:00`);
    const end = new Date(`${endDate}T00:00:00`);

    while (cursor <= end) {
      dates.push(this.dateOnly(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }

    return dates;
  }

  private normalizeTimes(times: string[]): string[] {
    return Array.from(new Set(times.filter(Boolean))).sort();
  }

  private dateOnly(date: Date): string {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private readStore(): MedicineStore {
    const fallback: MedicineStore = { schedules: [], intakes: [] };

    try {
      const rawStore = localStorage.getItem(this.storageKey);
      return rawStore ? JSON.parse(rawStore) : fallback;
    } catch {
      return fallback;
    }
  }

  private saveStore(store: MedicineStore): void {
    localStorage.setItem(this.storageKey, JSON.stringify(store));
    this.storeSubject.next(store);
  }
}
