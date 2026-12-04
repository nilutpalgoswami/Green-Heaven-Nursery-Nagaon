/**
 * Phase 0: Security Rules Verification Specification (firestore.rules.test.ts)
 * Verifies that all 12 "Dirty Dozen" adversarial payloads are rejected with PERMISSION_DENIED.
 */

export interface DirtyDozenTestCase {
  id: number;
  name: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  path: string;
  auth: {
    uid: string;
    email?: string;
    email_verified?: boolean;
  } | null;
  payload?: Record<string, unknown>;
  expectedResult: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Product Creation',
    operation: 'create',
    path: '/products/prod-1',
    auth: null,
    payload: { id: 'prod-1', name: 'Test Plant', status: 'published' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Non-Admin Product Creation',
    operation: 'create',
    path: '/products/prod-1',
    auth: { uid: 'user1', email: 'visitor@example.com', email_verified: true },
    payload: { id: 'prod-1', name: 'Test Plant', status: 'published' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Admin Spoof with Unverified Email',
    operation: 'create',
    path: '/products/prod-1',
    auth: { uid: 'spoof1', email: 'abhiraj48411@gmail.com', email_verified: false },
    payload: { id: 'prod-1', name: 'Test Plant', status: 'published' },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Shadow Field Injection on Product Create',
    operation: 'create',
    path: '/products/prod-1',
    auth: { uid: 'admin1', email: 'abhiraj48411@gmail.com', email_verified: true },
    payload: { id: 'prod-1', name: 'Test Plant', isSuperFeatured: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Public Read of Draft Product',
    operation: 'get',
    path: '/products/prod-draft',
    auth: null,
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Oversized Image Array Poisoning',
    operation: 'create',
    path: '/products/prod-1',
    auth: { uid: 'admin1', email: 'abhiraj48411@gmail.com', email_verified: true },
    payload: {
      id: 'prod-1',
      images: ['1', '2', '3', '4', '5', '6'],
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Timestamp Forgery on Product Create',
    operation: 'create',
    path: '/products/prod-1',
    auth: { uid: 'admin1', email: 'abhiraj48411@gmail.com', email_verified: true },
    payload: {
      id: 'prod-1',
      createdAt: '1999-01-01T00:00:00Z',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Immutable Field Tampering on Product Update',
    operation: 'update',
    path: '/products/prod-1',
    auth: { uid: 'admin1', email: 'abhiraj48411@gmail.com', email_verified: true },
    payload: {
      id: 'prod-tampered',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Cross-User Order PII Read',
    operation: 'get',
    path: '/orders/GHN-1001',
    auth: { uid: 'attackerUid', email: 'attacker@example.com', email_verified: true },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Order Creation with Invalid COD Payment Method',
    operation: 'create',
    path: '/orders/GHN-1002',
    auth: { uid: 'customer1', email: 'cust@example.com', email_verified: true },
    payload: {
      id: 'GHN-1002',
      paymentMethod: 'Cash on Delivery',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Terminal Order Mutation by Customer',
    operation: 'update',
    path: '/orders/GHN-1001',
    auth: { uid: 'customer1', email: 'cust@example.com', email_verified: true },
    payload: {
      status: 'Pending',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Privilege Escalation in /admins with Wrong Access Key',
    operation: 'create',
    path: '/admins/attackerUid',
    auth: { uid: 'attackerUid', email: 'attacker@example.com', email_verified: true },
    payload: {
      uid: 'attackerUid',
      email: 'attacker@example.com',
      accessKey: 'wrongpasscode',
    },
    expectedResult: 'PERMISSION_DENIED',
  },
];
