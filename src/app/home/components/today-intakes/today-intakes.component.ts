import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

import { IntakeStatus, MealRelation, MedicineIntake } from '../../../core/models/medicine.model';

@Component({
  selector: 'app-today-intakes',
  templateUrl: './today-intakes.component.html',
  styleUrls: ['./today-intakes.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class TodayIntakesComponent {
  @Input() intakes: MedicineIntake[] = [];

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
}
