import { ChangeDetectionStrategy, Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';

import { CalendarDayStatus, IntakeStatus, MealRelation, MedicineIntake, MedicineSchedule } from '../../../core/models/medicine.model';

interface MonthOption {
  value: string;
  label: string;
}

@Component({
  selector: 'app-medicine-tracker',
  templateUrl: './medicine-tracker.component.html',
  styleUrls: ['./medicine-tracker.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class MedicineTrackerComponent implements OnChanges {
  @Input() schedule?: MedicineSchedule;
  @Input() calendarDays: CalendarDayStatus[] = [];
  @Input() selectedDate?: CalendarDayStatus;

  @Output() dateSelected = new EventEmitter<CalendarDayStatus>();
  @Output() intakeStatusChanged = new EventEmitter<{ intake: MedicineIntake; status: IntakeStatus }>();
  @Output() deleteRequested = new EventEmitter<void>();
  @Output() closeRequested = new EventEmitter<void>();
  @Output() restartRequested = new EventEmitter<void>();
  @Output() editRequested = new EventEmitter<void>();

  monthOptions: MonthOption[] = [];
  yearOptions: number[] = [];
  selectedMonth = '';
  selectedYear = '';

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['calendarDays']) {
      this.rebuildPeriodOptions();
    }
  }

  get visibleDays(): CalendarDayStatus[] {
    if (!this.shouldUsePeriodSelector()) {
      return this.calendarDays;
    }

    // Long treatments are navigated by month/year so the tracker stays usable for multi-month plans.
    return this.calendarDays.filter((day) => {
      const [year, month] = day.date.split('-');
      const monthMatches = !this.selectedMonth || month === this.selectedMonth;
      const yearMatches = !this.shouldUseYearSelector() || !this.selectedYear || year === this.selectedYear;

      return monthMatches && yearMatches;
    });
  }

  shouldUsePeriodSelector(): boolean {
    return this.calendarDays.length > 30;
  }

  shouldUseYearSelector(): boolean {
    return this.yearOptions.length > 1;
  }

  selectDate(day: CalendarDayStatus): void {
    this.dateSelected.emit(day);
  }

  setIntakeStatus(intake: MedicineIntake, status: IntakeStatus): void {
    this.intakeStatusChanged.emit({ intake, status });
  }

  isExpired(): boolean {
    return Boolean(this.schedule?.isActive && (this.hasLastDosePassed() || this.allDosesTaken()));
  }

  isClosed(): boolean {
    return Boolean(this.schedule && !this.schedule.isActive);
  }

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

  mealLabel(mealRelation: MealRelation): string {
    const labels: Record<MealRelation, string> = {
      before_meal: 'Before meal',
      after_meal: 'After meal',
      with_meal: 'With meal',
      none: 'No preference',
    };

    return labels[mealRelation];
  }

  statusIcon(status: IntakeStatus): string {
    return status === 'taken' ? 'checkmark-circle' : status === 'missed' ? 'close-circle' : 'time';
  }

  statusColor(status: IntakeStatus): string {
    return status === 'taken' ? 'success' : status === 'missed' ? 'danger' : 'primary';
  }

  getDoseSummary(): { taken: number; missed: number; pending: number; total: number } {
    const summary = this.calendarDays.reduce(
      (counts, day) => {
        day.intakes.forEach((intake) => {
          if (intake.status === 'taken') {
            counts.taken += 1;
          } else if (intake.status === 'missed') {
            counts.missed += 1;
          } else {
            counts.pending += 1;
          }
        });

        return counts;
      },
      { taken: 0, missed: 0, pending: 0 },
    );

    return {
      ...summary,
      total: summary.taken + summary.missed + summary.pending,
    };
  }

  getChartBackground(): string {
    const summary = this.getDoseSummary();

    if (!summary.total) {
      return '#d7e4f7';
    }

    const takenEnd = (summary.taken / summary.total) * 100;
    const missedEnd = takenEnd + (summary.missed / summary.total) * 100;

    return `conic-gradient(#047857 0 ${takenEnd}%, #b91c1c ${takenEnd}% ${missedEnd}%, #2563eb ${missedEnd}% 100%)`;
  }

  private rebuildPeriodOptions(): void {
    const monthMap = new Map<string, string>();
    const years = new Set<number>();

    this.calendarDays.forEach((day) => {
      const date = new Date(`${day.date}T00:00:00`);
      const monthValue = `${date.getMonth() + 1}`.padStart(2, '0');
      monthMap.set(monthValue, new Intl.DateTimeFormat(undefined, { month: 'long' }).format(date));
      years.add(date.getFullYear());
    });

    this.monthOptions = Array.from(monthMap.entries()).map(([value, label]) => ({ value, label }));
    this.yearOptions = Array.from(years).sort();
    this.selectedMonth = this.monthOptions[0]?.value ?? '';
    this.selectedYear = this.yearOptions[0]?.toString() ?? '';
  }

  private allDosesTaken(): boolean {
    const intakes = this.calendarDays.reduce<MedicineIntake[]>((allIntakes, day) => [...allIntakes, ...day.intakes], []);
    return intakes.length > 0 && intakes.every((intake) => intake.status === 'taken');
  }

  private hasLastDosePassed(): boolean {
    if (!this.schedule) {
      return false;
    }

    const lastDoseTime = this.schedule.dosageTimes.reduce((latest, time) => (time > latest ? time : latest), this.schedule.dosageTimes[0] ?? '23:59');
    return new Date(`${this.schedule.endDate}T${lastDoseTime}:00`).getTime() < Date.now();
  }
}
