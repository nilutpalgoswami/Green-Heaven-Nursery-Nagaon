import type { Auth } from 'firebase-admin/auth';
import type { Firestore } from 'firebase-admin/firestore';

export function getAdminFirestore(): Firestore;
export function getAdminAuth(): Auth;
export const FieldValue: typeof import('firebase-admin/firestore').FieldValue;
