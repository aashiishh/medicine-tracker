# MediTrack Play Console App Content Draft

Last updated: May 20, 2026

## Privacy Policy

Status: Draft created.

Required before publishing:

- Replace `[Developer name]`.
- Replace `[privacy contact email]`.
- Host `store-assets/play-console/privacy-policy.html` at a public, active, non-geofenced URL.
- Add that URL in Play Console under App content > Privacy policy.

## Data Safety

Recommended answers for the current app behavior:

- Does the app collect or share user data? The current implementation stores medicine schedule and dose status data locally on the device and does not transmit it to the developer or third parties.
- Data shared with third parties: No, for the current implementation.
- Data collected from the device and sent off-device: No, for the current implementation.
- Data encrypted in transit: Not applicable while no data is transmitted off-device.
- Can users request data deletion? The app lets users delete medicine schedules locally; uninstalling or clearing app data removes locally stored data.

Data types to watch if the app later adds cloud sync, login, analytics, ads, backup, crash reporting, or remote notifications:

- Health and fitness: medicine schedules, medication history, dose status.
- Personal info: name, email, user ID, if accounts are added.
- App activity / device identifiers: if analytics or crash reporting SDKs are added.

## Health Apps Declaration

MediTrack provides health-related reminder and tracking functionality, so complete the Health apps declaration in Play Console.

Suggested classification for the current version:

- Health-related feature: medication reminder / medication tracking.
- Medical advice or diagnosis: No.
- Claims to diagnose, treat, cure, or prevent disease: No.
- Emergency or urgent care functionality: No.
- Health Connect access: No.
- Data sharing with healthcare providers, insurers, or external parties: No.

Add a disclaimer in the store listing and app description:

> MediTrack is a reminder and tracking tool. It does not provide medical advice, diagnosis, treatment decisions, prescription guidance, or emergency health services. Always follow advice from a qualified healthcare professional.

## Permissions

Current Android permissions:

- `POST_NOTIFICATIONS`: used to show medicine reminder notifications.
- `INTERNET`: included by the Capacitor Android template. The current app does not send medicine data to a server.

Before production, consider removing `INTERNET` if the final app does not load remote content, call APIs, use analytics, or open external web resources.

## Store Listing Notes

Avoid medical claims such as:

- "prevents missed medicines"
- "improves health"
- "ensures correct treatment"
- "doctor-approved"

Safer wording:

- "Create medicine schedules and reminder notifications."
- "Track taken, missed, and upcoming doses."
- "Review daily medicine intake history on your device."
