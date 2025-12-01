"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getAdminApp = getAdminApp;
exports.getAdminFirestore = getAdminFirestore;
exports.slugifyFullname = slugifyFullname;
exports.createUserDocumentId = createUserDocumentId;
exports.ensureUniqueUserId = ensureUniqueUserId;
const app_1 = require("firebase-admin/app");
const firestore_1 = require("firebase-admin/firestore");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
let adminApp;
let firestoreInitialized = false;
// Helper function to normalize private key (ensure proper newlines)
function normalizePrivateKey(key) {
    if (!key)
        return key;
    // Replace escaped newlines with actual newlines (handles both \\n and \n)
    let normalized = key.replace(/\\n/g, '\n');
    // If key doesn't have actual newlines but has \n sequences, replace them
    if (!normalized.includes('\n') && normalized.includes('\\n')) {
        normalized = normalized.replace(/\\n/g, '\n');
    }
    // Ensure BEGIN marker is followed by newline
    if (!normalized.startsWith('-----BEGIN PRIVATE KEY-----\n')) {
        normalized = normalized.replace(/-----BEGIN PRIVATE KEY-----/g, '-----BEGIN PRIVATE KEY-----\n');
    }
    // Ensure END marker is preceded by newline
    if (!normalized.includes('\n-----END PRIVATE KEY-----')) {
        normalized = normalized.replace(/-----END PRIVATE KEY-----/g, '\n-----END PRIVATE KEY-----');
    }
    // Clean up any double newlines (but keep single newlines)
    normalized = normalized.replace(/\n{3,}/g, '\n\n');
    // Validate format
    if (!normalized.includes('BEGIN PRIVATE KEY') || !normalized.includes('END PRIVATE KEY')) {
        console.warn('⚠️ [Firebase Admin] Private key format validation warning - missing BEGIN/END markers');
    }
    return normalized;
}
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
                    privateKey: normalizePrivateKey(json.private_key) || '',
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
                        privateKey: normalizePrivateKey(json.private_key) || '',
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
                        privateKey: normalizePrivateKey(json.private_key) || '',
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
                        privateKey: normalizePrivateKey(json.private_key) || '',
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
                // Parse JSON string from environment variable
                let json;
                if (typeof process.env.FB_SERVICE_ACCOUNT === 'string') {
                    // Try parsing as JSON string first
                    try {
                        json = JSON.parse(process.env.FB_SERVICE_ACCOUNT);
                    }
                    catch {
                        // If parsing fails, it might already be an object (shouldn't happen but handle it)
                        json = process.env.FB_SERVICE_ACCOUNT;
                    }
                }
                else {
                    json = process.env.FB_SERVICE_ACCOUNT;
                }
                if (json && json.project_id && json.client_email && json.private_key) {
                    serviceAccount = {
                        projectId: json.project_id,
                        clientEmail: json.client_email,
                        privateKey: normalizePrivateKey(json.private_key) || '',
                    };
                    // eslint-disable-next-line no-console
                    console.log('✅ [Firebase Admin] Loaded credentials from FB_SERVICE_ACCOUNT environment variable');
                }
            }
            catch (e) {
                // eslint-disable-next-line no-console
                console.warn('⚠️ Failed to parse FB_SERVICE_ACCOUNT JSON:', e?.message || e);
            }
        }
        if (!serviceAccount) {
            const projectId = process.env.FB_PROJECT_ID;
            const clientEmail = process.env.FB_CLIENT_EMAIL;
            let privateKey = process.env.FB_PRIVATE_KEY;
            if (privateKey)
                privateKey = normalizePrivateKey(privateKey) || '';
            if (projectId && clientEmail && privateKey) {
                serviceAccount = { projectId, clientEmail, privateKey };
            }
        }
        if (serviceAccount) {
            const explicitProjectId = serviceAccount.projectId ||
                process.env.FB_PROJECT_ID ||
                process.env.GCLOUD_PROJECT ||
                process.env.GOOGLE_CLOUD_PROJECT;
            if (explicitProjectId && !process.env.GOOGLE_CLOUD_PROJECT) {
                process.env.GOOGLE_CLOUD_PROJECT = explicitProjectId;
            }
            try {
                // Validate private key format before initialization
                if (serviceAccount.privateKey && !serviceAccount.privateKey.includes('BEGIN PRIVATE KEY')) {
                    console.warn('⚠️ [Firebase Admin] Private key may be malformed - missing BEGIN marker');
                }
                adminApp = (0, app_1.initializeApp)({
                    credential: (0, app_1.cert)(serviceAccount),
                    projectId: explicitProjectId,
                });
                // Initialize Firestore settings once, before any Firestore operations
                // This must be done immediately after app initialization and only once
                if (!firestoreInitialized) {
                    try {
                        const db = (0, firestore_1.getFirestore)(adminApp);
                        db.settings({
                            ignoreUndefinedProperties: true,
                        });
                        firestoreInitialized = true;
                        // Test Firestore connection immediately to catch auth issues early
                        // Use a simple operation that doesn't require data to exist
                        // Note: This is async and won't block initialization
                        setTimeout(() => {
                            db.collection('_health_check')
                                .limit(1)
                                .get()
                                .then(() => {
                                // eslint-disable-next-line no-console
                                console.log('✅ [Firebase Admin] Firestore connection verified successfully');
                            })
                                .catch((testError) => {
                                if (testError?.code === 16 || testError?.message?.includes('UNAUTHENTICATED')) {
                                    console.error('❌ [Firebase Admin] Firestore authentication failed:');
                                    console.error('   Error code:', testError?.code);
                                    console.error('   Error message:', testError?.message);
                                    console.error('   Service account:', serviceAccount.clientEmail);
                                    console.error('   Project ID:', explicitProjectId);
                                    console.error('   💡 Possible causes:');
                                    console.error('      1. Service account credentials are invalid or expired');
                                    console.error('      2. Service account does not have Firestore permissions');
                                    console.error('      3. Firestore API is not enabled for this project');
                                    console.error('      4. Private key format is incorrect (check newlines)');
                                    console.error('   💡 Solutions:');
                                    console.error('      - Go to: https://console.cloud.google.com/iam-admin/iam?project=tzone-0273');
                                    console.error('      - Find service account:', serviceAccount.clientEmail);
                                    console.error('      - Add role: "Cloud Datastore User" or "Firebase Admin SDK Administrator Service Agent"');
                                    console.error('      - Enable Firestore API: https://console.cloud.google.com/apis/library/firestore.googleapis.com?project=tzone-0273');
                                    console.error('      - Regenerate service account key if needed');
                                }
                                else {
                                    // Other errors (like permission-denied) are less critical
                                    console.warn('⚠️ [Firebase Admin] Firestore test returned:', testError?.code || testError?.message);
                                }
                            });
                        }, 1000); // Delay 1 second to let initialization complete
                    }
                    catch (settingsError) {
                        // If settings() fails (already called), just log and continue
                        if (!settingsError?.message?.includes('already been called')) {
                            console.warn('⚠️ [Firebase Admin] Could not set Firestore settings:', settingsError?.message);
                        }
                    }
                }
                // eslint-disable-next-line no-console
                console.log('✅ [Firebase Admin] Initialized with service account for project:', adminApp.options?.projectId || explicitProjectId || 'unknown');
                // eslint-disable-next-line no-console
                console.log('   Service account email:', serviceAccount.clientEmail);
            }
            catch (initError) {
                console.error('❌ [Firebase Admin] Failed to initialize with service account:', initError?.message || initError);
                if (initError?.message?.includes('private') || initError?.message?.includes('key')) {
                    console.error('   💡 Tip: Check that private key has proper newlines (\\n) in environment variables');
                }
                throw initError;
            }
        }
        else {
            // Try Application Default Credentials (gcloud / workload identity)
            try {
                const explicitProjectId = process.env.FB_PROJECT_ID || process.env.GCLOUD_PROJECT || process.env.GOOGLE_CLOUD_PROJECT;
                // Reuse existing app if already initialized, otherwise initialize with default credentials
                if ((0, app_1.getApps)().length) {
                    adminApp = (0, app_1.getApp)();
                }
                else {
                    adminApp = (0, app_1.initializeApp)({
                        credential: (0, app_1.applicationDefault)(),
                        projectId: explicitProjectId,
                    });
                }
                // Initialize Firestore settings once, before any Firestore operations
                if (!firestoreInitialized) {
                    try {
                        const db = (0, firestore_1.getFirestore)(adminApp);
                        db.settings({
                            ignoreUndefinedProperties: true,
                        });
                        firestoreInitialized = true;
                    }
                    catch (settingsError) {
                        // If settings() fails (already called), just log and continue
                        if (!settingsError?.message?.includes('already been called')) {
                            console.warn('⚠️ [Firebase Admin] Could not set Firestore settings:', settingsError?.message);
                        }
                    }
                }
                if (!firestoreInitialized) {
                    try {
                        const db = (0, firestore_1.getFirestore)(adminApp);
                        db.settings({
                            ignoreUndefinedProperties: true,
                        });
                        firestoreInitialized = true;
                    }
                    catch (settingsError) {
                        // If settings() fails (already called), just log and continue
                        if (!settingsError?.message?.includes('already been called')) {
                            console.warn('⚠️ [Firebase Admin] Could not set Firestore settings:', settingsError?.message);
                        }
                    }
                }
                // eslint-disable-next-line no-console
                console.log('✅ [Firebase Admin] Initialized with application default credentials for project:', adminApp.options?.projectId || explicitProjectId || 'unknown');
            }
            catch (e) {
                console.error('❌ [Firebase Admin] Failed to initialize with application default credentials:', e?.message || e);
                console.error('⚠️ Firebase Admin credentials are not set. Please configure:');
                console.error('   1. GOOGLE_APPLICATION_CREDENTIALS environment variable pointing to service account JSON file');
                console.error('   2. FB_SERVICE_ACCOUNT environment variable with JSON string');
                console.error('   3. FB_PROJECT_ID, FB_CLIENT_EMAIL, FB_PRIVATE_KEY environment variables');
                console.error('   4. firebase-admin.json file in backend/ directory');
                throw new Error('Firebase admin credentials are not set');
            }
        }
    }
    return adminApp;
}
function getAdminFirestore() {
    try {
        const app = getAdminApp();
        if (!app) {
            throw new Error('Firebase Admin app not initialized');
        }
        // Get Firestore instance (settings already configured during app initialization)
        const db = (0, firestore_1.getFirestore)(app);
        return db;
    }
    catch (error) {
        console.error('❌ Error getting Firebase Admin Firestore:', error?.message || error);
        if (error?.code === 16 || error?.message?.includes('UNAUTHENTICATED')) {
            console.error('   💡 This usually means:');
            console.error('      1. Private key format is incorrect (missing newlines)');
            console.error('      2. Service account does not have Firestore permissions');
            console.error('      3. Service account credentials are invalid or expired');
            console.error('   💡 For Render deployment, ensure FB_PRIVATE_KEY has \\n for newlines');
        }
        if (error?.message?.includes('settings()')) {
            console.error('   💡 Firestore settings can only be called once during initialization');
        }
        throw error;
    }
}
/**
 * Slugify fullname to create a valid Firestore document ID
 * Converts Vietnamese characters, removes special chars
 * @deprecated Use createUserDocumentId with username instead
 */
