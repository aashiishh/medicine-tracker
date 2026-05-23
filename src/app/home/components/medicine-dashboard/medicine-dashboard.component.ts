import { ChangeDetectionStrategy, Component, Input } from '@angular/core';

interface DoseSummary {
  taken: number;
  missed: number;
  pending: number;
}

@Component({
  selector: 'app-medicine-dashboard',
  templateUrl: './medicine-dashboard.component.html',
  styleUrls: ['./medicine-dashboard.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class MedicineDashboardComponent {
  @Input() activeCount = 0;
  @Input() todayCount = 0;
  @Input() expiredCount = 0;
  @Input() doseSummary: DoseSummary = { taken: 0, missed: 0, pending: 0 };

  get totalDoses(): number {
    return this.doseSummary.taken + this.doseSummary.missed + this.doseSummary.pending;
  }

  getChartBackground(): string {
    if (!this.totalDoses) {
      return '#d7e4f7';
    }

    const takenEnd = (this.doseSummary.taken / this.totalDoses) * 100;
    const missedEnd = takenEnd + (this.doseSummary.missed / this.totalDoses) * 100;

    return `conic-gradient(#047857 0 ${takenEnd}%, #b91c1c ${takenEnd}% ${missedEnd}%, #2563eb ${missedEnd}% 100%)`;
  }
}
