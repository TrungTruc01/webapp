// Utility exports placeholder
import admin from 'firebase-admin';
import fs from 'fs';

let adminApp: admin.app.App | undefined;

export function getAdminApp() {
  if (!adminApp) {
    // Flexible credential loading in this order:
    // 1) GOOGLE_APPLICATION_CREDENTIALS (file path)
    // 2) FB_SERVICE_ACCOUNT (JSON string)
    // 3) FB_PROJECT_ID + FB_CLIENT_EMAIL + FB_PRIVATE_KEY
    let serviceAccount: admin.ServiceAccount | undefined;

    const gacPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
    if (gacPath && fs.existsSync(gacPath)) {
      try {
        const raw = fs.readFileSync(gacPath, 'utf8');
        const json = JSON.parse(raw);
        serviceAccount = {
          projectId: json.project_id,
          clientEmail: json.client_email,
          privateKey: json.private_key,
        };
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn('Failed to read GOOGLE_APPLICATION_CREDENTIALS file:', e);
      }
    }

    // 1b) Local file fallback in project root: firebase-admin.json (development convenience)
    if (!serviceAccount) {
      const localPath = process.cwd() + '/firebase-admin.json'
      if (fs.existsSync(localPath)) {
        try {
          const raw = fs.readFileSync(localPath, 'utf8')
          const json = JSON.parse(raw)
          serviceAccount = {
            projectId: json.project_id,
            clientEmail: json.client_email,
            privateKey: json.private_key,
          }
        } catch (e) {
          // eslint-disable-next-line no-console
          console.warn('Failed to read firebase-admin.json file:', e)
        }
      }
    }

    if (!serviceAccount && process.env.FB_SERVICE_ACCOUNT) {
      try {
        const json = JSON.parse(process.env.FB_SERVICE_ACCOUNT);
        serviceAccount = {
          projectId: json.project_id,
          clientEmail: json.client_email,
          privateKey: json.private_key,
        };
      } catch (e) {
        // eslint-disable-next-line no-console
        console.warn('Failed to parse FB_SERVICE_ACCOUNT JSON:', e);
      }
    }

    if (!serviceAccount) {
      const projectId = process.env.FB_PROJECT_ID;
      const clientEmail = process.env.FB_CLIENT_EMAIL;
      let privateKey = process.env.FB_PRIVATE_KEY;
      if (privateKey) privateKey = privateKey.replace(/\\n/g, '\n');
      if (projectId && clientEmail && privateKey) {
        serviceAccount = { projectId, clientEmail, privateKey } as admin.ServiceAccount;
      }
    }

    if (serviceAccount) {
      adminApp = admin.initializeApp({
        credential: admin.credential.cert(serviceAccount)
      });
    } else {
      // Try Application Default Credentials (gcloud / workload identity)
      try {
        adminApp = admin.initializeApp({
          credential: admin.credential.applicationDefault()
        });
      } catch (e) {
        throw new Error('Firebase admin credentials are not set');
      }
    }
  }
  return adminApp;
}

export function getAdminFirestore() {
  return getAdminApp().firestore();
}