function slugifyFullname(fullname) {
    if (!fullname || typeof fullname !== 'string') {
        return 'user';
    }
    return (fullname
        .normalize('NFD') // Normalize to decomposed form
        .replace(/\p{Diacritic}/gu, '') // Remove diacritics (Vietnamese accents)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_') // Replace non-alphanumeric with underscore
        .replace(/^_+|_+$/g, '') // Remove leading/trailing underscores
        .replace(/_{2,}/g, '_') // Replace multiple underscores with single
        .slice(0, 120) || 'user' // Firestore doc ID max length is 1500, but we limit to 120 for safety
    ); // Fallback if result is empty
}
/**
 * Create user document ID from username with "user_" prefix
 * Converts to lowercase and replaces special chars with underscores
 */
function createUserDocumentId(username) {
    if (!username || typeof username !== 'string') {
        return 'user_default';
    }
    const cleanUsername = username
        .normalize('NFD') // Normalize to decomposed form
        .replace(/\p{Diacritic}/gu, '') // Remove diacritics (Vietnamese accents)
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '_') // Replace non-alphanumeric with underscore
        .replace(/^_+|_+$/g, '') // Remove leading/trailing underscores
        .replace(/_{2,}/g, '_') // Replace multiple underscores with single
        .slice(0, 100); // Leave room for prefix and suffix
    return `user_${cleanUsername}`;
}
/**
 * Ensure unique user ID by checking if it exists in Firestore and appending suffix if needed
 */
async function ensureUniqueUserId(db, collection, baseId) {
    let candidate = baseId || 'user';
    let suffix = 0;
    while (true) {
        const toCheck = suffix === 0 ? candidate : `${candidate}_${suffix}`;
        const docRef = db.collection(collection).doc(toCheck);
        const docSnap = await docRef.get();
        if (!docSnap.exists) {
            return toCheck;
        }
        suffix += 1;
        // Safety limit
        if (suffix > 1000) {
            return `${candidate}_${Date.now()}`;
        }
    }
}
