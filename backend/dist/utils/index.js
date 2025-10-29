"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAdminApp = getAdminApp;
exports.getAdminFirestore = getAdminFirestore;
// Utility exports placeholder
const firebase_admin_1 = __importDefault(require("firebase-admin"));
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
let adminApp;
function getAdminApp() {
    if (!adminApp) {
        // Flexible credential loading in this order:
        // 1) GOOGLE_APPLICATION_CREDENTIALS (file path)
        // 2) FB_SERVICE_ACCOUNT (JSON string)
        // 3) FB_PROJECT_ID + FB_CLIENT_EMAIL + FB_PRIVATE_KEY
        let serviceAccount;
        const gacPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
        if (gacPath && fs_1.default.existsSync(gacPath)) {
            try {
                const raw = fs_1.default.readFileSync(gacPath, 'utf8');
                const json = JSON.parse(raw);
                serviceAccount = {
                    projectId: json.project_id,
                    clientEmail: json.client_email,
                    privateKey: json.private_key,
                };
            }
            catch (e) {
                // eslint-disable-next-line no-console
                console.warn('Failed to read GOOGLE_APPLICATION_CREDENTIALS file:', e);
            }
        }
        // 1b) Local file fallback in project root: firebase-admin.json (development convenience)
        if (!serviceAccount) {
            const localPath = process.cwd() + '/firebase-admin.json';
            if (fs_1.default.existsSync(localPath)) {
                try {
                    const raw = fs_1.default.readFileSync(localPath, 'utf8');
                    const json = JSON.parse(raw);
                    serviceAccount = {
                        projectId: json.project_id,
                        clientEmail: json.client_email,
                        privateKey: json.private_key,
                    };
                }
                catch (e) {
                    // eslint-disable-next-line no-console
                    console.warn('Failed to read firebase-admin.json file:', e);
                }
            }
        }
        // 1c) Monorepo root run fallback: backend/firebase-admin.json (when cwd is project root)
        if (!serviceAccount) {
            const backendPathFromRoot = path_1.default.join(process.cwd(), 'backend', 'firebase-admin.json');
            if (fs_1.default.existsSync(backendPathFromRoot)) {
                try {
                    const raw = fs_1.default.readFileSync(backendPathFromRoot, 'utf8');
                    const json = JSON.parse(raw);
                    serviceAccount = {
                        projectId: json.project_id,
                        clientEmail: json.client_email,
                        privateKey: json.private_key,
                    };
                }
                catch (e) {
                    // eslint-disable-next-line no-console
                    console.warn('Failed to read backend/firebase-admin.json file from project root:', e);
                }
            }
        }
        // 1d) Runtime dist-relative fallback: ../../firebase-admin.json (when running from dist/utils)
        if (!serviceAccount) {
            const distRelativePath = path_1.default.resolve(__dirname, '../../firebase-admin.json');
            if (fs_1.default.existsSync(distRelativePath)) {
                try {
                    const raw = fs_1.default.readFileSync(distRelativePath, 'utf8');
                    const json = JSON.parse(raw);
                    serviceAccount = {
                        projectId: json.project_id,
                        clientEmail: json.client_email,
                        privateKey: json.private_key,
                    };
                }
                catch (e) {
                    // eslint-disable-next-line no-console
                    console.warn('Failed to read dist-relative ../firebase-admin.json file:', e);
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
            }
            catch (e) {
                // eslint-disable-next-line no-console
                console.warn('Failed to parse FB_SERVICE_ACCOUNT JSON:', e);
            }
        }
        if (!serviceAccount) {
            const projectId = process.env.FB_PROJECT_ID;
            const clientEmail = process.env.FB_CLIENT_EMAIL;
            let privateKey = process.env.FB_PRIVATE_KEY;
            if (privateKey)
                privateKey = privateKey.replace(/\\n/g, '\n');
            if (projectId && clientEmail && privateKey) {
                serviceAccount = { projectId, clientEmail, privateKey };
            }
        }
        if (serviceAccount) {
            const explicitProjectId = serviceAccount.projectId || process.env.FB_PROJECT_ID || process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT;
            if (explicitProjectId && !process.env.GOOGLE_CLOUD_PROJECT) {
                process.env.GOOGLE_CLOUD_PROJECT = explicitProjectId;
            }
            adminApp = firebase_admin_1.default.initializeApp({
                credential: firebase_admin_1.default.credential.cert(serviceAccount),
                projectId: explicitProjectId
            });
            try {
                // eslint-disable-next-line no-console
                console.log('[Firebase Admin] Initialized with service account for project:', adminApp.options?.projectId || explicitProjectId || 'unknown');
            }
            catch { }
        }
        else {
            // Try Application Default Credentials (gcloud / workload identity)
            try {
                const explicitProjectId = process.env.FB_PROJECT_ID || process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT;
                adminApp = firebase_admin_1.default.initializeApp({
                    credential: firebase_admin_1.default.credential.applicationDefault(),
                    projectId: explicitProjectId
                });
                try {
                    // eslint-disable-next-line no-console
                    console.log('[Firebase Admin] Initialized with application default credentials for project:', adminApp.options?.projectId || explicitProjectId || 'unknown');
                }
                catch { }
            }
            catch (e) {
                throw new Error('Firebase admin credentials are not set');
            }
        }
    }
    return adminApp;
}
function getAdminFirestore() {
    return getAdminApp().firestore();
}
