## Survey document migration

We now store every survey response in Firestore at `survey_data/su_{username}` instead of random document IDs.

Run the migration script once to rename the existing documents:

```bash
# 1) Provide a Firebase service account JSON via env var or serviceAccountKey.json
export FIREBASE_SERVICE_ACCOUNT=/path/to/serviceAccountKey.json

# 2) Preview the operations without writing
npm run migrate:survey -- --dry-run

# 3) Execute the migration
npm run migrate:survey
```

Notes:

- The script looks up usernames from `users` collection (`username` field or document id). If a survey doc lacks both `userId` and a matching username, it will be skipped and logged.
- After successful copy it deletes the old document. Dry-run skips all writes.
- Requires `firebase-admin` credentials with read/write access to `survey_data` and `users`.

