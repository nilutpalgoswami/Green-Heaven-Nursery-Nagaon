import type { IncomingMessage, ServerResponse } from 'node:http';
const ADMIN_EMAIL = 'abhiraj48411@gmail.com';

interface VercelRequest extends IncomingMessage {
  body?: unknown;
}

type VercelResponse = ServerResponse;

function send(res: VercelResponse, status: number, payload: Record<string, unknown>) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

function cleanText(value: unknown, fallback: string, maxLength: number) {
  return typeof value === 'string' && value.trim()
    ? value.trim().slice(0, maxLength)
    : fallback;
}

function getBearerToken(req: VercelRequest) {
  const header = req.headers.authorization;
  const value = Array.isArray(header) ? header[0] : header;
  const match = typeof value === 'string' ? value.match(/^Bearer\s+(.+)$/i) : null;
  return match?.[1]?.trim() || '';
}

/**
 * Secure, idempotent owner-only seeding endpoint.
 * Firebase Admin SDK targets green-heaven-nursery-nagaon/(default).
 * Existing product documents are deliberately never overwritten.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    return send(res, 405, { ok: false, error: 'Method not allowed. Use POST.' });
  }

  try {
    const token = getBearerToken(req);
    if (!token) return send(res, 401, { ok: false, error: 'A Firebase ID token is required.' });

    const [{ INITIAL_PRODUCTS }, adminSdk] = await Promise.all([
      import('../../src/data/initialCatalog.ts'),
      import('../../src/server/firebaseAdmin.js'),
    ]);
    const { FieldValue, getAdminAuth, getAdminFirestore } = adminSdk;
    let decoded;
    try {
      decoded = await getAdminAuth().verifyIdToken(token);
    } catch {
      return send(res, 401, { ok: false, error: 'The Firebase sign-in session is invalid or expired. Sign in again.' });
    }
    const email = String(decoded.email || '').trim().toLowerCase();
    if (decoded.email_verified !== true || email !== ADMIN_EMAIL) {
      return send(res, 403, { ok: false, error: 'Only the verified Green Heaven Nursery admin account can seed products.' });
    }

    const db = getAdminFirestore();
    const adminRef = db.collection('admins').doc(decoded.uid);
    const adminSnap = await adminRef.get();
    if (!adminSnap.exists) {
      await adminRef.set({
        uid: decoded.uid,
        email: String(decoded.email || ADMIN_EMAIL).trim(),
        accessKey: 'greenheaven',
        createdAt: FieldValue.serverTimestamp(),
      });
    }

    const productsRef = db.collection('products');
    const existingSnapshot = await productsRef.get();
    const existingIds = new Set(existingSnapshot.docs.map((item) => item.id));
    const missingProducts = INITIAL_PRODUCTS.filter((product) => !existingIds.has(product.id));

    if (missingProducts.length > 0) {
      const batch = db.batch();
      for (const product of missingProducts) {
        const price = Math.max(1, Math.min(1000000, Math.round(Number(product.price) || 250)));
        const stock = Math.max(1, Math.min(100000, Math.round(Number(product.stock) || 10)));
        const images = (Array.isArray(product.images) ? product.images : [])
          .filter((image): image is string => typeof image === 'string' && image.trim().length > 0)
          .slice(0, 5);
        const primaryImage = cleanText(
          product.customImage || product.image || images[0],
          '/images/monstera.jpg',
          449000
        );
        if (images.length === 0) images.push(primaryImage);

        const docData: Record<string, unknown> = {
          id: product.id,
          name: cleanText(product.name, 'Green Heaven Nursery Plant', 160),
          category: cleanText(product.category, 'Indoor Plants', 40),
          description: cleanText(
            product.description,
            'Healthy nursery plant from Green Heaven Nursery, Kawaimari, Nagaon.',
            2000
          ),
          price,
          stock,
          isAvailable: true,
          isFeatured: Boolean(product.isBestseller || product.isSeasonal),
          status: 'published',
          image: primaryImage,
          images,
          careLevel: ['Easy', 'Moderate', 'Low Maintenance'].includes(product.careLevel)
            ? product.careLevel
            : 'Easy',
          sunlight: cleanText(product.sunlight, 'Bright Indirect Light', 120),
          rating: typeof product.rating === 'number' ? Math.max(0, Math.min(5, product.rating)) : 0,
          reviewsCount: typeof product.reviewsCount === 'number' ? Math.max(0, Math.round(product.reviewsCount)) : 0,
          authorId: decoded.uid,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        };

        if (typeof product.originalPrice === 'number' && product.originalPrice >= price) {
          docData.originalPrice = Math.min(1000000, Math.round(product.originalPrice));
        }
        if (typeof product.wateringGuide === 'string' && product.wateringGuide.trim()) {
          docData.wateringGuide = product.wateringGuide.trim().slice(0, 240);
        }
        if (typeof product.potSize === 'string' && product.potSize.trim()) {
          docData.potSize = product.potSize.trim().slice(0, 120);
        }
        if (typeof product.badge === 'string' && product.badge.trim()) {
          docData.badge = product.badge.trim().slice(0, 60);
        }
        if (typeof product.isSeasonal === 'boolean') docData.isSeasonal = product.isSeasonal;
        if (typeof product.isBestseller === 'boolean') docData.isBestseller = product.isBestseller;
        if (typeof product.isNewArrival === 'boolean') docData.isNewArrival = product.isNewArrival;
        if (typeof product.isTrending === 'boolean') docData.isTrending = product.isTrending;
        if (typeof product.isService === 'boolean') docData.isService = product.isService;

        batch.set(productsRef.doc(product.id), docData, { merge: false });
      }
      await batch.commit();
    }

    return send(res, 200, {
      ok: true,
      seededCount: missingProducts.length,
      alreadyPresentCount: INITIAL_PRODUCTS.length - missingProducts.length,
      catalogCount: INITIAL_PRODUCTS.length,
      database: '(default)',
      project: 'green-heaven-nursery-nagaon',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown server error.';
    console.error('[Admin product seed] Failed:', message);
    return send(res, 500, { ok: false, error: 'Could not seed the nursery catalogue. Check the server Firebase Admin configuration and try again.' });
  }
}
