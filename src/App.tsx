import { BrowserRouter as Router, Routes, Route, Link, useLocation, useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { 
  ShoppingBag, 
  Heart, 
  User as UserIcon, 
  Home as HomeIcon, 
  Search, 
  Menu, 
  X, 
  ChevronRight, 
  ChevronLeft,
  Plus, 
  Minus, 
  Trash2,
  Settings as SettingsIcon,
  Package,
  Users,
  LayoutDashboard,
  LogOut,
  Bell,
  HelpCircle,
  MessageSquare,
  Phone,
  Mail,
  Info,
  Upload,
  Star,
  CheckCircle
} from 'lucide-react';
import React, { useState, useMemo, useEffect } from 'react';
import { useStore } from './store';
import { Product, CartItem, User, Review } from './types';
import { signInWithGoogle, isFirebaseConfigured } from './firebaseConfig';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

// --- Components ---

const TopBar = ({ cartCount, wishlistCount }: { cartCount: number; wishlistCount: number }) => {
  const { user } = useStore();
  return (
    <div className="fixed top-0 left-0 right-0 h-16 glass z-50 flex items-center justify-between px-6">
      <Link to="/" className="text-2xl font-serif font-bold tracking-widest text-aura-ink">
        TIMELESS
      </Link>
      <div className="flex items-center gap-6">
        <Link to="/help" className="hidden md:block p-2 hover:bg-aura-gold/10 rounded-full transition-colors">
          <HelpCircle className="w-6 h-6" />
        </Link>
        <NotificationCenter />
        {user?.role === 'admin' && (
          <Link to="/admin" className="hidden md:flex items-center gap-2 text-[10px] uppercase tracking-widest font-bold text-aura-gold hover:text-aura-ink transition-colors">
            <LayoutDashboard className="w-4 h-4" />
            Admin Panel
          </Link>
        )}
        <Link to="/wishlist" className="relative">
          <Heart className="w-6 h-6 text-aura-ink" />
          {wishlistCount > 0 && (
            <span className="absolute -top-2 -right-2 bg-aura-gold text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
              {wishlistCount}
            </span>
          )}
        </Link>
        <Link to="/cart" className="relative">
          <ShoppingBag className="w-6 h-6 text-aura-ink" />
          {cartCount > 0 && (
            <span className="absolute -top-2 -right-2 bg-aura-gold text-white text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
              {cartCount}
            </span>
          )}
        </Link>
      </div>
    </div>
  );
};

const BottomNav = () => {
  const location = useLocation();
  const { user } = useStore();
  
  const navItems = [
    { icon: HomeIcon, label: 'Home', path: '/' },
    { icon: Search, label: 'Shop', path: '/shop' },
    { icon: Heart, label: 'Gifting', path: '/shop?category=Gifting' },
    { icon: UserIcon, label: 'Profile', path: '/profile' },
  ];

  if (user?.role === 'admin') {
    navItems.push({ icon: LayoutDashboard, label: 'Admin', path: '/admin' });
  }

  return (
    <div className="fixed bottom-0 left-0 right-0 h-20 glass bottom-nav-shadow z-50 flex items-center justify-around px-4">
      {navItems.map((item) => {
        const isActive = location.pathname === item.path || (item.label === 'Gifting' && location.search.includes('category=Gifting'));
        return (
          <Link 
            key={item.path} 
            to={item.path}
            className={cn(
              "flex flex-col items-center gap-1 transition-colors duration-300",
              isActive ? "text-aura-gold" : "text-aura-ink/40"
            )}
          >
            <item.icon className="w-6 h-6" />
            <span className="text-[10px] uppercase tracking-widest font-medium">{item.label}</span>
            {isActive && (
              <motion.div 
                layoutId="nav-indicator"
                className="w-1 h-1 bg-aura-gold rounded-full mt-1"
              />
            )}
          </Link>
        );
      })}
    </div>
  );
};

const formatPrice = (price: number) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(price);
};

const StarRating = ({ rating, size = 16, interactive = false, onRatingChange }: { 
  rating: number; 
  size?: number; 
  interactive?: boolean;
  onRatingChange?: (rating: number) => void;
}) => {
  const [hoverRating, setHoverRating] = useState(0);

  return (
    <div className="flex gap-1">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          size={size}
          className={cn(
            "transition-colors",
            interactive ? "cursor-pointer" : "",
            (hoverRating || rating) >= star ? "fill-aura-gold text-aura-gold" : "text-aura-ink/20"
          )}
          onMouseEnter={() => interactive && setHoverRating(star)}
          onMouseLeave={() => interactive && setHoverRating(0)}
          onClick={() => interactive && onRatingChange?.(star)}
        />
      ))}
    </div>
  );
};

