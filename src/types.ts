export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  category: 'Gold' | 'Platinum' | 'Silver' | 'Diamond' | 'Gifting';
  subcategory: string;
  image: string;
  images?: string[];
  video?: string;
  stock: number;
  avgRating?: number;
  reviewCount?: number;
}

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string;
  address?: string;
  city?: string;
  pincode?: string;
  role: 'user' | 'admin';
}

export interface Order {
  id: string;
  user_id: string;
  user_name?: string;
  user_email?: string;
  total: number;
  status: 'pending' | 'shipped' | 'delivered';
  created_at: string;
}

export interface Settings {
  theme_color: string;
  accent_color: string;
  hero_title: string;
  hero_subtitle: string;
  [key: string]: string;
}

export interface Review {
  id: string;
  product_id: string;
  user_id: string;
  user_name: string;
  rating: number;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  price: number;
}

export interface CartItem extends Product {
  quantity: number;
}
