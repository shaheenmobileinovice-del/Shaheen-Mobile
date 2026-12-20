export type Language = 'en' | 'ur';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Dispatched'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type UserRole = 'customer' | 'dealer' | 'seller' | 'admin';
export type DealerStatus = 'none' | 'pending' | 'approved' | 'suspended';
export type SellerStatus = 'none' | 'pending' | 'approved' | 'suspended';

export type PaymentStatus = 'Pending' | 'Paid' | 'Refunded';
export type WithdrawalStatus = 'Pending' | 'Paid' | 'Rejected';

export type RoutePath =
  | '/'
  | '/shop'
  | '/product'
  | '/cart'
  | '/checkout'
  | '/quotations'
  | '/account'
  | '/orders'
  | '/wishlist'
  | '/contact'
  | '/seller'
  | '/store'
  | '/admin';

export interface RouteState {
  path: RoutePath;
  productId?: string;
  sellerId?: string;
  category?: string;
  brand?: string;
  model?: string;
  search?: string;
  tab?: string;
  newArrivals?: boolean;
}

export type CategoryGroup = 'phones' | 'accessories' | 'parts' | 'gadgets';

export interface Category {
  id: string;
  name: string;
  slug: string;
  group: CategoryGroup;
  description: string;
  iconName: string;
  image?: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string; // category slug
  categoryLabel: string;
  group: CategoryGroup;
  model: string;
  compatibleModels: string[];
  retailPrice: number;
  previousPrice?: number;
  dealerPrice: number;
  wholesaleMinQty: number;
  stock: number;
  isFeatured?: boolean;
  isNewArrival?: boolean;
  popularity: number;
  rating: number;
  images: string[];
  description: string;
  specs: ProductSpec[];
  variations?: string[];
  sellerId?: string;
  sellerName?: string;
  createdAt: string;
}

export interface BannerSlide {
  id: string;
  eyebrow: string;
  headline: string;
  subtitle: string;
  primaryLabel: string;
  primaryCategory?: string;
  secondaryLabel: string;
  secondaryCategory?: string;
  image: string;
  isFullGraphic?: boolean;
}

export interface WithdrawalRequest {
  id: string;
  sellerId: string;
  sellerName: string;
  amount: number;
  method: 'Bank Transfer' | 'JazzCash' | 'Easypaisa';
  accountDetails: string;
  status: WithdrawalStatus;
  adminNote?: string;
  createdAt: string;
  processedAt?: string;
}

export interface NewsItem {
  id: string;
  title: string;
  date: string;
  category: string;
  excerpt: string;
  body: string;
  image: string;
}

export interface ReviewItem {
  id: string;
  productId?: string;
  author: string;
  role: string;
  city: string;
  rating: number;
  comment: string;
  date: string;
  isSample?: boolean;
}

export interface CartItem {
  productId: string;
  quantity: number;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  city: string;
  address: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  whatsapp?: string;
  city?: string;
  address?: string;
  role: UserRole;
  dealerStatus: DealerStatus;
  sellerStatus?: SellerStatus;
  businessName?: string;
  businessType?: string;
  shopName?: string;
  businessDetails?: string;
  cnicOrTaxId?: string;
  payoutNote?: string;
  commissionRate?: number; // Override default platform commission %
  password: string; // Local demo only until Firebase Auth is connected
  addresses: SavedAddress[];
  createdAt: string;
}

export interface OrderItem {
  productId: string;
  sku: string;
  name: string;
  model: string;
  unitPrice: number;
  isDealerPrice: boolean;
  quantity: number;
  image: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName: string;
  phone: string;
  whatsapp: string;
  email: string;
  city: string;
  address: string;
  notes?: string;
  paymentMethod: 'COD' | 'Bank Transfer';
  paymentStatus?: PaymentStatus;
  status: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  shipping: number;
  total: number;
  createdAt: string;
}

export interface QuotationItem {
  productId: string;
  sku: string;
  name: string;
  model: string;
  quantity: number;
  requestedPrice: number;
  quotedPrice?: number;
}

export type QuotationStatus = 'Requested' | 'Quoted' | 'Accepted' | 'Rejected';

export interface Quotation {
  id: string;
  quoteNumber: string;
  userId?: string;
  customerName: string;
  businessName?: string;
  email: string;
  phone: string;
  notes?: string;
  status: QuotationStatus;
  items: QuotationItem[];
  totalQuoted?: number;
  adminNote?: string;
  createdAt: string;
}

export interface StoreSettings {
  storeName: string;
  tagline: string;
  announcement: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  city: string;
  ownerName?: string;
  ownerBio?: string;
  profileImage?: string;
  heroHeadline: string;
  heroSubtitle: string;
  shippingFee: number;
  freeShippingThreshold: number;
  defaultCommissionRate: number;
  bankDetails: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  text: string;
}

export interface NewsletterEntry {
  email: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  phone: string;
  email: string;
  subject: string;
  message: string;
  createdAt: string;
}
