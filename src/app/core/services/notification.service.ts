import { Injectable } from '@angular/core';
import { Capacitor } from '@capacitor/core';
import { LocalNotifications, ScheduleOptions } from '@capacitor/local-notifications';

import { MedicineIntake, MedicineSchedule } from '../models/medicine.model';

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private readonly channelId = 'medicine-reminders';
  private readonly webTimers = new Map<number, number>();
  private channelReady = false;

  async requestPermission(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) {
      return this.requestBrowserPermission();
    }

    try {
      const permission = await LocalNotifications.requestPermissions();
      await this.prepareAndroidNotifications();
      return permission.display === 'granted';
    } catch (error) {
      console.warn('Unable to request notification permission.', error);
      return false;
    }
  }

  async scheduleMedicineReminders(schedule: MedicineSchedule, intakes: MedicineIntake[]): Promise<void> {
    const now = Date.now();
    const upcomingIntakes = intakes.filter((intake) => new Date(intake.scheduledDateTime).getTime() > now);

    if (!upcomingIntakes.length) {
      return;
    }

    if (!Capacitor.isNativePlatform()) {
      this.scheduleBrowserReminders(schedule, upcomingIntakes);
      return;
    }

    await this.prepareAndroidNotifications();

    const notifications: ScheduleOptions['notifications'] = upcomingIntakes.map((intake) => ({
      id: this.notificationId(intake.id),
      title: `Medicine reminder: ${schedule.name}`,
      body: `${schedule.quantity} ${schedule.unit}${schedule.quantity > 1 ? 's' : ''} ${this.mealText(schedule.mealRelation)}`,
      schedule: {
        at: new Date(intake.scheduledDateTime),
        allowWhileIdle: true,
      },
      channelId: this.channelId,
      smallIcon: 'ic_stat_meditrack',
      iconColor: '#047857',
      autoCancel: true,
      extra: {
        medicineId: schedule.id,
        intakeId: intake.id,
      },
    }));

    try {
      await LocalNotifications.schedule({ notifications });
    } catch (error) {
      console.warn('Unable to schedule medicine reminders.', error);
    }
  }

  async cancelMedicineReminders(intakes: MedicineIntake[]): Promise<void> {
    const notifications = intakes.map((intake) => ({ id: this.notificationId(intake.id) }));
    notifications.forEach((notification) => this.cancelBrowserReminder(notification.id));

    if (!Capacitor.isNativePlatform()) {
      return;
    }

    try {
      await LocalNotifications.cancel({ notifications });
    } catch (error) {
      console.warn('Unable to cancel medicine reminders.', error);
    }
  }

  private async prepareAndroidNotifications(): Promise<void> {
    if (!Capacitor.isNativePlatform() || this.channelReady) {
      return;
    }

    try {
      await LocalNotifications.createChannel({
        id: this.channelId,
        name: 'Medicine reminders',
        description: 'Scheduled reminders for medicine doses.',
        importance: 5,
        visibility: 1,
        lights: true,
        lightColor: '#047857',
        vibration: true,
      });

      const exactPermission = await LocalNotifications.checkExactNotificationSetting();
      if (exactPermission.exact_alarm !== 'granted') {
        console.warn('Exact alarm permission is not granted. Android may delay scheduled reminders.');
      }

      this.channelReady = true;
    } catch (error) {
      console.warn('Unable to prepare Android notification channel.', error);
    }
  }

  private async requestBrowserPermission(): Promise<boolean> {
    if (!('Notification' in window)) {
      console.warn('This browser does not support notifications.');
      return false;
    }

    if (Notification.permission === 'granted') {
      return true;
    }

    if (Notification.permission === 'denied') {
      return false;
    }

    const permission = await Notification.requestPermission();
    return permission === 'granted';
  }

  private scheduleBrowserReminders(schedule: MedicineSchedule, intakes: MedicineIntake[]): void {
    if (!('Notification' in window) || Notification.permission !== 'granted') {
      return;
    }

    intakes.forEach((intake) => {
      const id = this.notificationId(intake.id);
      const delay = new Date(intake.scheduledDateTime).getTime() - Date.now();

      this.cancelBrowserReminder(id);

      if (delay < 0 || delay > 2_147_483_647) {
        return;
      }

      const timerId = window.setTimeout(() => {
        new Notification(`Medicine reminder: ${schedule.name}`, {
          body: `${schedule.quantity} ${schedule.unit}${schedule.quantity > 1 ? 's' : ''} ${this.mealText(schedule.mealRelation)}`,
          tag: `medicine-${intake.id}`,
          requireInteraction: true,
        });
        this.webTimers.delete(id);
      }, delay);

      this.webTimers.set(id, timerId);
    });
  }

  private cancelBrowserReminder(id: number): void {
    const timerId = this.webTimers.get(id);

    if (timerId === undefined) {
      return;
    }

    window.clearTimeout(timerId);
    this.webTimers.delete(id);
  }

  private mealText(mealRelation: MedicineSchedule['mealRelation']): string {
    const labels: Record<MedicineSchedule['mealRelation'], string> = {
      before_meal: 'before meal',
      after_meal: 'after meal',
      with_meal: 'with meal',
      none: '',
    };

    return labels[mealRelation];
  }

  private notificationId(id: string): number {
    return Math.abs(
      id.split('').reduce((hash, character) => ((hash << 5) - hash + character.charCodeAt(0)) | 0, 0),
    );
  }
}
