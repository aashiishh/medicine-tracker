import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-privacy-policy-modal',
  templateUrl: './privacy-policy-modal.component.html',
  styleUrls: ['./privacy-policy-modal.component.scss'],
  standalone: false,
})
export class PrivacyPolicyModalComponent {
  @Input() isOpen = false;
  @Output() dismissModal = new EventEmitter<void>();

  close(): void {
    this.dismissModal.emit();
  }
}
