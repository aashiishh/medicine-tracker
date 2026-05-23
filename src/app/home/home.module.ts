import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonicModule } from '@ionic/angular';
import { FormsModule } from '@angular/forms';
import { ReactiveFormsModule } from '@angular/forms';
import { HomePage } from './home.page';

import { HomePageRoutingModule } from './home-routing.module';
import { AppLogoComponent } from './components/app-logo/app-logo.component';
import { MedicineAccordionListComponent } from './components/medicine-accordion-list/medicine-accordion-list.component';
import { MedicineDashboardComponent } from './components/medicine-dashboard/medicine-dashboard.component';
import { MedicineFormModalComponent } from './components/medicine-form-modal/medicine-form-modal.component';
import { MedicineTrackerComponent } from './components/medicine-tracker/medicine-tracker.component';
import { PrivacyPolicyModalComponent } from './components/privacy-policy-modal/privacy-policy-modal.component';
import { TodayIntakesComponent } from './components/today-intakes/today-intakes.component';


@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    IonicModule,
    HomePageRoutingModule
  ],
  declarations: [
    HomePage,
    AppLogoComponent,
    MedicineAccordionListComponent,
    MedicineDashboardComponent,
    MedicineFormModalComponent,
    MedicineTrackerComponent,
    PrivacyPolicyModalComponent,
    TodayIntakesComponent
  ]
})
export class HomePageModule {}