const ReviewSection = ({ productId }: { productId: string }) => {
  const { user, userPurchases } = useStore();
  const [reviews, setReviews] = useState<Review[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [newReview, setNewReview] = useState({ rating: 5, comment: '' });
  const [submitting, setSubmitting] = useState(false);

  const hasPurchased = userPurchases.includes(productId);

  useEffect(() => {
    fetch(`/api/reviews/${productId}`)
      .then(res => res.json())
      .then(setReviews);
  }, [productId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          userId: user.id,
          userName: user.name,
          rating: newReview.rating,
          comment: newReview.comment
        })
      });
      const data = await res.json();
      if (res.ok) {
        alert(data.message);
        setShowForm(false);
        setNewReview({ rating: 5, comment: '' });
      } else {
        alert(data.error);
      }
    } catch (error) {
      alert("Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mt-16 pt-12 border-t border-aura-ink/5">
      <div className="flex justify-between items-center mb-8">
        <h3 className="text-3xl font-serif">Customer Reviews</h3>
        {hasPurchased && !showForm && (
          <button 
            onClick={() => setShowForm(true)}
            className="text-xs font-bold uppercase tracking-widest text-aura-gold hover:text-aura-ink transition-colors"
          >
            Write a Review
          </button>
        )}
      </div>

      <AnimatePresence>
        {showForm && (
          <motion.div 
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mb-12 bg-white p-8 rounded-3xl border border-aura-ink/5"
          >
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <label className="text-[10px] uppercase tracking-widest font-bold text-aura-ink/40 mb-3 block">Your Rating</label>
                <StarRating 
                  rating={newReview.rating} 
                  interactive 
                  size={24}
                  onRatingChange={(r) => setNewReview({ ...newReview, rating: r })} 
                />
              </div>
              <div>
                <label className="text-[10px] uppercase tracking-widest font-bold text-aura-ink/40 mb-3 block">Your Experience</label>
                <textarea 
                  required
                  value={newReview.comment}
                  onChange={(e) => setNewReview({ ...newReview, comment: e.target.value })}
                  placeholder="Tell us what you liked about this piece..."
                  className="w-full bg-aura-paper border border-aura-ink/10 rounded-2xl px-6 py-4 outline-none focus:border-aura-gold min-h-[120px] text-sm"
                />
              </div>
              <div className="flex gap-4">
                <button 
                  type="submit"
                  disabled={submitting}
                  className="bg-aura-ink text-white px-8 py-4 rounded-xl text-[10px] uppercase tracking-widest font-bold hover:bg-aura-gold transition-colors disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Review'}
                </button>
                <button 
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="text-[10px] uppercase tracking-widest font-bold text-aura-ink/40 hover:text-aura-ink"
                >
                  Cancel
                </button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-8">
        {reviews.length === 0 ? (
          <div className="py-12 text-center bg-white/50 rounded-3xl border border-dashed border-aura-ink/10">
            <MessageSquare className="w-8 h-8 mx-auto mb-4 text-aura-ink/10" />
            <p className="text-sm text-aura-ink/40">No reviews yet. Be the first to share your experience!</p>
          </div>
        ) : (
          reviews.map(review => (
            <div key={review.id} className="bg-white p-8 rounded-3xl border border-aura-ink/5">
              <div className="flex justify-between items-start mb-4">
                <div>
                  <h4 className="font-serif text-lg mb-1">{review.user_name}</h4>
                  <div className="flex items-center gap-3">
                    <StarRating rating={review.rating} size={12} />
                    <span className="text-[10px] text-aura-ink/40 uppercase tracking-widest">
                      {new Date(review.created_at).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2 text-emerald-600">
                  <CheckCircle className="w-4 h-4" />
                  <span className="text-[10px] uppercase tracking-widest font-bold">Verified Purchase</span>
                </div>
              </div>
              <p className="text-sm text-aura-ink/70 leading-relaxed italic">"{review.comment}"</p>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

const validateMobile = (phone: string) => {
  // Validates 10 digit Indian mobile number starting with 6-9
  return /^[6-9]\d{9}$/.test(phone.trim());
};

const ProductCard = ({ product, onAddToCart, onToggleWishlist, isWishlisted }: { 
  product: Product; 
  onAddToCart: (id: string) => void;
  onToggleWishlist: (id: string) => void;
  isWishlisted: boolean;
  key?: string;
}) => {
  const navigate = useNavigate();
  const [showDetails, setShowDetails] = useState(false);

  const handleBuyNow = (e: React.MouseEvent) => {
    e.preventDefault();
    onAddToCart(product.id);
    navigate('/cart');
  };

  return (
    <>
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        className="group cursor-pointer"
        onClick={() => setShowDetails(true)}
      >
        <div className="relative aspect-square overflow-hidden rounded-2xl bg-white mb-4">
          <img 
            src={product.image} 
            alt={product.name}
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110"
            referrerPolicy="no-referrer"
          />
          <button 
            onClick={(e) => { e.stopPropagation(); e.preventDefault(); onToggleWishlist(product.id); }}
            className="absolute top-4 right-4 p-2 rounded-full glass hover:bg-white transition-colors z-10"
          >
            <Heart className={cn("w-5 h-5", isWishlisted ? "fill-red-500 text-red-500" : "text-aura-ink")} />
          </button>
          <div className="absolute bottom-0 left-0 right-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-300 space-y-2 z-10">
            <button 
              onClick={(e) => { e.stopPropagation(); e.preventDefault(); onAddToCart(product.id); }}
              className="w-full bg-white text-aura-ink py-3 rounded-xl text-xs font-medium uppercase tracking-widest hover:bg-aura-paper transition-colors border border-aura-ink/10"
            >
              Add to Bag
            </button>
            <button 
              onClick={(e) => { e.stopPropagation(); handleBuyNow(e); }}
              className="w-full bg-aura-ink text-white py-3 rounded-xl text-xs font-medium uppercase tracking-widest hover:bg-aura-gold transition-colors"
            >
              Buy Now
            </button>
          </div>
        </div>
        <h3 className="font-serif text-lg mb-1">{product.name}</h3>
        <p className="text-aura-ink/60 text-xs uppercase tracking-widest mb-2">{product.category} • {product.subcategory}</p>
        <p className="font-medium text-aura-gold">{formatPrice(product.price)}</p>
      </motion.div>

      <AnimatePresence>
        {showDetails && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 md:p-6">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
              onClick={() => setShowDetails(false)}
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="relative bg-aura-paper w-full max-w-5xl max-h-[90vh] rounded-[2.5rem] overflow-hidden shadow-2xl flex flex-col md:flex-row"
            >
              <button 
                onClick={() => setShowDetails(false)}
                className="absolute top-6 right-6 p-2 rounded-full bg-white/10 hover:bg-white/20 text-white md:text-aura-ink z-20 transition-colors"
              >
                <X className="w-6 h-6" />
              </button>

              {/* Media Section */}
              <div className="w-full md:w-1/2 h-[40vh] md:h-auto bg-white relative overflow-hidden">
                <div className="h-full overflow-y-auto scrollbar-hide snap-y snap-mandatory">
                  {[product.image, ...(product.images || [])].map((img, i) => (
                    <div key={i} className="h-full w-full snap-start">
                      <img src={img} className="w-full h-full object-cover" alt={`${product.name} ${i}`} />
                    </div>
                  ))}
                  {product.video && (
                    <div className="h-full w-full snap-start bg-aura-ink flex items-center justify-center">
                      <div className="text-center p-8">
                        <MessageSquare className="w-12 h-12 text-aura-gold mx-auto mb-4" />
                        <p className="text-white text-xs uppercase tracking-widest font-bold mb-4">Product Video</p>
                        <a 
                          href={product.video} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="inline-block bg-aura-gold text-white px-8 py-3 rounded-full text-[10px] uppercase tracking-widest font-bold hover:bg-white hover:text-aura-ink transition-all"
                        >
                          Watch Video
                        </a>
                      </div>
                    </div>
                  )}
                </div>
                <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-2">
                  {[product.image, ...(product.images || []), ...(product.video ? [null] : [])].map((_, i) => (
                    <div key={i} className="w-1.5 h-1.5 rounded-full bg-aura-ink/20" />
                  ))}
                </div>
              </div>

              {/* Content Section */}
              <div className="w-full md:w-1/2 p-8 md:p-12 overflow-y-auto">
                <div className="mb-8">
                  <p className="text-aura-gold text-[10px] uppercase tracking-[0.3em] font-bold mb-3">{product.category} • {product.subcategory}</p>
                  <h2 className="text-4xl font-serif mb-4 leading-tight">{product.name}</h2>
                  <div className="flex items-center gap-4 mb-4">
                    <p className="text-2xl font-medium text-aura-ink/90">{formatPrice(product.price)}</p>
                    {product.avgRating > 0 && (
                      <div className="flex items-center gap-2 border-l border-aura-ink/10 pl-4">
                        <StarRating rating={product.avgRating} size={14} />
                        <span className="text-xs text-aura-ink/40">({product.reviewCount})</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="prose prose-sm mb-10">
                  <h4 className="text-[10px] uppercase tracking-widest font-bold text-aura-ink/40 mb-3">Description</h4>
                  <p className="text-aura-ink/70 leading-relaxed">{product.description}</p>
                </div>

                <div className="space-y-4">
                  <div className="flex gap-4">
                    <button 
                      onClick={() => { onAddToCart(product.id); setShowDetails(false); }}
                      className="flex-1 bg-aura-ink text-white py-5 rounded-2xl text-sm font-semibold uppercase tracking-widest hover:bg-aura-gold transition-all duration-500 shadow-xl"
                    >
                      Add to Bag
                    </button>
                    <button 
                      onClick={(e) => { onToggleWishlist(product.id); }}
                      className="p-5 rounded-2xl border border-aura-ink/10 hover:bg-white transition-colors"
                    >
                      <Heart className={cn("w-6 h-6", isWishlisted ? "fill-red-500 text-red-500" : "text-aura-ink")} />
                    </button>
                  </div>
                  <button 
                    onClick={(e) => { handleBuyNow(e); setShowDetails(false); }}
                    className="w-full border border-aura-ink text-aura-ink py-5 rounded-2xl text-sm font-semibold uppercase tracking-widest hover:bg-aura-ink hover:text-white transition-all duration-500"
                  >
                    Instant Purchase
                  </button>
                </div>

                <div className="mt-12 pt-8 border-t border-aura-ink/5 grid grid-cols-2 gap-8">
                  <div>
                    <p className="text-[8px] uppercase tracking-widest font-bold text-aura-ink/30 mb-2">Availability</p>
                    <p className="text-xs font-medium">{product.stock > 0 ? 'In Stock' : 'Out of Stock'}</p>
                  </div>
                  <div>
                    <p className="text-[8px] uppercase tracking-widest font-bold text-aura-ink/30 mb-2">Delivery</p>
                    <p className="text-xs font-medium">3-5 Business Days</p>
                  </div>
                </div>

                <ReviewSection productId={product.id} />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
};

// --- Pages ---

const Home = () => {
  const { products, settings, addToCart, toggleWishlist, wishlist, user } = useStore();
  const [currentSlide, setCurrentSlide] = useState(0);
  
  const heroSlides = [
    {
      image: "https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&q=80&w=1080&h=1920",
      title: settings?.hero_title || "Timeless Elegance",
      subtitle: settings?.hero_subtitle || "Discover our curated collection of fine jewellery."
    },
    {
      image: "https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&q=80&w=1080&h=1920",
      title: "Handcrafted Luxury",
      subtitle: "Each piece tells a unique story of craftsmanship."
    },
    {
      image: "https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&q=80&w=1080&h=1920",
      title: "The Golden Standard",
      subtitle: "Pure 22K and 24K gold for the modern connoisseur."
    }
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroSlides.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const categories = ['Gold', 'Platinum', 'Silver', 'Diamond'];
  
  return (
    <div className="pb-24 pt-20">
      {/* Hero Slider Section */}
      <section className="mb-12 relative h-[90vh] md:h-[80vh] overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div 
            key={currentSlide}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 1 }}
            className="absolute inset-0"
          >
            <img 
              src={heroSlides[currentSlide].image} 
              className="w-full h-full object-cover brightness-[0.6]"
              referrerPolicy="no-referrer"
            />
            <div className="absolute inset-0 flex items-center justify-center text-center px-6">
              <div className="max-w-4xl">
                <motion.h1 
                  initial={{ opacity: 0, y: 40 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3, duration: 0.8 }}
                  className="text-5xl md:text-9xl font-serif text-white mb-6 leading-tight"
                >
                  {heroSlides[currentSlide].title}
                </motion.h1>
                <motion.p 
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5, duration: 0.8 }}
                  className="text-lg md:text-2xl font-light tracking-[0.2em] text-white/80 mb-10 uppercase"
                >
                  {heroSlides[currentSlide].subtitle}
                </motion.p>
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.7, duration: 0.8 }}
                  className="flex flex-wrap justify-center gap-6"
                >
                  <Link to="/shop" className="inline-block bg-white text-aura-ink px-12 py-5 rounded-full text-sm font-semibold uppercase tracking-widest hover:bg-aura-gold hover:text-white transition-all duration-500 shadow-2xl">
                    Explore Collection
                  </Link>
                  <Link to="/shop?category=Gifting" className="inline-block border border-white/30 text-white px-12 py-5 rounded-full text-sm font-semibold uppercase tracking-widest hover:bg-white hover:text-aura-ink transition-all duration-500 backdrop-blur-sm">
                    Gift Guide
                  </Link>
                </motion.div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Slider Controls */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 flex gap-4 z-20">
          {heroSlides.map((_, i) => (
            <button 
              key={i}
              onClick={() => setCurrentSlide(i)}
              className={cn(
                "w-12 h-1 transition-all duration-500 rounded-full",
                currentSlide === i ? "bg-white w-20" : "bg-white/30 hover:bg-white/50"
              )}
            />
          ))}
        </div>
        
        <button 
          onClick={() => setCurrentSlide((prev) => (prev - 1 + heroSlides.length) % heroSlides.length)}
          className="absolute left-6 top-1/2 -translate-y-1/2 p-4 rounded-full border border-white/20 text-white hover:bg-white hover:text-aura-ink transition-all hidden md:block z-20"
        >
          <ChevronLeft className="w-6 h-6" />
        </button>
        <button 
          onClick={() => setCurrentSlide((prev) => (prev + 1) % heroSlides.length)}
          className="absolute right-6 top-1/2 -translate-y-1/2 p-4 rounded-full border border-white/20 text-white hover:bg-white hover:text-aura-ink transition-all hidden md:block z-20"
        >
          <ChevronRight className="w-6 h-6" />
        </button>
      </section>

      <div className="px-6">
        {/* Brand Story */}
        <section className="py-24 text-center max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-sm uppercase tracking-[0.4em] text-aura-gold mb-8 font-bold">Our Heritage</h2>
            <p className="text-3xl md:text-5xl font-serif leading-tight mb-12 text-aura-ink/90">
              {settings?.brand_story || 'Crafting memories since 1924. Every piece at Timeless is a testament to our commitment to quality, ethics, and unparalleled craftsmanship.'}
            </p>
            <div className="w-32 h-[1px] bg-aura-gold/30 mx-auto"></div>
          </motion.div>
        </section>

        {/* Categories */}
        <section className="mb-24">
          <div className="flex items-center justify-between mb-12">
            <h2 className="text-4xl font-serif">Shop by Category</h2>
            <Link to="/shop" className="text-xs uppercase tracking-[0.2em] text-aura-gold font-bold flex items-center gap-2 hover:text-aura-ink transition-colors">
              View All <ChevronRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            {categories.map((cat, i) => (
              <motion.div
                key={cat}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1 }}
              >
                <Link 
                  to={`/shop?category=${cat}`}
                  className="relative aspect-[3/4] rounded-[2rem] overflow-hidden group block"
                >
                  <img 
                    src={`https://images.unsplash.com/photo-1573408301185-9146fe634ad0?auto=format&fit=crop&q=80&w=600&h=800&seed=${cat}`} 
                    className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-110"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-aura-ink/80 via-transparent to-transparent opacity-60 group-hover:opacity-80 transition-opacity" />
                  <div className="absolute bottom-8 left-8">
                    <h3 className="text-white text-2xl font-serif mb-2">{cat}</h3>
                    <span className="text-white/60 text-[10px] uppercase tracking-widest font-bold group-hover:text-aura-gold transition-colors">Explore Collection</span>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Featured Products */}
        <section className="mb-24">
          <h2 className="text-4xl font-serif mb-12">New Arrivals</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6 md:gap-10">
            {products.slice(0, 4).map(product => (
              <ProductCard 
                key={product.id} 
                product={product} 
                onAddToCart={addToCart}
                onToggleWishlist={toggleWishlist}
                isWishlisted={wishlist.includes(product.id)}
              />
            ))}
          </div>
        </section>

        {/* Gifting Section - Redesigned */}
        <section className="mb-24 bg-aura-ink text-white rounded-[4rem] p-12 md:p-24 overflow-hidden relative">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center relative z-10">
            <div>
              <h2 className="text-sm uppercase tracking-[0.4em] text-aura-gold mb-8 font-bold">The Art of Gifting</h2>
              <h3 className="text-5xl md:text-7xl font-serif mb-10 leading-tight">{settings?.gifting_title || 'Make Every Moment Unforgettable'}</h3>
              <p className="text-white/60 mb-12 text-xl font-light leading-relaxed">
                {settings?.gifting_subtitle || 'From anniversaries to "just because," find the perfect expression of love in our curated gift sets.'}
              </p>
              <Link to="/shop?category=Gifting" className="inline-flex bg-aura-gold text-white px-12 py-5 rounded-full text-sm font-semibold uppercase tracking-widest hover:bg-white hover:text-aura-ink transition-all duration-500 shadow-xl">
                Shop Gift Guide
              </Link>
            </div>
            
            <div className="grid grid-cols-2 gap-6">
              {products.filter(p => p.category === 'Gifting').slice(0, 4).map((product, i) => (
                <motion.div 
                  key={product.id} 
                  initial={{ opacity: 0, scale: 0.9 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ delay: i * 0.1 }}
                  className="bg-white/5 p-4 rounded-3xl backdrop-blur-xl border border-white/10 group hover:bg-white/10 transition-colors"
                >
                  <div className="aspect-square overflow-hidden rounded-2xl mb-4">
                    <img src={product.image} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                  </div>
                  <p className="text-[10px] uppercase tracking-widest font-bold text-aura-gold mb-2">{product.subcategory}</p>
                  <h4 className="text-sm font-serif truncate mb-2">{product.name}</h4>
                  <p className="text-sm font-medium opacity-80">{formatPrice(product.price)}</p>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="absolute right-0 top-0 bottom-0 w-1/2 hidden lg:block pointer-events-none">
            <div className="absolute inset-0 bg-gradient-to-l from-aura-ink via-aura-ink/50 to-transparent z-10" />
            <img 
              src="https://images.unsplash.com/photo-1549439602-43ebca2327af?auto=format&fit=crop&q=80&w=1080&h=1920" 
              className="w-full h-full object-cover opacity-30"
              referrerPolicy="no-referrer"
            />
          </div>
        </section>

        {/* Newsletter */}
        <section className="py-24 border-t border-aura-ink/5 text-center">
          <h2 className="text-4xl font-serif mb-6">Join the Inner Circle</h2>
          <p className="text-aura-ink/60 mb-12 max-w-xl mx-auto text-lg font-light">Subscribe to receive exclusive offers, early access to new collections, and style inspiration.</p>
          <div className="flex flex-col md:flex-row max-w-lg mx-auto gap-4">
            <input type="email" placeholder="Your email address" className="flex-1 bg-white border border-aura-ink/10 rounded-2xl px-6 py-4 outline-none focus:border-aura-gold transition-colors" />
            <button className="bg-aura-ink text-white px-12 py-4 rounded-2xl text-xs uppercase tracking-widest font-bold hover:bg-aura-gold transition-colors shadow-lg">Join Now</button>
          </div>
        </section>
      </div>
    </div>
  );
};

const Shop = () => {
  const { products, addToCart, toggleWishlist, wishlist } = useStore();
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const categoryFilter = queryParams.get('category');
  const subcategoryFilter = queryParams.get('subcategory');

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      if (categoryFilter && p.category !== categoryFilter) return false;
      if (subcategoryFilter && p.subcategory !== subcategoryFilter) return false;
      return true;
    });
  }, [products, categoryFilter, subcategoryFilter]);

  return (
    <div className="pb-24 pt-24 px-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-4xl font-serif mb-2">Our Collection</h1>
          <p className="text-aura-ink/60 tracking-wide">
            {categoryFilter ? `Showing ${categoryFilter} jewellery` : 'All exquisite pieces'}
          </p>
        </div>
        <div className="flex gap-4 overflow-x-auto pb-2 scrollbar-hide">
          {['All', 'Gold', 'Platinum', 'Silver', 'Diamond', 'Gifting'].map(cat => (
            <Link 
              key={cat}
              to={cat === 'All' ? '/shop' : `/shop?category=${cat}`}
              className={cn(
                "px-6 py-2 rounded-full border text-xs uppercase tracking-widest transition-all whitespace-nowrap",
                (cat === 'All' && !categoryFilter) || categoryFilter === cat
                  ? "bg-aura-ink text-white border-aura-ink"
                  : "border-aura-ink/10 hover:border-aura-gold"
              )}
            >
              {cat}
            </Link>
          ))}
        </div>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-6 scrollbar-hide mb-8">
        {['All', 'Earring', 'Pendants', 'Gold Coin', 'Chain', 'Bracelet', 'Bangles', 'Nosepin', 'Finger Ring'].map(sub => (
          <Link 
            key={sub}
            to={sub === 'All' 
              ? (categoryFilter ? `/shop?category=${categoryFilter}` : '/shop') 
              : (categoryFilter ? `/shop?category=${categoryFilter}&subcategory=${sub}` : `/shop?subcategory=${sub}`)
            }
            className={cn(
              "px-4 py-1.5 rounded-full border text-[10px] uppercase tracking-widest transition-all whitespace-nowrap",
              (sub === 'All' && !subcategoryFilter) || subcategoryFilter === sub
                ? "bg-aura-gold text-white border-aura-gold"
                : "border-aura-ink/5 hover:border-aura-gold/30"
            )}
          >
            {sub}
          </Link>
        ))}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 md:gap-8">
        {filteredProducts.map(product => (
          <ProductCard 
            key={product.id} 
            product={product} 
            onAddToCart={addToCart}
            onToggleWishlist={toggleWishlist}
            isWishlisted={wishlist.includes(product.id)}
          />
        ))}
      </div>
    </div>
  );
};

const Cart = () => {
  const { cart, products, updateCartQuantity, removeFromCart, user } = useStore();
  const navigate = useNavigate();
  const [showCheckout, setShowCheckout] = useState(false);
  const [shipping, setShipping] = useState({
    name: user?.name || '',
    address: '',
    city: '',
    pincode: '',
    phone: user?.phone || '',
    paymentMethod: 'COD'
  });

  const cartItems = useMemo(() => {
    return Object.entries(cart).map(([id, quantity]) => {
      const product = products.find(p => p.id === id);
      return product ? { ...product, quantity } : null;
    }).filter(Boolean) as CartItem[];
  }, [cart, products]);

  const total = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const handleCheckout = async () => {
    if (!user) {
      navigate('/profile');
      return;
    }

    if (!shipping.name || !shipping.address || !shipping.city || !shipping.pincode || !shipping.phone) {
      alert('Please fill in all mandatory fields: Name, Address, City, Pincode, and Mobile Number.');
      return;
    }

    if (!validateMobile(shipping.phone)) {
      alert('Please enter a valid 10-digit mobile number.');
      return;
    }

    // Simulated Payment Gateway Flow
    if (isProcessingPayment) return;
    setIsProcessingPayment(true);
    try {
      // Simulate API call to payment gateway
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Simulate a random failure for demonstration (e.g., 10% chance)
      if (Math.random() < 0.1) {
        throw new Error('Payment failed. Please check your card details or try again later.');
      }

      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          items: cartItems.map(item => ({ productId: item.id, quantity: item.quantity, price: item.price })),
          total,
          shipping
        })
      });

      if (res.ok) {
        alert('Payment Successful! Your order has been placed.');
        // In a real app, we would clear the cart state here
        // For this demo, we'll just navigate
        navigate('/profile');
      } else {
        throw new Error('Failed to save order. Please contact support.');
      }
    } catch (error: any) {
      alert(error.message || 'Payment processing failed. Please try again.');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  return (
    <div className="pb-24 pt-24 px-6 max-w-4xl mx-auto">
      <h1 className="text-4xl font-serif mb-12">{showCheckout ? 'Checkout' : 'Your Shopping Bag'}</h1>
      
      {cartItems.length === 0 ? (
        <div className="text-center py-20">
          <ShoppingBag className="w-16 h-16 mx-auto mb-6 text-aura-ink/20" />
          <p className="text-aura-ink/60 mb-8">Your bag is empty.</p>
          <Link to="/shop" className="bg-aura-ink text-white px-10 py-4 rounded-full text-sm font-medium uppercase tracking-widest">
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
          <div className="space-y-8">
            {cartItems.map(item => (
              <div key={item.id} className="flex gap-6 items-center border-b border-aura-ink/5 pb-8">
                <div className="w-24 h-32 rounded-xl overflow-hidden bg-white">
                  <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1">
                  <h3 className="font-serif text-xl mb-1">{item.name}</h3>
                  <p className="text-aura-ink/60 text-xs uppercase tracking-widest mb-4">{item.category}</p>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center border border-aura-ink/10 rounded-lg">
                      <button onClick={() => updateCartQuantity(item.id, item.quantity - 1)} className="p-2 hover:text-aura-gold"><Minus className="w-4 h-4" /></button>
                      <span className="w-8 text-center text-sm">{item.quantity}</span>
                      <button onClick={() => updateCartQuantity(item.id, item.quantity + 1)} className="p-2 hover:text-aura-gold"><Plus className="w-4 h-4" /></button>
                    </div>
                    <button onClick={() => removeFromCart(item.id)} className="text-aura-ink/40 hover:text-red-500"><Trash2 className="w-5 h-5" /></button>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium">{formatPrice(item.price * item.quantity)}</p>
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-8">
            {showCheckout ? (
              <div className="bg-white p-8 rounded-3xl border border-aura-ink/5 space-y-6">
                <h2 className="text-2xl font-serif">Shipping Details</h2>
                <div className="space-y-4">
                  <input 
                    type="text" placeholder="Full Name *" 
                    required
                    className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                    value={shipping.name} onChange={e => setShipping({...shipping, name: e.target.value})}
                  />
                  <input 
                    type="text" placeholder="Address *" 
                    required
                    className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                    value={shipping.address} onChange={e => setShipping({...shipping, address: e.target.value})}
                  />
                  <div className="grid grid-cols-2 gap-4">
                    <input 
                      type="text" placeholder="City *" 
                      required
                      className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                      value={shipping.city} onChange={e => setShipping({...shipping, city: e.target.value})}
                    />
                    <input 
                      type="text" placeholder="Pincode *" 
                      required
                      className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                      value={shipping.pincode} onChange={e => setShipping({...shipping, pincode: e.target.value})}
                    />
                  </div>
                  <input 
                    type="tel" placeholder="Mobile Number *" 
                    required
                    className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                    value={shipping.phone} onChange={e => setShipping({...shipping, phone: e.target.value})}
                  />
                </div>
                <div className="pt-6 border-t border-aura-ink/5">
                  <div className="flex justify-between text-xl font-serif mb-6">
                    <span>Total</span>
                    <span>{formatPrice(total)}</span>
                  </div>
                  <button 
                    onClick={handleCheckout}
                    disabled={isProcessingPayment}
                    className="w-full bg-aura-ink text-white py-5 rounded-2xl text-sm font-medium uppercase tracking-widest hover:bg-aura-gold transition-colors disabled:opacity-50 flex items-center justify-center gap-3"
                  >
                    {isProcessingPayment ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                        Processing Payment...
                      </>
                    ) : (
                      'Proceed to Payment'
                    )}
                  </button>
                  <button 
                    onClick={() => setShowCheckout(false)}
                    className="w-full text-aura-ink/40 text-xs uppercase tracking-widest mt-4 hover:text-aura-ink"
                  >
                    Back to Bag
                  </button>
                </div>
              </div>
            ) : (
              <div className="bg-white p-8 rounded-3xl border border-aura-ink/5">
                <div className="flex justify-between text-xl font-serif mb-8">
                  <span>Subtotal</span>
                  <span>{formatPrice(total)}</span>
                </div>
                <button 
                  onClick={() => setShowCheckout(true)}
                  className="w-full bg-aura-ink text-white py-5 rounded-2xl text-sm font-medium uppercase tracking-widest hover:bg-aura-gold transition-colors"
                >
                  Checkout Now
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const HelpSupport = () => {
  return (
    <div className="pb-24 pt-24 px-6 max-w-4xl mx-auto">
      <div className="text-center mb-16">
        <h1 className="text-5xl font-serif mb-4">Help & Support</h1>
        <p className="text-aura-ink/60">We're here to assist you with any questions or concerns.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
        <div className="bg-white p-8 rounded-3xl border border-aura-ink/5 text-center">
          <Phone className="w-10 h-10 mx-auto mb-4 text-aura-gold" />
          <h3 className="font-serif text-xl mb-2">Call Us</h3>
          <p className="text-sm text-aura-ink/60">+91 1800 123 4567</p>
          <p className="text-[10px] uppercase tracking-widest mt-2">Mon - Sat, 10am - 7pm</p>
        </div>
        <div className="bg-white p-8 rounded-3xl border border-aura-ink/5 text-center">
          <Mail className="w-10 h-10 mx-auto mb-4 text-aura-gold" />
          <h3 className="font-serif text-xl mb-2">Email Us</h3>
          <p className="text-sm text-aura-ink/60">support@timeless.com</p>
          <p className="text-[10px] uppercase tracking-widest mt-2">Response within 24h</p>
        </div>
        <div className="bg-white p-8 rounded-3xl border border-aura-ink/5 text-center">
          <MessageSquare className="w-10 h-10 mx-auto mb-4 text-aura-gold" />
          <h3 className="font-serif text-xl mb-2">Live Chat</h3>
          <p className="text-sm text-aura-ink/60">Available on website</p>
          <p className="text-[10px] uppercase tracking-widest mt-2">Instant assistance</p>
        </div>
      </div>

      <div className="space-y-8">
        <h2 className="text-3xl font-serif mb-8">Frequently Asked Questions</h2>
        {[
          { q: "How can I track my order?", a: "You can track your order in the 'Orders' section of your profile page. We also send tracking details via email once your order is shipped." },
          { q: "What is your return policy?", a: "We offer a 15-day return policy for all unworn jewellery in its original packaging. Please contact support to initiate a return." },
          { q: "Do you offer international shipping?", a: "Yes, we ship to over 50 countries worldwide. Shipping costs and delivery times vary by location." },
          { q: "Is my payment secure?", a: "Absolutely. We use industry-standard encryption and secure payment gateways to ensure your data is protected." }
        ].map((faq, i) => (
          <div key={i} className="bg-white p-8 rounded-3xl border border-aura-ink/5">
            <h3 className="font-serif text-xl mb-4 flex items-center gap-3">
              <Info className="w-5 h-5 text-aura-gold" />
              {faq.q}
            </h3>
            <p className="text-aura-ink/60 leading-relaxed">{faq.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
};

const NotificationCenter = () => {
  const { notifications, markNotificationAsRead } = useStore();
  const [isOpen, setIsOpen] = useState(false);

  const unreadCount = notifications.filter(n => !n.is_read).length;

  return (
    <div className="relative">
      <button onClick={() => setIsOpen(!isOpen)} className="relative p-2 hover:bg-aura-gold/10 rounded-full transition-colors">
        <Bell className="w-6 h-6" />
        {unreadCount > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-[8px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
            {unreadCount}
          </span>
        )}
      </button>

      <AnimatePresence>
        {isOpen && (
          <>
            <div className="fixed inset-0 z-[90]" onClick={() => setIsOpen(false)} />
            <motion.div 
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 mt-4 w-80 bg-white rounded-3xl shadow-2xl border border-aura-ink/5 z-[100] overflow-hidden"
            >
              <div className="p-6 border-b border-aura-ink/5 flex justify-between items-center">
                <h3 className="font-serif text-lg">Notifications</h3>
                <span className="text-[10px] uppercase tracking-widest font-bold text-aura-gold">{unreadCount} New</span>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="p-12 text-center">
                    <Bell className="w-8 h-8 mx-auto mb-4 text-aura-ink/10" />
                    <p className="text-xs text-aura-ink/40">No notifications yet.</p>
                  </div>
                ) : (
                  notifications.map(notif => (
                    <div 
                      key={notif.id} 
                      className={cn(
                        "p-6 border-b border-aura-ink/5 hover:bg-aura-paper transition-colors cursor-pointer",
                        !notif.is_read && "bg-aura-gold/5"
                      )}
                      onClick={() => markNotificationAsRead(notif.id)}
                    >
                      <div className="flex gap-4">
                        {notif.image && <img src={notif.image} className="w-12 h-12 rounded-lg object-cover" />}
                        <div className="flex-1">
                          <h4 className="text-sm font-semibold mb-1">{notif.title}</h4>
                          <p className="text-xs text-aura-ink/60 leading-relaxed">{notif.message}</p>
                          <p className="text-[8px] uppercase tracking-widest mt-2 text-aura-ink/40">
                            {new Date(notif.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
};

const Profile = () => {
  const { user, login, logout, updateUser } = useStore();
  const [orders, setOrders] = useState<any[]>([]);
  const [isLogin, setIsLogin] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [formData, setFormData] = useState({ email: '', name: '', phone: '', address: '', city: '', pincode: '' });
  const [editFormData, setEditFormData] = useState({ name: '', phone: '', address: '', city: '', pincode: '' });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetch('/api/orders').then(res => res.json()).then(data => {
        setOrders(data.filter((o: any) => o.user_id === user.id));
      });
      setEditFormData({
        name: user.name || '',
        phone: user.phone || '',
        address: user.address || '',
        city: user.city || '',
        pincode: user.pincode || ''
      });
    }
  }, [user]);

  const handleGoogleLogin = async () => {
    try {
      setLoading(true);
      const firebaseUser = await signInWithGoogle();
      if (firebaseUser) {
        await login({
          id: 'google_' + firebaseUser.uid,
          email: firebaseUser.email || '',
          name: firebaseUser.displayName || 'User',
          phone: firebaseUser.phoneNumber || null
        });
      }
    } catch (error) {
      console.error("Firebase Login Error", error);
      alert("Failed to login with Google. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateProfile = async () => {
    await updateUser(editFormData);
    setIsEditing(false);
    alert('Profile updated successfully!');
  };

  if (!user) {
    return (
      <div className="pb-24 pt-24 px-6 max-w-md mx-auto">
        <div className="text-center mb-12">
          <h1 className="text-4xl font-serif mb-4">Welcome to Timeless</h1>
          <p className="text-aura-ink/60">Join our exclusive circle of luxury.</p>
        </div>
        
        <div className="space-y-6">
          {!isFirebaseConfigured && (
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 mb-6">
              <div className="flex gap-3">
                <Info className="w-5 h-5 text-blue-600 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-blue-800 uppercase tracking-widest mb-1">Demo Mode Active</p>
                  <p className="text-xs text-blue-700 leading-relaxed">
                    Firebase is not configured. You can use the "Demo Mode" login to explore the app. To enable real Google Login, add your API keys to the environment variables.
                  </p>
                </div>
              </div>
            </div>
          )}

          {isFirebaseConfigured && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6">
              <div className="flex gap-3">
                <Bell className="w-5 h-5 text-amber-600 shrink-0" />
                <div>
                  <p className="text-xs font-bold text-amber-800 uppercase tracking-widest mb-1">Domain Authorization Required</p>
                  <p className="text-xs text-amber-700 leading-relaxed mb-3">
                    If you see an "Unauthorized Domain" error, you must add this URL to your Firebase Console:
                  </p>
                  <code className="block bg-white/50 p-2 rounded border border-amber-200 text-[10px] font-mono break-all mb-3">
                    {window.location.hostname}
                  </code>
                  <p className="text-[10px] text-amber-600 font-medium">
                    Firebase Console &gt; Auth &gt; Settings &gt; Authorized Domains
                  </p>
                </div>
              </div>
            </div>
          )}
          <div className="grid grid-cols-1 gap-4">
            <button 
              onClick={handleGoogleLogin}
              disabled={loading}
              className="w-full bg-white border border-aura-ink/10 rounded-xl px-4 py-4 flex items-center justify-center gap-3 hover:bg-aura-paper transition-colors shadow-sm disabled:opacity-50"
            >
              <img src="https://www.google.com/favicon.ico" className="w-5 h-5" alt="Google" />
              <span className="text-sm font-semibold">
                {loading ? 'Connecting...' : !isFirebaseConfigured ? 'Login with Google (Demo Mode)' : 'Login with Google'}
              </span>
            </button>
            <div className="relative flex items-center justify-center py-2">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-aura-ink/5"></div></div>
              <span className="relative bg-aura-paper px-4 text-[10px] uppercase tracking-widest text-aura-ink/40 font-bold">or use mobile</span>
            </div>
          </div>

          <div className="space-y-4">
            {!isLogin && (
              <div>
                <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Full Name</label>
                <input 
                  type="text" 
                  className="w-full bg-white border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                  value={formData.name}
                  onChange={e => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Enter your name"
                />
              </div>
            )}
            <div>
              <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Mobile Number</label>
              <input 
                type="tel" 
                className="w-full bg-white border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                value={formData.phone}
                onChange={e => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+91 00000 00000"
              />
            </div>
            <button 
              onClick={() => {
                if (!validateMobile(formData.phone)) {
                  alert('Please enter a valid 10-digit mobile number starting with 6-9.');
                  return;
                }
                if (!isLogin && !formData.name) {
                  alert('Please enter your full name.');
                  return;
                }
                const email = formData.phone + '@timeless.com';
                login({ 
                  id: 'u_' + Math.random().toString(36).substr(2, 9), 
                  ...formData, 
                  email,
                  role: email.includes('sportseracares') ? 'admin' : 'user'
                });
              }}
              className="w-full bg-aura-ink text-white py-4 rounded-xl text-sm font-semibold uppercase tracking-widest hover:bg-aura-gold transition-colors shadow-lg"
            >
              {isLogin ? 'Sign In with Mobile' : 'Create Account'}
            </button>
            <button 
              onClick={() => setIsLogin(!isLogin)}
              className="w-full text-aura-ink/60 text-[10px] uppercase tracking-widest font-bold hover:text-aura-gold"
            >
              {isLogin ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-24 pt-24 px-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-start mb-12">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-4xl font-serif">Hello, {user.name}</h1>
            {user.role === 'admin' && (
              <span className="bg-aura-gold/10 text-aura-gold text-[10px] uppercase tracking-widest font-bold px-2 py-1 rounded-md border border-aura-gold/20">
                Admin
              </span>
            )}
          </div>
          <p className="text-aura-ink/60">{user.email}</p>
          <div className="flex flex-wrap gap-4 mt-6">
            <button 
              onClick={() => setIsEditing(!isEditing)}
              className="inline-flex items-center gap-2 border border-aura-ink/10 px-6 py-2 rounded-xl text-xs uppercase tracking-widest font-bold hover:bg-white transition-colors"
            >
              <UserIcon className="w-4 h-4" />
              {isEditing ? 'Cancel Editing' : 'Edit Profile'}
            </button>
            {user.role === 'admin' && (
              <Link 
                to="/admin" 
                className="inline-flex items-center gap-2 bg-aura-gold text-white px-6 py-2 rounded-xl text-xs uppercase tracking-widest font-bold hover:bg-aura-ink transition-colors"
              >
                <LayoutDashboard className="w-4 h-4" />
                Admin Dashboard
              </Link>
            )}
          </div>
        </div>
        <button onClick={logout} className="p-2 text-aura-ink/40 hover:text-red-500"><LogOut className="w-6 h-6" /></button>
      </div>

      <AnimatePresence mode="wait">
        {isEditing ? (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-white p-8 rounded-3xl border border-aura-ink/5 mb-12"
          >
            <h2 className="text-2xl font-serif mb-8">Edit Your Details</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Full Name</label>
                  <input 
                    type="text" 
                    className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                    value={editFormData.name}
                    onChange={e => setEditFormData({ ...editFormData, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Mobile Number</label>
                  <input 
                    type="tel" 
                    className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                    value={editFormData.phone}
                    onChange={e => setEditFormData({ ...editFormData, phone: e.target.value })}
                  />
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Address</label>
                  <input 
                    type="text" 
                    className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                    value={editFormData.address}
                    onChange={e => setEditFormData({ ...editFormData, address: e.target.value })}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">City</label>
                    <input 
                      type="text" 
                      className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                      value={editFormData.city}
                      onChange={e => setEditFormData({ ...editFormData, city: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Pincode</label>
                    <input 
                      type="text" 
                      className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                      value={editFormData.pincode}
                      onChange={e => setEditFormData({ ...editFormData, pincode: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>
            <button 
              onClick={handleUpdateProfile}
              className="mt-8 bg-aura-ink text-white px-10 py-4 rounded-xl text-sm font-semibold uppercase tracking-widest hover:bg-aura-gold transition-colors"
            >
              Save Changes
            </button>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <section>
              <h2 className="text-2xl font-serif mb-6">Recent Orders</h2>
              {orders.length === 0 ? (
                <p className="text-aura-ink/40 italic">No orders yet.</p>
              ) : (
                <div className="space-y-4">
                  {orders.map(order => (
                    <div key={order.id} className="bg-white p-6 rounded-2xl border border-aura-ink/5">
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <p className="text-[10px] uppercase tracking-widest font-bold text-aura-gold mb-1">Order #{order.id.slice(-6)}</p>
                          <p className="text-xs text-aura-ink/40">{new Date(order.created_at).toLocaleDateString()}</p>
                        </div>
                        <span className="text-[10px] uppercase tracking-widest font-bold px-3 py-1 bg-aura-paper rounded-full">{order.status}</span>
                      </div>
                      <p className="text-lg font-serif mb-4">{formatPrice(order.total)}</p>
                      <div className="text-[10px] text-aura-ink/60 leading-relaxed">
                        <p className="font-bold uppercase mb-1">Shipping to:</p>
                        <p>{order.shipping_address}, {order.shipping_city} - {order.shipping_pincode}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section>
              <h2 className="text-2xl font-serif mb-6">Account Details</h2>
              <div className="bg-white p-8 rounded-3xl border border-aura-ink/5 space-y-6">
                <div>
                  <p className="text-[10px] uppercase tracking-widest font-bold text-aura-gold mb-1">Mobile</p>
                  <p className="text-sm">{user.phone || 'Not provided'}</p>
                </div>
                <div>
                  <p className="text-[10px] uppercase tracking-widest font-bold text-aura-gold mb-1">Address</p>
                  <p className="text-sm leading-relaxed">
                    {user.address ? (
                      <>
                        {user.address}<br />
                        {user.city} - {user.pincode}
                      </>
                    ) : 'No address saved.'}
                  </p>
                </div>
              </div>
            </section>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Wishlist = () => {
  const { wishlist, products, toggleWishlist, addToCart } = useStore();
  
  const wishlistedProducts = useMemo(() => {
    return products.filter(p => wishlist.includes(p.id));
  }, [wishlist, products]);

  return (
    <div className="pb-24 pt-24 px-6">
      <h1 className="text-4xl font-serif mb-12">Your Wishlist</h1>
      {wishlistedProducts.length === 0 ? (
        <div className="text-center py-20">
          <Heart className="w-16 h-16 mx-auto mb-6 text-aura-ink/20" />
          <p className="text-aura-ink/60">Your wishlist is empty.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-8">
          {wishlistedProducts.map(product => (
            <ProductCard 
              key={product.id} 
              product={product} 
              onAddToCart={addToCart}
              onToggleWishlist={toggleWishlist}
              isWishlisted={true}
            />
          ))}
        </div>
      )}
    </div>
  );
};

const Admin = () => {
  const { user, products, refreshProducts, settings, refreshSettings } = useStore();
  const [activeTab, setActiveTab] = useState<'overview' | 'orders' | 'products' | 'users' | 'settings' | 'activity' | 'notifications' | 'reviews'>('overview');
  const [allOrders, setAllOrders] = useState<any[]>([]);
  const [allUsers, setAllUsers] = useState<any[]>([]);
  const [activities, setActivities] = useState<any[]>([]);
  const [allReviews, setAllReviews] = useState<Review[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [cmsSettings, setCmsSettings] = useState<any>(settings || {});
  const [userFilter, setUserFilter] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [notifData, setNotifData] = useState({ title: '', message: '', image: '', targetUserId: '' });
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, callback: (url: string) => void) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const formData = new FormData();
    formData.append('image', file);

    setIsUploading(true);
    try {
      const res = await fetch('/api/upload', {
        method: 'POST',
        body: formData
      });
      const data = await res.json();
      if (data.success) {
        callback(data.imageUrl);
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert("Failed to upload image.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSendNotification = async () => {
    if (!notifData.title || !notifData.message) return;
    const res = await fetch('/api/notifications', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(notifData)
    });
    if (res.ok) {
      alert('Notification sent successfully!');
      setNotifData({ title: '', message: '', image: '', targetUserId: '' });
    }
  };

  const handleUpdateUserRole = async (userId: string, newRole: string) => {
    await fetch(`/api/users/${userId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: newRole })
    });
    fetchData();
  };

  const fetchData = async () => {
    if (user?.role !== 'admin') return;
    setIsLoading(true);
    try {
      const [ordersRes, usersRes, activityRes, statsRes, reviewsRes] = await Promise.all([
        fetch('/api/orders'),
        fetch('/api/users'),
        fetch('/api/activity'),
        fetch('/api/admin/stats'),
        fetch('/api/admin/reviews')
      ]);
      
      const [orders, users, activity, statsData, reviews] = await Promise.all([
        ordersRes.json(),
        usersRes.json(),
        activityRes.json(),
        statsRes.json(),
        reviewsRes.json()
      ]);
 
      setAllOrders(orders);
      setAllUsers(users);
      setActivities(activity);
      setStats(statsData);
      setAllReviews(reviews);
    } catch (error) {
      console.error("Error fetching admin data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [user, activeTab]);

  useEffect(() => {
    if (settings) setCmsSettings(settings);
  }, [settings]);

  if (user?.role !== 'admin') {
    return (
      <div className="pt-40 text-center">
        <X className="w-16 h-16 mx-auto mb-6 text-red-500/20" />
        <h2 className="text-2xl font-serif mb-2">Access Denied</h2>
        <p className="text-aura-ink/60 mb-8">You do not have permission to view this page.</p>
        <Link to="/profile" className="text-aura-gold underline">Return to Profile</Link>
      </div>
    );
  }

  const handleUpdateOrderStatus = async (orderId: string, status: string) => {
    await fetch(`/api/orders/${orderId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    fetch('/api/orders').then(res => res.json()).then(setAllOrders);
  };

  const handleUpdateReviewStatus = async (reviewId: string, status: string) => {
    await fetch(`/api/reviews/${reviewId}/status`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    });
    fetchData();
  };

  const handleSaveProduct = async () => {
    if (!editingProduct) return;
    const method = editingProduct.id ? 'PUT' : 'POST';
    const url = editingProduct.id ? `/api/products/${editingProduct.id}` : '/api/products';
    
    const payload = editingProduct.id ? editingProduct : { ...editingProduct, id: 'p_' + Math.random().toString(36).substr(2, 9) };

    await fetch(url, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    setEditingProduct(null);
    refreshProducts();
  };

  const handleSaveSettings = async () => {
    await fetch('/api/settings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cmsSettings)
    });
    refreshSettings();
    alert('Settings updated!');
  };

  const handleDeleteProduct = async (id: string) => {
    if (!confirm('Are you sure you want to delete this product?')) return;
    await fetch(`/api/products/${id}`, { method: 'DELETE' });
    refreshProducts();
  };

  return (
    <div className="pb-24 pt-24 px-6 max-w-6xl mx-auto">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
        <h1 className="text-4xl font-serif">Admin Dashboard</h1>
        <div className="flex items-center gap-4">
          <button 
            onClick={fetchData} 
            disabled={isLoading}
            className="p-2 hover:bg-aura-gold/10 rounded-full transition-colors disabled:opacity-50"
          >
            <Package className={cn("w-5 h-5 text-aura-gold", isLoading && "animate-spin")} />
          </button>
          <div className="flex gap-2 glass p-1 rounded-xl overflow-x-auto">
            {[
              { id: 'overview', icon: LayoutDashboard, label: 'Overview' },
              { id: 'orders', icon: Package, label: 'Orders' },
              { id: 'products', icon: ShoppingBag, label: 'Products' },
              { id: 'users', icon: Users, label: 'Users' },
              { id: 'activity', icon: HomeIcon, label: 'Activity' },
              { id: 'notifications', icon: Bell, label: 'Notifications' },
              { id: 'reviews', icon: MessageSquare, label: 'Reviews' },
              { id: 'settings', icon: SettingsIcon, label: 'CMS' },
            ].map(tab => (
              <button 
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  if (tab.id !== 'activity') setUserFilter(null);
                }}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-lg text-xs uppercase tracking-widest font-medium transition-all whitespace-nowrap",
                  activeTab === tab.id ? "bg-aura-ink text-white" : "text-aura-ink/60 hover:text-aura-ink"
                )}
              >
                <tab.icon className="w-4 h-4" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>
      <p className="text-aura-ink/40 text-sm mb-12">Welcome back, {user?.name}. Manage your store's orders, products, and content here.</p>

      <AnimatePresence mode="wait">
        {activeTab === 'notifications' && (
          <motion.div 
            key="notifications"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="space-y-8"
          >
            <div className="bg-white p-8 rounded-3xl border border-aura-ink/5">
              <h2 className="text-2xl font-serif mb-8">Send Push Notification</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Title</label>
                    <input 
                      type="text" 
                      className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                      value={notifData.title}
                      onChange={e => setNotifData({ ...notifData, title: e.target.value })}
                      placeholder="Special Offer!"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Message</label>
                    <textarea 
                      className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold h-32"
                      value={notifData.message}
                      onChange={e => setNotifData({ ...notifData, message: e.target.value })}
                      placeholder="Get 20% off on all diamond rings today."
                    />
                  </div>
                </div>
                <div className="space-y-6">
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Image URL (Optional)</label>
                    <div className="flex gap-4">
                      <input 
                        type="text" 
                        className="flex-1 bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                        value={notifData.image}
                        onChange={e => setNotifData({ ...notifData, image: e.target.value })}
                      />
                      <label className="bg-aura-gold text-white p-3 rounded-xl cursor-pointer hover:bg-aura-ink transition-colors">
                        <Upload className="w-5 h-5" />
                        <input type="file" className="hidden" onChange={e => handleFileUpload(e, (url) => setNotifData({ ...notifData, image: url }))} />
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Target User ID (Optional - Leave blank for all)</label>
                    <input 
                      type="text" 
                      className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                      value={notifData.targetUserId}
                      onChange={e => setNotifData({ ...notifData, targetUserId: e.target.value })}
                      placeholder="e.g. google_12345"
                    />
                  </div>
                  <button 
                    onClick={handleSendNotification}
                    className="w-full bg-aura-ink text-white py-4 rounded-xl text-sm font-medium uppercase tracking-widest hover:bg-aura-gold transition-colors shadow-lg"
                  >
                    Send Notification
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
        {activeTab === 'reviews' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="bg-white rounded-2xl border border-aura-ink/5 overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-aura-paper border-b border-aura-ink/5">
                  <tr>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Product</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">User</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Rating</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Comment</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Status</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-aura-ink/5">
                  {allReviews.map(review => (
                    <tr key={review.id} className="hover:bg-aura-paper/50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium">{(review as any).product_name}</p>
                        <p className="text-[10px] text-aura-ink/40">ID: {review.product_id}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium">{review.user_name}</p>
                        <p className="text-[10px] text-aura-ink/40">ID: {review.user_id}</p>
                      </td>
                      <td className="px-6 py-4">
                        <StarRating rating={review.rating} size={12} />
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-xs text-aura-ink/70 max-w-xs line-clamp-2">{review.comment}</p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex gap-2">
                          <button 
                            onClick={() => handleUpdateReviewStatus(review.id, 'approved')}
                            className={cn(
                              "px-3 py-1 rounded-full text-[8px] uppercase tracking-widest font-bold transition-colors",
                              review.status === 'approved' ? "bg-emerald-500 text-white" : "bg-aura-paper text-aura-ink/40 hover:bg-emerald-500 hover:text-white"
                            )}
                          >
                            Approve
                          </button>
                          <button 
                            onClick={() => handleUpdateReviewStatus(review.id, 'rejected')}
                            className={cn(
                              "px-3 py-1 rounded-full text-[8px] uppercase tracking-widest font-bold transition-colors",
                              review.status === 'rejected' ? "bg-red-500 text-white" : "bg-aura-paper text-aura-ink/40 hover:bg-red-500 hover:text-white"
                            )}
                          >
                            Reject
                          </button>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-[10px] text-aura-ink/40">{new Date(review.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
        {activeTab === 'overview' && stats && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-12">
              {[
                { label: 'Total Revenue', value: formatPrice(stats.stats.revenue), icon: ShoppingBag },
                { label: 'Total Orders', value: stats.stats.orders, icon: Package },
                { label: 'Total Customers', value: stats.stats.users, icon: Users },
                { label: 'Active Products', value: stats.stats.products, icon: HomeIcon },
              ].map((stat, i) => (
                <div key={i} className="bg-white p-6 rounded-2xl border border-aura-ink/5">
                  <stat.icon className="w-8 h-8 text-aura-gold mb-4" />
                  <p className="text-[10px] uppercase tracking-widest text-aura-ink/40 font-bold mb-1">{stat.label}</p>
                  <p className="text-2xl font-serif">{stat.value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white p-8 rounded-2xl border border-aura-ink/5">
                <h3 className="text-xl font-serif mb-6">Recent Orders</h3>
                <div className="space-y-4">
                  {stats.recentOrders.map((order: any) => (
                    <div key={order.id} className="flex items-center justify-between py-3 border-b border-aura-ink/5 last:border-0">
                      <div>
                        <p className="text-sm font-medium">{order.user_name}</p>
                        <p className="text-[10px] text-aura-ink/40">#{order.id.slice(-6)} • {new Date(order.created_at).toLocaleDateString()}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-medium">{formatPrice(order.total)}</p>
                        <p className="text-[10px] uppercase tracking-widest font-bold text-aura-gold">{order.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="bg-white p-8 rounded-2xl border border-aura-ink/5">
                <h3 className="text-xl font-serif mb-6">Quick Actions</h3>
                <div className="grid grid-cols-2 gap-4">
                  <button onClick={() => setActiveTab('products')} className="p-4 bg-aura-paper rounded-xl text-center hover:bg-aura-gold/10 transition-colors">
                    <Plus className="w-6 h-6 mx-auto mb-2 text-aura-gold" />
                    <span className="text-[10px] uppercase tracking-widest font-bold">Add Product</span>
                  </button>
                  <button onClick={() => setActiveTab('settings')} className="p-4 bg-aura-paper rounded-xl text-center hover:bg-aura-gold/10 transition-colors">
                    <SettingsIcon className="w-6 h-6 mx-auto mb-2 text-aura-gold" />
                    <span className="text-[10px] uppercase tracking-widest font-bold">Edit CMS</span>
                  </button>
                </div>
              </div>
            </div>
          </motion.div>
        )}
        {activeTab === 'orders' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="bg-white rounded-2xl border border-aura-ink/5 overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-aura-paper border-b border-aura-ink/5">
                  <tr>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Order ID</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Customer</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Shipping</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Total</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Status</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-aura-ink/5">
                  {allOrders.map(order => (
                    <tr key={order.id} className="hover:bg-aura-paper/50 transition-colors">
                      <td className="px-6 py-4 font-mono text-xs">#{order.id.slice(-6)}</td>
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium">{order.user_name}</p>
                        <p className="text-[10px] text-aura-ink/40">{order.user_email}</p>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-[10px] font-medium">{order.shipping_name}</p>
                        <p className="text-[10px] text-aura-ink/40 leading-tight">{order.shipping_address}, {order.shipping_city} - {order.shipping_pincode}</p>
                        <p className="text-[10px] text-aura-ink/40">{order.shipping_phone}</p>
                      </td>
                      <td className="px-6 py-4 text-sm font-medium">{formatPrice(order.total)}</td>
                      <td className="px-6 py-4">
                        <select 
                          value={order.status} 
                          onChange={(e) => handleUpdateOrderStatus(order.id, e.target.value)}
                          className="text-[10px] uppercase tracking-widest font-bold text-aura-gold bg-transparent border-none outline-none cursor-pointer"
                        >
                          <option value="pending">Pending</option>
                          <option value="processing">Processing</option>
                          <option value="shipped">Shipped</option>
                          <option value="delivered">Delivered</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 text-[10px] text-aura-ink/40">{new Date(order.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'products' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="flex justify-end mb-6">
              <button 
                onClick={() => setEditingProduct({ name: '', price: 0, category: 'Gold', subcategory: 'Women', description: '', image: '', stock: 10 })}
                className="bg-aura-ink text-white px-6 py-3 rounded-xl text-xs uppercase tracking-widest font-medium flex items-center gap-2"
              >
                <Plus className="w-4 h-4" /> Add Product
              </button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {products.map(p => (
                <div key={p.id} className="bg-white p-4 rounded-2xl border border-aura-ink/5 flex gap-4">
                  <img src={p.image} className="w-20 h-20 object-cover rounded-lg" />
                  <div className="flex-1">
                    <h3 className="font-serif text-lg">{p.name}</h3>
                    <p className="text-xs text-aura-ink/40 mb-2">{p.category} • {p.subcategory}</p>
                    <div className="flex justify-between items-center">
                      <span className="font-medium text-aura-gold">{formatPrice(p.price)}</span>
                      <div className="flex gap-3">
                        <button onClick={() => setEditingProduct(p)} className="text-xs uppercase tracking-widest font-semibold hover:text-aura-gold">Edit</button>
                        <button onClick={() => handleDeleteProduct(p.id)} className="text-xs uppercase tracking-widest font-semibold text-red-500 hover:text-red-700">Delete</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {activeTab === 'users' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="bg-white rounded-2xl border border-aura-ink/5 overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-aura-paper border-b border-aura-ink/5">
                  <tr>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">User</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Role</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Joined</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-aura-ink/5">
                  {allUsers.map(u => (
                    <tr key={u.id}>
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium">{u.name}</p>
                        <p className="text-[10px] text-aura-ink/40">{u.email}</p>
                      </td>
                      <td className="px-6 py-4">
                        <select 
                          className="text-[10px] uppercase tracking-widest font-bold bg-aura-paper border border-aura-ink/10 rounded-lg px-2 py-1 outline-none focus:border-aura-gold"
                          value={u.role}
                          onChange={(e) => handleUpdateUserRole(u.id, e.target.value)}
                        >
                          <option value="user">User</option>
                          <option value="admin">Admin</option>
                          <option value="manager">Manager</option>
                          <option value="support">Support</option>
                        </select>
                      </td>
                      <td className="px-6 py-4 text-[10px] text-aura-ink/40">{new Date(u.created_at).toLocaleDateString()}</td>
                      <td className="px-6 py-4 flex gap-4">
                        <button 
                          onClick={() => {
                            setUserFilter(u.id);
                            setActiveTab('activity');
                          }}
                          className="text-[10px] uppercase tracking-widest font-bold text-aura-gold hover:underline"
                        >
                          View Activity
                        </button>
                        <button 
                          onClick={() => setNotifData({ ...notifData, targetUserId: u.id, title: `Hello ${u.name}!` })}
                          className="text-[10px] uppercase tracking-widest font-bold text-aura-ink hover:underline"
                        >
                          Send Notif
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'activity' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {userFilter && (
              <div className="mb-6 flex items-center justify-between bg-aura-gold/10 p-4 rounded-xl">
                <p className="text-sm font-medium">Showing activity for: <span className="text-aura-gold">{allUsers.find(u => u.id === userFilter)?.name}</span></p>
                <button onClick={() => setUserFilter(null)} className="text-[10px] uppercase tracking-widest font-bold hover:underline">Clear Filter</button>
              </div>
            )}
            <div className="bg-white rounded-2xl border border-aura-ink/5 overflow-hidden">
              <table className="w-full text-left">
                <thead className="bg-aura-paper border-b border-aura-ink/5">
                  <tr>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">User</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Action</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Details</th>
                    <th className="px-6 py-4 text-[10px] uppercase tracking-widest font-semibold">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-aura-ink/5">
                  {activities
                    .filter(act => !userFilter || act.user_id === userFilter)
                    .map(act => (
                    <tr key={act.id}>
                      <td className="px-6 py-4">
                        <p className="text-sm font-medium">{act.user_name}</p>
                        <p className="text-[10px] text-aura-ink/40">{act.user_email}</p>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-[10px] uppercase tracking-widest font-bold text-aura-gold">{act.action}</span>
                      </td>
                      <td className="px-6 py-4 text-xs text-aura-ink/60">{act.details}</td>
                      <td className="px-6 py-4 text-[10px] text-aura-ink/40">{new Date(act.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}

        {activeTab === 'settings' && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              <div className="bg-white p-8 rounded-2xl border border-aura-ink/5 space-y-8">
                <h2 className="text-2xl font-serif">Storefront CMS</h2>
                <div className="bg-aura-paper/50 p-6 rounded-2xl border border-aura-ink/5 mb-8">
                  <h3 className="text-[10px] uppercase tracking-widest font-bold text-aura-gold mb-4">Firebase Configuration Status</h3>
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-3 h-3 rounded-full",
                      isFirebaseConfigured ? "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)]" : "bg-red-500 shadow-[0_0_10px_rgba(239,68,68,0.5)]"
                    )} />
                    <p className="text-xs font-medium">
                      {isFirebaseConfigured ? 'Firebase is correctly configured' : 'Firebase is NOT configured (Demo Mode)'}
                    </p>
                  </div>
                  {!isFirebaseConfigured && (
                    <p className="text-[10px] text-aura-ink/40 mt-3 leading-relaxed">
                      To enable real Google Authentication, please set your Firebase VITE_ environment variables in the Secrets panel.
                    </p>
                  )}
                </div>
                <div className="space-y-6">
                  <div className="space-y-4">
                    <h3 className="text-xs uppercase tracking-widest font-bold text-aura-gold">Hero Section</h3>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Hero Title</label>
                      <input 
                        type="text" 
                        className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                        value={cmsSettings.hero_title || ''}
                        onChange={e => setCmsSettings({ ...cmsSettings, hero_title: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Hero Image URL</label>
                      <div className="flex gap-4">
                        <input 
                          type="text" 
                          className="flex-1 bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                          value={cmsSettings.hero_image || ''}
                          onChange={e => setCmsSettings({ ...cmsSettings, hero_image: e.target.value })}
                        />
                        <label className="bg-aura-gold text-white p-3 rounded-xl cursor-pointer hover:bg-aura-ink transition-colors">
                          <Upload className="w-5 h-5" />
                          <input type="file" className="hidden" onChange={e => handleFileUpload(e, (url) => setCmsSettings({ ...cmsSettings, hero_image: url }))} />
                        </label>
                      </div>
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Hero Subtitle</label>
                      <textarea 
                        className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold h-24"
                        value={cmsSettings.hero_subtitle || ''}
                        onChange={e => setCmsSettings({ ...cmsSettings, hero_subtitle: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="space-y-4 pt-6 border-t border-aura-ink/5">
                    <h3 className="text-xs uppercase tracking-widest font-bold text-aura-gold">Brand Story</h3>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Story Text</label>
                      <textarea 
                        className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold h-24"
                        value={cmsSettings.brand_story || ''}
                        onChange={e => setCmsSettings({ ...cmsSettings, brand_story: e.target.value })}
                      />
                    </div>
                  </div>

                  <div className="space-y-4 pt-6 border-t border-aura-ink/5">
                    <h3 className="text-xs uppercase tracking-widest font-bold text-aura-gold">Gifting Section</h3>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Gifting Title</label>
                      <input 
                        type="text" 
                        className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                        value={cmsSettings.gifting_title || ''}
                        onChange={e => setCmsSettings({ ...cmsSettings, gifting_title: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Gifting Subtitle</label>
                      <textarea 
                        className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold h-24"
                        value={cmsSettings.gifting_subtitle || ''}
                        onChange={e => setCmsSettings({ ...cmsSettings, gifting_subtitle: e.target.value })}
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white p-8 rounded-2xl border border-aura-ink/5 space-y-8">
                <h2 className="text-2xl font-serif">Payment Gateway</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Provider</label>
                    <select 
                      className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                      value={cmsSettings.payment_gateway_provider || 'Stripe'}
                      onChange={e => setCmsSettings({ ...cmsSettings, payment_gateway_provider: e.target.value })}
                    >
                      <option value="Stripe">Stripe</option>
                      <option value="Razorpay">Razorpay</option>
                      <option value="PayPal">PayPal</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">API Key (Public)</label>
                    <input 
                      type="text" 
                      className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                      value={cmsSettings.payment_gateway_key || ''}
                      onChange={e => setCmsSettings({ ...cmsSettings, payment_gateway_key: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Secret Key</label>
                    <input 
                      type="password" 
                      className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                      value={cmsSettings.payment_gateway_secret || ''}
                      onChange={e => setCmsSettings({ ...cmsSettings, payment_gateway_secret: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>
            <div className="mt-8">
              <button 
                onClick={handleSaveSettings}
                className="bg-aura-ink text-white px-10 py-4 rounded-xl text-sm font-medium uppercase tracking-widest hover:bg-aura-gold transition-colors"
              >
                Save All Settings
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Product Edit Modal */}
      {editingProduct && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-6">
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="bg-white rounded-3xl p-8 max-w-2xl w-full max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-3xl font-serif">{editingProduct.id ? 'Edit Product' : 'Add Product'}</h2>
              <button onClick={() => setEditingProduct(null)}><X className="w-6 h-6" /></button>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Name</label>
                  <input 
                    type="text" 
                    className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                    value={editingProduct.name}
                    onChange={e => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Price</label>
                  <input 
                    type="number" 
                    className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                    value={editingProduct.price}
                    onChange={e => setEditingProduct({ ...editingProduct, price: parseFloat(e.target.value) })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Description</label>
                  <textarea 
                    className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold h-24"
                    value={editingProduct.description}
                    onChange={e => setEditingProduct({ ...editingProduct, description: e.target.value })}
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Category</label>
                  <select 
                    className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                    value={editingProduct.category}
                    onChange={e => setEditingProduct({ ...editingProduct, category: e.target.value as any })}
                  >
                    <option value="Gold">Gold</option>
                    <option value="Platinum">Platinum</option>
                    <option value="Silver">Silver</option>
                    <option value="Diamond">Diamond</option>
                    <option value="Gifting">Gifting</option>
                  </select>
                </div>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Subcategory</label>
                  <select 
                    className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                    value={editingProduct.subcategory}
                    onChange={e => setEditingProduct({ ...editingProduct, subcategory: e.target.value as any })}
                  >
                    <option value="Earring">Earring</option>
                    <option value="Pendants">Pendants</option>
                    <option value="Gold Coin">Gold Coin</option>
                    <option value="Chain">Chain</option>
                    <option value="Bracelet">Bracelet</option>
                    <option value="Bangles">Bangles</option>
                    <option value="Nosepin">Nosepin</option>
                    <option value="Finger Ring">Finger Ring</option>
                    <option value="Set">Set</option>
                    <option value="Men">Men</option>
                    <option value="Women">Women</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2 text-aura-gold">Product Media</label>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-[8px] uppercase tracking-widest font-bold text-aura-ink/40 mb-1">Thumbnail Image URL *</label>
                      <input 
                        type="text" 
                        className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                        value={editingProduct.image}
                        onChange={e => setEditingProduct({ ...editingProduct, image: e.target.value })}
                        placeholder="Main thumbnail URL"
                      />
                    </div>
                    <div>
                      <label className="block text-[8px] uppercase tracking-widest font-bold text-aura-ink/40 mb-1">Additional Images (comma separated)</label>
                      <textarea 
                        className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold h-20"
                        value={editingProduct.images?.join(', ') || ''}
                        onChange={e => setEditingProduct({ ...editingProduct, images: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                        placeholder="image1.jpg, image2.jpg, image3.jpg"
                      />
                    </div>
                    <div>
                      <label className="block text-[8px] uppercase tracking-widest font-bold text-aura-ink/40 mb-1">Video URL (Optional)</label>
                      <input 
                        type="text" 
                        className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                        value={editingProduct.video || ''}
                        onChange={e => setEditingProduct({ ...editingProduct, video: e.target.value })}
                        placeholder="YouTube or Video URL"
                      />
                    </div>
                  </div>
                </div>
                <div>
                  <label className="block text-[10px] uppercase tracking-widest font-semibold mb-2">Stock</label>
                  <input 
                    type="number" 
                    className="w-full bg-aura-paper border border-aura-ink/10 rounded-xl px-4 py-3 outline-none focus:border-aura-gold"
                    value={editingProduct.stock}
                    onChange={e => setEditingProduct({ ...editingProduct, stock: parseInt(e.target.value) })}
                  />
                </div>
              </div>
            </div>
            <button 
              onClick={handleSaveProduct}
              className="w-full bg-aura-ink text-white py-4 rounded-xl text-sm font-medium uppercase tracking-widest hover:bg-aura-gold transition-colors"
            >
              Save Product
            </button>
          </motion.div>
        </div>
      )}
    </div>
  );
};

// --- Main App ---

export default function App() {
  const { cart, wishlist } = useStore();
  const cartCount: number = Object.values(cart).reduce((a, b) => (a as number) + (b as number), 0) as number;

  return (
    <Router>
      <div className="min-h-screen bg-aura-paper selection:bg-aura-gold selection:text-white">
        <TopBar cartCount={cartCount} wishlistCount={wishlist.length} />
        
        <main className="min-h-screen">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/cart" element={<Cart />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/help" element={<HelpSupport />} />
            <Route path="/admin" element={<Admin />} />
          </Routes>
        </main>

        <BottomNav />
      </div>
    </Router>
  );
}
