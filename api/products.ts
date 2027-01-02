import type { IncomingMessage, ServerResponse } from 'node:http';
import { INITIAL_PRODUCTS } from '../src/data/initialCatalog.js';
import { FieldValue, getAdminFirestore } from '../src/server/firebaseAdmin.js';

interface VercelRequest extends IncomingMessage {}
type VercelResponse = ServerResponse;

function send(res: VercelResponse, status: number, payload: Record<string, unknown>) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

/**
 * Public catalogue endpoint. Firebase Admin always targets the explicitly
 * configured green-heaven-nursery-nagaon/(default) database.
 * Deterministic product IDs make concurrent first-load seed attempts safe:
 * concurrent requests may overwrite the same initial documents, never duplicate them.
 */
export default async function handler(_req: VercelRequest, res: VercelResponse) {
  if (_req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return send(res, 405, { ok: false, error: 'Method not allowed. Use GET.' });
  }

  try {
    const db = getAdminFirestore();
    const productsRef = db.collection('products');
    let snapshot = await productsRef.get();

    if (snapshot.empty) {
      const batch = db.batch();
      for (const product of INITIAL_PRODUCTS) {
        const price = Math.max(1, Math.min(1000000, Math.round(Number(product.price) || 250)));
        const stock = Math.max(1, Math.min(100000, Math.round(Number(product.stock) || 10)));
        const images = (Array.isArray(product.images) ? product.images : [])
          .filter((image): image is string => typeof image === 'string' && image.trim().length > 0)
          .slice(0, 5);
        const image = (product.customImage || product.image || images[0] || '/images/monstera.jpg').slice(0, 449000);
        if (images.length === 0) images.push(image);

        const data: Record<string, unknown> = {
          id: product.id,
          name: String(product.name || 'Green Heaven Nursery Plant').trim().slice(0, 160),
          category: String(product.category || 'Indoor Plants').trim().slice(0, 40),
          description: String(product.description || 'Healthy nursery plant from Green Heaven Nursery, Kawaimari, Nagaon.').trim().slice(0, 2000),
          price,
          stock,
          isAvailable: true,
          isFeatured: Boolean(product.isBestseller || product.isSeasonal),
          status: 'published',
          image,
          images,
          careLevel: ['Easy', 'Moderate', 'Low Maintenance'].includes(product.careLevel) ? product.careLevel : 'Easy',
          sunlight: String(product.sunlight || 'Bright Indirect Light').trim().slice(0, 120),
          rating: typeof product.rating === 'number' ? Math.max(0, Math.min(5, product.rating)) : 0,
          reviewsCount: typeof product.reviewsCount === 'number' ? Math.max(0, Math.round(product.reviewsCount)) : 0,
          authorId: 'system-catalog-seed',
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        };
        if (typeof product.originalPrice === 'number' && product.originalPrice >= price) {
          data.originalPrice = Math.min(1000000, Math.round(product.originalPrice));
        }
        if (typeof product.wateringGuide === 'string' && product.wateringGuide.trim()) data.wateringGuide = product.wateringGuide.trim().slice(0, 240);
        if (typeof product.potSize === 'string' && product.potSize.trim()) data.potSize = product.potSize.trim().slice(0, 120);
        if (typeof product.badge === 'string' && product.badge.trim()) data.badge = product.badge.trim().slice(0, 60);
        if (typeof product.isSeasonal === 'boolean') data.isSeasonal = product.isSeasonal;
        if (typeof product.isBestseller === 'boolean') data.isBestseller = product.isBestseller;
        if (typeof product.isNewArrival === 'boolean') data.isNewArrival = product.isNewArrival;
        if (typeof product.isTrending === 'boolean') data.isTrending = product.isTrending;
        if (typeof product.isService === 'boolean') data.isService = product.isService;

        batch.set(productsRef.doc(product.id), data, { merge: false });
      }
      await batch.commit();
      snapshot = await productsRef.get();
    }

    const seedById = new Map(INITIAL_PRODUCTS.map((product) => [product.id, product]));
    const products = snapshot.docs
      .filter((item) => item.data().status === 'published')
      .map((item) => {
        const data = item.data();
        const seed = seedById.get(item.id);
        const hasSeedSpecificPhoto = Boolean(seed?.customImage?.trim() || seed?.image?.trim());
        const isGenericSeedFallback =
          Boolean(seed) && !hasSeedSpecificPhoto && data.image === '/images/monstera.jpg';

        return {
          ...data,
          ...(seed?.botanicalQuery ? { botanicalQuery: seed.botanicalQuery } : {}),
          ...(seed?.subCategory ? { subCategory: seed.subCategory } : {}),
          ...(typeof seed?.petFriendly === 'boolean' ? { petFriendly: seed.petFriendly } : {}),
          ...(isGenericSeedFallback ? { image: '', images: [] } : {}),
          id: item.id,
        };
      });
    return send(res, 200, {
      ok: true,
      products,
      count: products.length,
      seededCatalogCount: INITIAL_PRODUCTS.length,
      project: 'green-heaven-nursery-nagaon',
      database: '(default)',
    });
  } catch (error) {
    console.error('[Public products API] Failed:', error instanceof Error ? error.message : error);
    return send(res, 500, { ok: false, error: 'The nursery catalogue is temporarily unavailable.' });
  }
}
