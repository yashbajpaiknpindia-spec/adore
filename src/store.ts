import { useState, useEffect } from 'react';
import { Product, Settings, User } from './types';

export const useStore = () => {
  const [products, setProducts] = useState<Product[]>([]);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [user, setUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('aura_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [cart, setCart] = useState<{ [id: string]: number }>(() => {
    const saved = localStorage.getItem('aura_cart');
    return saved ? JSON.parse(saved) : {};
  });
  const [wishlist, setWishlist] = useState<string[]>(() => {
    const saved = localStorage.getItem('aura_wishlist');
    return saved ? JSON.parse(saved) : [];
  });
  const [notifications, setNotifications] = useState<any[]>([]);
  const [userPurchases, setUserPurchases] = useState<string[]>([]);

  useEffect(() => {
    fetch('/api/products').then(res => res.json()).then(setProducts);
    fetch('/api/settings').then(res => res.json()).then(setSettings);
  }, []);

  useEffect(() => {
    if (user) {
      fetch(`/api/notifications/${user.id}`).then(res => res.json()).then(setNotifications);
      fetch(`/api/user/${user.id}/purchases`).then(res => res.json()).then(setUserPurchases);
    } else {
      setUserPurchases([]);
    }
  }, [user]);

  useEffect(() => {
    localStorage.setItem('aura_cart', JSON.stringify(cart));
  }, [cart]);

  useEffect(() => {
    localStorage.setItem('aura_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('aura_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('aura_user');
    }
  }, [user]);

  const addToCart = (productId: string) => {
    setCart(prev => ({
      ...prev,
      [productId]: (prev[productId] || 0) + 1
    }));
  };

  const removeFromCart = (productId: string) => {
    setCart(prev => {
      const newCart = { ...prev };
      delete newCart[productId];
      return newCart;
    });
  };

  const updateCartQuantity = (productId: string, quantity: number) => {
    setCart(prev => ({
      ...prev,
      [productId]: Math.max(0, quantity)
    }));
  };

  const toggleWishlist = (productId: string) => {
    setWishlist(prev => 
      prev.includes(productId) 
        ? prev.filter(id => id !== productId)
        : [...prev, productId]
    );
  };

  const login = async (userData: Partial<User>) => {
    const res = await fetch('/api/users/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    const data = await res.json();
    if (data.success) {
      setUser(data.user);
    }
  };

  const logout = () => setUser(null);

  const updateUser = async (userData: Partial<User>) => {
    if (!user) return;
    const res = await fetch(`/api/users/${user.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    const data = await res.json();
    if (data.success) {
      setUser(data.user);
    }
  };

  return {
    products,
    settings,
    user,
    userPurchases,
    cart,
    wishlist,
    addToCart,
    removeFromCart,
    updateCartQuantity,
    toggleWishlist,
    login,
    logout,
    updateUser,
    notifications,
    markNotificationAsRead: async (notificationId: string) => {
      if (!user) return;
      await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ userId: user.id, notificationId })
      });
      setNotifications(prev => prev.map(n => n.id === notificationId ? { ...n, is_read: 1 } : n));
    },
    refreshNotifications: () => {
      if (user) fetch(`/api/notifications/${user.id}`).then(res => res.json()).then(setNotifications);
    },
    refreshProducts: () => fetch('/api/products').then(res => res.json()).then(setProducts),
    refreshSettings: () => fetch('/api/settings').then(res => res.json()).then(setSettings)
  };
};
