import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';

const EXPECTED_PROJECT_ID = 'green-heaven-nursery-nagaon';
let firestoreInstance;
let adminAppInstance;

function readServiceAccount() {
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!raw) throw new Error('FIREBASE_SERVICE_ACCOUNT is not configured.');
  let serviceAccount;
  try { serviceAccount = JSON.parse(raw); }
  catch (error) {
    throw new Error(`FIREBASE_SERVICE_ACCOUNT must contain valid JSON: ${error instanceof Error ? error.message : 'parse error'}`);
  }
  if (!serviceAccount || typeof serviceAccount !== 'object') throw new Error('FIREBASE_SERVICE_ACCOUNT must be a JSON object.');
  if (typeof serviceAccount.private_key === 'string') serviceAccount.private_key = serviceAccount.private_key.replace(/\\n/g, '\n');
  return serviceAccount;
}

function getAdminApp() {
  if (adminAppInstance) return adminAppInstance;
  const projectId = (process.env.FIREBASE_PROJECT_ID || EXPECTED_PROJECT_ID).trim();
  const databaseId = (process.env.FIREBASE_DATABASE_ID || '(default)').trim();
  if (projectId !== EXPECTED_PROJECT_ID) throw new Error(`FIREBASE_PROJECT_ID must be ${EXPECTED_PROJECT_ID}.`);
  if (databaseId !== '(default)') throw new Error('FIREBASE_DATABASE_ID must be (default).');
  const serviceAccount = readServiceAccount();
  if (serviceAccount.project_id && serviceAccount.project_id !== projectId) throw new Error('FIREBASE_SERVICE_ACCOUNT project_id does not match FIREBASE_PROJECT_ID.');
  const appName = 'green-heaven-nursery-admin';
  const app = getApps().find((candidate) => candidate.name === appName) || initializeApp({ credential: cert({ ...serviceAccount, projectId }), projectId }, appName);
  adminAppInstance = app;
  return adminAppInstance;
}

export function getAdminFirestore() {
  if (!firestoreInstance) firestoreInstance = getFirestore(getAdminApp(), '(default)');
  return firestoreInstance;
}

export function getAdminAuth() {
  return getAuth(getAdminApp());
}

export { FieldValue };
