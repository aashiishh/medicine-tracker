import {
  ChangeDetectionStrategy,
  Component,
  EventEmitter,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  computed,
  signal,
} from '@angular/core';
import { FormArray, FormBuilder, Validators } from '@angular/forms';
import { AlertController } from '@ionic/angular';

import { DosageUnit, MealRelation, MedicineSchedule } from '../../../core/models/medicine.model';
import { MedicineFormValue } from '../../../core/services/medicine.service';

@Component({
  selector: 'app-medicine-form-modal',
  templateUrl: './medicine-form-modal.component.html',
  styleUrls: ['./medicine-form-modal.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  standalone: false,
})
export class MedicineFormModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() medicine?: MedicineSchedule;

  @Output() saveMedicine = new EventEmitter<MedicineFormValue>();
  @Output() dismissModal = new EventEmitter<void>();
  @Output() formError = new EventEmitter<string>();

  readonly isSaving = signal(false);
  readonly modalTitle = computed(() => (this.medicine ? 'Edit medicine' : 'Add medicine'));

  readonly units: DosageUnit[] = ['tablet', 'capsule', 'ml', 'drops', 'spoon'];
  readonly mealRelations: { value: MealRelation; label: string }[] = [
    { value: 'before_meal', label: 'Before meal' },
    { value: 'after_meal', label: 'After meal' },
    { value: 'with_meal', label: 'With meal' },
    { value: 'none', label: 'No preference' },
  ];

  readonly today = this.toDateInput(new Date());
  readonly medicineForm = this.formBuilder.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    startDate: [this.today, Validators.required],
    endDate: [this.today, Validators.required],
    quantity: [1, [Validators.required, Validators.min(0.1)]],
    unit: ['tablet', Validators.required],
    mealRelation: ['after_meal', Validators.required],
    notes: [''],
    dosageTimes: this.formBuilder.array([this.createTimeControl('08:00')]),
  });

  constructor(
    private readonly formBuilder: FormBuilder,
    private readonly alertController: AlertController,
  ) {}

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['medicine']) {
      this.patchForm();
    }
  }

  get dosageTimes(): FormArray {
    return this.medicineForm.get('dosageTimes') as FormArray;
  }

  addDoseTime(): void {
    this.dosageTimes.push(this.createTimeControl('20:00'));
  }

  async removeDoseTime(index: number): Promise<void> {
    if (this.dosageTimes.length <= 1) {
      return;
    }

    const alert = await this.alertController.create({
      cssClass: 'app-confirm-alert',
      header: 'Delete dose time?',
      message: `Dose ${index + 1} will be removed from this schedule.`,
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
          handler: () => {
            this.dosageTimes.removeAt(index);
          },
        },
      ],
    });

    await alert.present();
  }

  submit(): void {
    this.medicineForm.markAllAsTouched();

    if (this.medicineForm.invalid || this.endDateIsBeforeStartDate()) {
      this.formError.emit('Please complete the medicine schedule correctly.');
      return;
    }

    const value = this.medicineForm.getRawValue();
    this.isSaving.set(true);
    this.saveMedicine.emit({
      name: value.name ?? '',
      startDate: value.startDate ?? this.today,
      endDate: value.endDate ?? this.today,
      dosageTimes: (value.dosageTimes ?? []).filter(Boolean) as string[],
      quantity: Number(value.quantity ?? 1),
      unit: value.unit as DosageUnit,
      mealRelation: value.mealRelation as MealRelation,
      notes: value.notes ?? '',
    });
  }

  close(): void {
    this.dismissModal.emit();
  }

  resetSaving(): void {
    this.isSaving.set(false);
  }

  endDateIsBeforeStartDate(): boolean {
    const startDate = this.medicineForm.value.startDate;
    const endDate = this.medicineForm.value.endDate;
    return Boolean(startDate && endDate && endDate < startDate);
  }

  private patchForm(): void {
    const schedule = this.medicine;

    this.medicineForm.reset({
      name: schedule?.name ?? '',
      startDate: schedule?.startDate ?? this.today,
      endDate: schedule?.endDate ?? this.today,
      quantity: schedule?.quantity ?? 1,
      unit: schedule?.unit ?? 'tablet',
      mealRelation: schedule?.mealRelation ?? 'after_meal',
      notes: schedule?.notes ?? '',
    });

    this.dosageTimes.clear();
    (schedule?.dosageTimes.length ? schedule.dosageTimes : ['08:00']).forEach((time) => {
      this.dosageTimes.push(this.createTimeControl(time));
    });
    this.isSaving.set(false);
  }

  private createTimeControl(value: string) {
    return this.formBuilder.control(value, Validators.required);
  }

  private toDateInput(date: Date): string {
    const year = date.getFullYear();
    const month = `${date.getMonth() + 1}`.padStart(2, '0');
    const day = `${date.getDate()}`.padStart(2, '0');

    return `${year}-${month}-${day}`;
  }
}
