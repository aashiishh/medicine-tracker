import { Component, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { AlertController } from '@ionic/angular';
import { Subscription } from 'rxjs';

import {
  CalendarDayStatus,
  IntakeStatus,
  MedicineIntake,
  MedicineSchedule,
  MedicineWithProgress,
} from '../core/models/medicine.model';
import { MedicineFormValue, MedicineService } from '../core/services/medicine.service';
import { MedicineFormModalComponent } from './components/medicine-form-modal/medicine-form-modal.component';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage implements OnInit, OnDestroy {
  @ViewChild(MedicineFormModalComponent) private readonly medicineFormModal?: MedicineFormModalComponent;

  private readonly medicineService = inject(MedicineService);
  private readonly alertController = inject(AlertController);
  private subscription?: Subscription;

  readonly medicines = signal<MedicineWithProgress[]>([]);
  readonly selectedMedicine = signal<MedicineWithProgress | undefined>(undefined);
  readonly selectedDate = signal<CalendarDayStatus | undefined>(undefined);
  readonly calendarDays = signal<CalendarDayStatus[]>([]);

  isFormOpen = false;
  isPrivacyPolicyOpen = false;
  editingMedicine?: MedicineSchedule;
  isToastOpen = false;
  toastMessage = '';
  toastColor: 'success' | 'warning' | 'danger' | 'primary' = 'success';

  private readonly today = this.toDateInput(new Date());

  ngOnInit(): void {
    this.subscription = this.medicineService.store$.subscribe(() => {
      this.refreshMedicines();
    });
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  openMedicineForm(): void {
    this.editingMedicine = undefined;
    this.isFormOpen = true;
  }

  openEditForm(medicine: MedicineWithProgress): void {
    this.editingMedicine = medicine.schedule;
    this.isFormOpen = true;
  }

  restartMedicine(medicine: MedicineWithProgress): void {
    this.openEditForm(medicine);
  }

  closeMedicineForm(): void {
    this.isFormOpen = false;
    this.editingMedicine = undefined;
  }

  openPrivacyPolicy(): void {
    this.isPrivacyPolicyOpen = true;
  }

  closePrivacyPolicy(): void {
    this.isPrivacyPolicyOpen = false;
  }

  async saveMedicine(value: MedicineFormValue): Promise<void> {
    let notificationsReady = false;

    if (this.editingMedicine) {
      notificationsReady = await this.medicineService.updateMedicine(this.editingMedicine.id, value);
      this.showToast(
        notificationsReady ? 'Medicine schedule updated. Reminders are ready.' : 'Medicine schedule updated. Notification permission is needed for reminders.',
        notificationsReady ? 'success' : 'warning',
      );
    } else {
      notificationsReady = await this.medicineService.addMedicine(value);
      this.showToast(
        notificationsReady ? 'Medicine schedule saved. Reminders are ready.' : 'Medicine schedule saved. Notification permission is needed for reminders.',
        notificationsReady ? 'success' : 'warning',
      );
    }

    this.medicineFormModal?.resetSaving();
    this.closeMedicineForm();
  }

  selectMedicine(medicine: MedicineWithProgress): void {
    const days = this.medicineService.getCalendar(medicine.schedule);

    this.selectedMedicine.set(medicine);
    this.calendarDays.set(days);
    this.selectedDate.set(days.find((day) => day.date === this.today) ?? days[0]);
  }

  selectDate(day: CalendarDayStatus): void {
    this.selectedDate.set(day);
  }

  setIntakeStatus(event: { intake: MedicineIntake; status: IntakeStatus }): void {
    this.medicineService.updateIntakeStatus(event.intake.id, event.status);
    this.showToast(event.status === 'taken' ? 'Dose marked as taken.' : 'Dose marked as missed.', event.status === 'taken' ? 'success' : 'danger');
    this.refreshSelectedMedicine(event.intake.scheduledDateTime.slice(0, 10));
  }

  async deleteMedicine(medicine: MedicineWithProgress): Promise<void> {
    const alert = await this.alertController.create({
      cssClass: 'app-confirm-alert',
      header: 'Delete schedule?',
      message: `${medicine.schedule.name} and all of its dose history will be removed.`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
          cssClass: 'confirm-cancel',
        },
        {
          text: 'Delete',
          role: 'destructive',
          cssClass: 'confirm-danger',
          handler: async () => {
            await this.medicineService.deleteMedicine(medicine.schedule.id);
            this.showToast(`${medicine.schedule.name} schedule deleted.`, 'primary');

            if (this.selectedMedicine()?.schedule.id === medicine.schedule.id) {
              this.selectedMedicine.set(undefined);
              this.selectedDate.set(undefined);
              this.calendarDays.set([]);
            }
          },
        },
      ],
    });

    await alert.present();
  }

  async closeMedicine(medicine: MedicineWithProgress): Promise<void> {
    const alert = await this.alertController.create({
      cssClass: 'app-confirm-alert',
      header: 'End schedule?',
      message: `${medicine.schedule.name} has expired. Ending it will stop reminders and keep the schedule available to delete or restart later.`,
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
          cssClass: 'confirm-cancel',
        },
        {
          text: 'End Schedule',
          role: 'destructive',
          cssClass: 'confirm-danger',
          handler: async () => {
            await this.medicineService.closeMedicine(medicine.schedule.id);
            this.showToast(`${medicine.schedule.name} schedule ended.`, 'primary');
          },
        },
      ],
    });

    await alert.present();
  }

  getActiveScheduleCount(): number {
    return this.medicines().filter((medicine) => medicine.schedule.isActive && !this.isExpired(medicine)).length;
  }

  getExpiredScheduleCount(): number {
    return this.medicines().filter((medicine) => this.isExpired(medicine)).length;
  }

  getDashboardDoseSummary(): { taken: number; missed: number; pending: number } {
    return this.medicines()
      .filter((medicine) => medicine.schedule.isActive)
      .reduce(
        (summary, medicine) => ({
          taken: summary.taken + medicine.completedCount,
          missed: summary.missed + medicine.missedCount,
          pending: summary.pending + medicine.pendingCount,
        }),
        { taken: 0, missed: 0, pending: 0 },
      );
  }

  getTodaysIntakes(): MedicineIntake[] {
    return this.medicines()
      .filter((medicine) => medicine.schedule.isActive)
      .reduce<MedicineIntake[]>((intakes, medicine) => {
        const todaysIntakes = medicine.intakes
          .filter((intake) => intake.scheduledDateTime.startsWith(this.today))
          .map((intake) => ({ ...intake, medicineId: medicine.schedule.name }));

        return [...intakes, ...todaysIntakes];
      }, [])
      .sort((a: MedicineIntake, b: MedicineIntake) => a.scheduledDateTime.localeCompare(b.scheduledDateTime));
  }

  showToast(message: string, color: 'success' | 'warning' | 'danger' | 'primary'): void {
    this.toastMessage = message;
    this.toastColor = color;
    this.isToastOpen = true;
  }

  onToastDismiss(): void {
    this.isToastOpen = false;
  }

  private refreshMedicines(): void {
    const medicines = this.medicineService.getMedicinesWithProgress();

    this.medicines.set(medicines);

    // Keep the opened accordion and selected date stable after status changes or edits.
    if (!this.selectedMedicine() && medicines.length) {
      this.selectMedicine(medicines[0]);
      return;
    }

    this.refreshSelectedMedicine();
  }

  private refreshSelectedMedicine(selectedDate?: string): void {
    const selected = this.selectedMedicine();
    const refreshed = this.medicines().find((medicine) => medicine.schedule.id === selected?.schedule.id);

    if (!refreshed) {
      return;
    }

    const days = this.medicineService.getCalendar(refreshed.schedule);
    const currentSelectedDate = this.selectedDate()?.date;

    this.selectedMedicine.set(refreshed);
    this.calendarDays.set(days);
    this.selectedDate.set(
      days.find((day) => day.date === selectedDate) ??
        days.find((day) => day.date === currentSelectedDate) ??
        days.find((day) => day.date === this.today) ??
        days[0],
    );
  }

  private isExpired(medicine: MedicineWithProgress): boolean {
    return medicine.schedule.isActive && (this.hasLastDosePassed(medicine.schedule) || this.allDosesTaken(medicine));
  }

  private allDosesTaken(medicine: MedicineWithProgress): boolean {
    return medicine.intakes.length > 0 && medicine.intakes.every((intake) => intake.status === 'taken');
  }

  private hasLastDosePassed(schedule: MedicineSchedule): boolean {
    const lastDoseTime = schedule.dosageTimes.reduce((latest, time) => (time > latest ? time : latest), schedule.dosageTimes[0] ?? '23:59');
    return new Date(`${schedule.endDate}T${lastDoseTime}:00`).getTime() < Date.now();
  }

  private toDateInput(date: Date): string {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}
