export type ProductCategory =
  | 'Indoor Plants'
  | 'Outdoor Plants'
  | 'Fruit Plants'
  | 'Palm Trees'
  | 'Decorative Plants'
  | 'Soil & Fertilizers'
  | 'Gardening Services';

export const ALL_CATEGORIES: ProductCategory[] = [
  'Indoor Plants',
  'Outdoor Plants',
  'Fruit Plants',
  'Palm Trees',
  'Decorative Plants',
  'Soil & Fertilizers',
  'Gardening Services',
];

export type IndoorSubCategory =
  | 'Air Purifying'
  | 'Pothos & Vines'
  | 'Syngonium'
  | 'Aglaonema'
  | 'Exotic & Monstera'
  | 'Succulents'
  | 'Lucky & Desk'
  | 'Palms & Dracaena'
  | 'Calathea & Ficus'
  | 'Ferns & Hanging';

export const INDOOR_SUB_CATEGORIES: readonly ('All' | IndoorSubCategory)[] = [
  'All',
  'Air Purifying',
  'Pothos & Vines',
  'Syngonium',
  'Aglaonema',
  'Exotic & Monstera',
  'Succulents',
  'Lucky & Desk',
  'Palms & Dracaena',
  'Calathea & Ficus',
  'Ferns & Hanging',
];

export type SunlightRequirement =
  | 'Low Light'
  | 'Bright Indirect Light'
  | 'Filtered Morning Sun';

export type WateringLevel = 'Low' | 'Moderate' | 'Keep Lightly Moist';

export type CareLevel = 'Easy' | 'Moderate' | 'Low Maintenance';

export type SpaceTag =
  | 'low-light'
  | 'office-desk'
  | 'pet-friendly'
  | 'beginner-friendly'
  | 'gifting';

export interface Product {
  id: string;
  name: string;
  category: ProductCategory;
  subCategory?: IndoorSubCategory;
  price: number;
  originalPrice?: number;
  stock: number;
  image: string;
  /** User-supplied nursery photo URL or /images/plants/<slug>.jpg override (empty by default) */
  customImage?: string;
  /** Exact unique Wikipedia page title or scientific/cultivar search term for this plant */
  botanicalQuery?: string;
  /** Additional gallery images uploaded by seller (Meesho/Flipkart style) */
  images?: string[];
  description: string;
  careLevel: CareLevel;
  sunlight: string;
  watering?: WateringLevel;
  wateringGuide?: string;
  packSize?: string;
  potSize?: string;
  careTip?: string;
  petFriendly?: boolean;
  whatsappOrderText?: string;
  badge?: string;
  /** 0 when there are no real reviews yet. */
  rating: number;
  reviewsCount: number;
  isSeasonal?: boolean;
  isBestseller?: boolean;
  isNewArrival?: boolean;
  isTrending?: boolean;
  spaceTags?: SpaceTag[];
  /** Services (e.g. garden visit) are not shipped. */
  isService?: boolean;
  /** Cloud catalog availability & visibility fields */
  isAvailable?: boolean;
  isFeatured?: boolean;
  status?: 'published' | 'draft';
  authorId?: string;
  createdAt?: string;
  updatedAt?: string;
}

/** Cart is stored as ids + quantities so price/stock are always read fresh from the catalog. */
export interface StoredCartLine {
  productId: string;
  quantity: number;
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export type OrderStatus =
  | 'Pending'
  | 'Ready to Ship'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
  image: string;
}

export type DeliveryType =
  | 'Nursery Pickup (Kawaimari)'
  | 'Local Delivery (Nagaon)'
  | 'Express Courier (Assam)';

export type PaymentMethod = 'RAZORPAY' | 'UPI';

export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED';

export interface TimelineEntry {
  status: OrderStatus;
  at: string;
  note?: string;
}

export interface Order {
  id: string;
  date: string;
  customerId?: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  pincode?: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  total: number;
  deliveryType: DeliveryType;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  upiRefNumber?: string;
  status: OrderStatus;
  cancelReason?: string;
  cancelledBy?: 'customer' | 'seller';
  trackingNumber?: string;
  notes?: string;
  timeline?: TimelineEntry[];
}

export interface NewOrderInput {
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  pincode?: string;
  lines: StoredCartLine[];
  deliveryType: DeliveryType;
  paymentMethod: PaymentMethod;
  paymentStatus?: PaymentStatus;
  razorpayOrderId?: string;
  upiRefNumber?: string;
  notes?: string;
  /** When true, keeps items in cart until Razorpay payment is verified */
  deferCartClear?: boolean;
}

export type PlaceOrderResult =
  | { ok: true; order: Order }
  | { ok: false; error: string };

export interface CustomerUser {
  name: string;
  phone: string;
  email?: string;
  defaultAddress?: string;
  defaultPincode?: string;
}
