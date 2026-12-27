# Data card

All text and labels were created for this exercise. No scraped reviews, real venues, private messages or Cynbit records are included.

* train.tsv has 100 short English complaints, 20 per class. test.tsv has 50 separately written cases, 10 per class. The split is fixed. Shared wording and a common authoring process make this a smoke test.
* Label the main actionable issue. Wait covers queues and delays, Billing covers payment discrepancies, Cleanliness covers hygiene, and Staff covers interpersonal conduct. Other includes food quality, general dissatisfaction and anything outside these four. In a tie a human should review the original.
* The demo uses fictional restaurant branches. Its fixed weeks are a scenario for testing the alert rule, separate from the classifier evaluation.

No independent annotation, permission to process real reviews, representative prevalence or multilingual coverage is implied. Avoid entering personal data.
