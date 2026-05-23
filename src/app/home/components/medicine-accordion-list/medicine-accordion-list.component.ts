import { ChangeDetectionStrategy, Component, EventEmitter, Input, Output } from '@angular/core';

import { CalendarDayStatus, IntakeStatus, MedicineIntake, MedicineWithProgress } from '../../../core/models/medicine.model';

@Component({
  selector: 'app-medicine-accordion-list',
  templateUrl: './medicine-accordion-list.component.html',
  styleUrls: ['./medicine-accordion-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class MedicineAccordionListComponent {
  @Input() medicines: MedicineWithProgress[] = [];
  @Input() selectedMedicine?: MedicineWithProgress;
  @Input() calendarDays: CalendarDayStatus[] = [];
  @Input() selectedDate?: CalendarDayStatus;

  @Output() medicineSelected = new EventEmitter<MedicineWithProgress>();
  @Output() dateSelected = new EventEmitter<CalendarDayStatus>();
  @Output() intakeStatusChanged = new EventEmitter<{ intake: MedicineIntake; status: IntakeStatus }>();
  @Output() deleteRequested = new EventEmitter<MedicineWithProgress>();
  @Output() closeRequested = new EventEmitter<MedicineWithProgress>();
  @Output() restartRequested = new EventEmitter<MedicineWithProgress>();
  @Output() editRequested = new EventEmitter<MedicineWithProgress>();

  formatDate(date?: string): string {
    return date
      ? new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${date}T00:00:00`))
      : '';
  }

  formatTime(dateTime?: string): string {
    return dateTime
      ? new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(dateTime))
      : 'No upcoming dose';
  }

  completionRatio(medicine: MedicineWithProgress): number {
    const total = medicine.completedCount + medicine.missedCount + medicine.pendingCount;
    return total ? medicine.completedCount / total : 0;
  }

  isExpired(medicine: MedicineWithProgress): boolean {
    return medicine.schedule.isActive && (this.hasLastDosePassed(medicine) || this.allDosesTaken(medicine));
  }

  isClosed(medicine: MedicineWithProgress): boolean {
    return !medicine.schedule.isActive;
  }

  private allDosesTaken(medicine: MedicineWithProgress): boolean {
    return medicine.intakes.length > 0 && medicine.intakes.every((intake) => intake.status === 'taken');
  }

  private hasLastDosePassed(medicine: MedicineWithProgress): boolean {
    const lastDoseTime = medicine.schedule.dosageTimes.reduce(
      (latest, time) => (time > latest ? time : latest),
      medicine.schedule.dosageTimes[0] ?? '23:59',
    );
    return new Date(`${medicine.schedule.endDate}T${lastDoseTime}:00`).getTime() < Date.now();
  }
}
