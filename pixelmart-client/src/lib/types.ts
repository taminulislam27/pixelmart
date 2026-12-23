export interface Product {
  _id: string;
  name: string;
  category: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  thumbnail: string;
  previews: string[];
  price: number;
  discountPrice: number | null;
  finalPrice: number;
  tags: string[];
  fileType: string;
  fileSize: number;
  sellerId: string;
  sellerName: string;
  totalSales: number;
  ratingAvg: number;
  ratingCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ProductDetails extends Product {
  seller: { id: string; name: string; image: string | null; verified: boolean } | null;
}

export interface Category { name: string; slug: string; icon?: string }

export interface Pagination { total: number; page: number; limit: number; totalPages: number }

export interface Review {
  _id: string;
  productId: string;
  productName: string;
  userName: string;
  userImage?: string | null;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Creator { id: string; name: string; image: string | null; verified: boolean; productCount: number; totalSales: number }

export interface OrderItem {
  productId: string;
  sellerId: string;
  productName: string;
  thumbnail: string;
  fileType: string;
  price: number;
  listPrice: number;
  qty: number;
  productUpdatedAt?: string;
  currentUpdatedAt?: string | null;
  hasUpdate?: boolean;
}

export interface Order {
  _id: string;
  buyerId: string;
  buyerEmail: string;
  items: OrderItem[];
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  total: number;
  currency: string;
  status: string;
  paymentStatus: string;
  transactionId: string;
  gateway: string;
  createdAt: string;
  paidAt?: string | null;
}

export interface MeUser {
  id: string;
  name: string;
  email: string;
  image: string | null;
  role: "admin" | "seller" | "buyer";
  status: string;
  phone: string;
  bio: string;
  storeName: string;
  storeDescription: string;
  sellerVerified: boolean;
  verificationStatus: string;
  wishlist: string[];
  createdAt: string;
}
