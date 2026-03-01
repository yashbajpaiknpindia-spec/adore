import express from "express";
import { createServer as createViteServer } from "vite";
import Database from "better-sqlite3";
import path from "path";
import { fileURLToPath } from "url";
import multer from "multer";
import fs from "fs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const db = new Database("aura.db");

// Initialize Database
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    email TEXT UNIQUE,
    name TEXT,
    phone TEXT,
    address TEXT,
    city TEXT,
    pincode TEXT,
    role TEXT DEFAULT 'user',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// Handle schema updates for existing tables
try { db.exec("ALTER TABLE users ADD COLUMN address TEXT"); } catch(e) {}
try { db.exec("ALTER TABLE users ADD COLUMN city TEXT"); } catch(e) {}
try { db.exec("ALTER TABLE users ADD COLUMN pincode TEXT"); } catch(e) {}

try { db.exec("ALTER TABLE products ADD COLUMN images TEXT"); } catch(e) {}
try { db.exec("ALTER TABLE products ADD COLUMN video TEXT"); } catch(e) {}

db.exec(`
  CREATE TABLE IF NOT EXISTS products (
    id TEXT PRIMARY KEY,
    name TEXT,
    description TEXT,
    price REAL,
    category TEXT,
    subcategory TEXT,
    image TEXT,
    images TEXT,
    video TEXT,
    stock INTEGER DEFAULT 10,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    total REAL,
    status TEXT DEFAULT 'pending',
    shipping_name TEXT,
    shipping_address TEXT,
    shipping_city TEXT,
    shipping_pincode TEXT,
    shipping_phone TEXT,
    payment_method TEXT DEFAULT 'COD',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS order_items (
    id TEXT PRIMARY KEY,
    order_id TEXT,
    product_id TEXT,
    quantity INTEGER,
    price REAL,
    FOREIGN KEY(order_id) REFERENCES orders(id),
    FOREIGN KEY(product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT
  );

  CREATE TABLE IF NOT EXISTS wishlist (
    user_id TEXT,
    product_id TEXT,
    PRIMARY KEY(user_id, product_id),
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(product_id) REFERENCES products(id)
  );

  CREATE TABLE IF NOT EXISTS user_activity (
    id TEXT PRIMARY KEY,
    user_id TEXT,
    action TEXT,
    details TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY,
    title TEXT,
    message TEXT,
    image TEXT,
    target_user_id TEXT, -- NULL for all users
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS user_notifications (
    user_id TEXT,
    notification_id TEXT,
    is_read INTEGER DEFAULT 0,
    PRIMARY KEY(user_id, notification_id),
    FOREIGN KEY(user_id) REFERENCES users(id),
    FOREIGN KEY(notification_id) REFERENCES notifications(id)
  );

  CREATE TABLE IF NOT EXISTS reviews (
    id TEXT PRIMARY KEY,
    product_id TEXT,
    user_id TEXT,
    user_name TEXT,
    rating INTEGER,
    comment TEXT,
    status TEXT DEFAULT 'pending',
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY(product_id) REFERENCES products(id),
    FOREIGN KEY(user_id) REFERENCES users(id)
  );

`);

// Seed initial data if empty
const productCount = db.prepare("SELECT COUNT(*) as count FROM products").get() as { count: number };
if (productCount.count === 0) {
  const insertProduct = db.prepare("INSERT INTO products (id, name, description, price, category, subcategory, image, stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?)");
  
  const initialProducts = [
    ['p1', 'Eternal Gold Band', '18K Solid Gold minimalist band.', 29999, 'Gold', 'Finger Ring', 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&q=80&w=800', 15],
    ['p2', 'Diamond Solitaire', 'Sparkling 1 carat diamond ring.', 149999, 'Diamond', 'Finger Ring', 'https://images.unsplash.com/photo-1584302179602-e4c3d3fd629d?auto=format&fit=crop&q=80&w=800', 5],
    ['p3', 'Platinum Men\'s Cuff', 'Sleek platinum cuff for men.', 89999, 'Platinum', 'Bracelet', 'https://images.unsplash.com/photo-1611591437281-460bfbe1220a?auto=format&fit=crop&q=80&w=800', 10],
    ['p4', 'Silver Moon Pendant', 'Sterling silver pendant with moonstone.', 12999, 'Silver', 'Pendants', 'https://images.unsplash.com/photo-1535633302723-995f414125df?auto=format&fit=crop&q=80&w=800', 20],
    ['p5', 'Classic Gold Chain', '24-inch 14K gold chain for men.', 54999, 'Gold', 'Chain', 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&q=80&w=800', 12],
    ['p6', 'Rose Gold Earrings', 'Delicate rose gold stud earrings.', 19999, 'Gold', 'Earring', 'https://images.unsplash.com/photo-1535633302723-995f414125df?auto=format&fit=crop&q=80&w=800', 25],
    ['p7', 'Diamond Tennis Bracelet', 'Elegant diamond tennis bracelet.', 249999, 'Diamond', 'Bracelet', 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&q=80&w=800', 3],
    ['p8', 'Gold Coin 5g', 'Pure 24K gold coin for investment.', 45000, 'Gold', 'Gold Coin', 'https://images.unsplash.com/photo-1610375461246-83df859d849d?auto=format&fit=crop&q=80&w=800', 50],
    ['p9', 'Traditional Bangles', 'Intricate gold bangles set.', 120000, 'Gold', 'Bangles', 'https://images.unsplash.com/photo-1535633302723-995f414125df?auto=format&fit=crop&q=80&w=800', 8],
    ['p10', 'Diamond Nosepin', 'Small sparkling diamond nosepin.', 8999, 'Diamond', 'Nosepin', 'https://images.unsplash.com/photo-1535633302723-995f414125df?auto=format&fit=crop&q=80&w=800', 30],
    ['p11', 'Gifting Set - Necklace & Earrings', 'Perfect gift set for special occasions.', 59999, 'Gifting', 'Set', 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&q=80&w=800', 15],
    ['p12', 'Gifting Gold Pendant', 'Heart shaped gold pendant for gifting.', 19999, 'Gifting', 'Pendants', 'https://images.unsplash.com/photo-1535633302723-995f414125df?auto=format&fit=crop&q=80&w=800', 25],
    ['p13', 'Gold Studs', 'Simple 22K gold studs.', 15000, 'Gold', 'Earring', 'https://images.unsplash.com/photo-1535633302723-995f414125df?auto=format&fit=crop&q=80&w=800', 20],
    ['p14', 'Diamond Pendant', 'Elegant diamond drop pendant.', 75000, 'Diamond', 'Pendants', 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?auto=format&fit=crop&q=80&w=800', 10],
    ['p15', 'Silver Chain', 'Sterling silver curb chain.', 4500, 'Silver', 'Chain', 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?auto=format&fit=crop&q=80&w=800', 50],
    ['p16', 'Platinum Band', 'Classic platinum wedding band.', 60000, 'Platinum', 'Finger Ring', 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&q=80&w=800', 15],
    ['p17', 'Gold Nosepin', 'Traditional gold nosepin.', 6000, 'Gold', 'Nosepin', 'https://images.unsplash.com/photo-1535633302723-995f414125df?auto=format&fit=crop&q=80&w=800', 40],
    ['p18', 'Diamond Bangles', 'Luxury diamond encrusted bangles.', 350000, 'Diamond', 'Bangles', 'https://images.unsplash.com/photo-1535633302723-995f414125df?auto=format&fit=crop&q=80&w=800', 2],
  ];

  for (const p of initialProducts) {
    insertProduct.run(...p);
  }

  db.prepare("INSERT OR IGNORE INTO users (id, email, name, role) VALUES (?, ?, ?, ?)").run('admin_1', 'admin@aura.com', 'Administrator', 'admin');
  db.prepare("INSERT OR IGNORE INTO users (id, email, name, role) VALUES (?, ?, ?, ?)").run('admin_2', 'sportseracares@gmail.com', 'Owner', 'admin');
  
  db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)").run('theme_color', '#f5f2ed');
  db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run('accent_color', '#1a1a1a');
  db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run('hero_title', 'Timeless Elegance');
  db.prepare("INSERT INTO settings (key, value) VALUES (?, ?)").run('hero_subtitle', 'Discover our curated collection of fine jewellery.');
}

async function startServer() {
  const app = express();
  const PORT = process.env.PORT || 3000;

  app.use(express.json());

  // Configure Multer for file uploads
  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      const uploadDir = path.join(__dirname, "public/uploads");
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true });
      }
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
      cb(null, uniqueSuffix + path.extname(file.originalname));
    },
  });
  const upload = multer({ storage });

  // Upload Endpoint
  app.post("/api/upload", upload.single("image"), (req: any, res) => {
    if (!req.file) return res.status(400).json({ error: "No file uploaded" });
    const imageUrl = `/uploads/${req.file.filename}`;
    res.json({ success: true, imageUrl });
  });

  // API Routes
  app.get("/api/products", (req, res) => {
    const products = db.prepare("SELECT * FROM products").all().map((p: any) => ({
      ...p,
      images: p.images ? JSON.parse(p.images) : []
    }));
    res.json(products);
  });

  app.get("/api/products/:id", (req, res) => {
    const product = db.prepare("SELECT * FROM products WHERE id = ?").get(req.params.id) as any;
    if (product) {
      product.images = product.images ? JSON.parse(product.images) : [];
      const reviews = db.prepare("SELECT * FROM reviews WHERE product_id = ? AND status = 'approved'").all(req.params.id);
      const avgRating = reviews.length > 0 ? reviews.reduce((acc: number, curr: any) => acc + curr.rating, 0) / reviews.length : 0;
      product.avgRating = avgRating;
      product.reviewCount = reviews.length;
    }
    res.json(product);
  });

  app.post("/api/products", (req, res) => {
    const { id, name, description, price, category, subcategory, image, images, video, stock } = req.body;
    db.prepare("INSERT INTO products (id, name, description, price, category, subcategory, image, images, video, stock) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)").run(
      id, name, description, price, category, subcategory, image, JSON.stringify(images || []), video || null, stock
    );
    res.json({ success: true });
  });

  app.put("/api/products/:id", (req, res) => {
    const { name, description, price, category, subcategory, image, images, video, stock } = req.body;
    db.prepare("UPDATE products SET name = ?, description = ?, price = ?, category = ?, subcategory = ?, image = ?, images = ?, video = ?, stock = ? WHERE id = ?").run(
      name, description, price, category, subcategory, image, JSON.stringify(images || []), video || null, stock, req.params.id
    );
    res.json({ success: true });
  });

  app.delete("/api/products/:id", (req, res) => {
    db.prepare("DELETE FROM products WHERE id = ?").run(req.params.id);
    res.json({ success: true });
  });

  app.get("/api/settings", (req, res) => {
    const settings = db.prepare("SELECT * FROM settings").all();
    const settingsObj = settings.reduce((acc: any, curr: any) => {
      acc[curr.key] = curr.value;
      return acc;
    }, {});
    res.json(settingsObj);
  });

  app.post("/api/settings", (req, res) => {
    const updates = req.body;
    const upsert = db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)");
    for (const [key, value] of Object.entries(updates)) {
      upsert.run(key, value);
    }
    res.json({ success: true });
  });

  app.get("/api/orders", (req, res) => {
    const orders = db.prepare(`
      SELECT o.*, u.name as user_name, u.email as user_email 
      FROM orders o 
      JOIN users u ON o.user_id = u.id
      ORDER BY o.created_at DESC
    `).all();
    res.json(orders);
  });

  app.put("/api/orders/:id/status", (req, res) => {
    const { status } = req.body;
    db.prepare("UPDATE orders SET status = ? WHERE id = ?").run(status, req.params.id);
    res.json({ success: true });
  });

  app.post("/api/orders", (req, res) => {
    const { userId, items, total, shipping } = req.body;
    const orderId = 'ord_' + Math.random().toString(36).substr(2, 9);
    
    const insertOrder = db.prepare(`
      INSERT INTO orders (
        id, user_id, total, 
        shipping_name, shipping_address, shipping_city, 
        shipping_pincode, shipping_phone, payment_method
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertItem = db.prepare("INSERT INTO order_items (id, order_id, product_id, quantity, price) VALUES (?, ?, ?, ?, ?)");
    const insertActivity = db.prepare("INSERT INTO user_activity (id, user_id, action, details) VALUES (?, ?, ?, ?)");
    
    const transaction = db.transaction(() => {
      insertOrder.run(
        orderId, userId, total, 
        shipping.name, shipping.address, shipping.city, 
        shipping.pincode, shipping.phone, shipping.paymentMethod || 'COD'
      );
      for (const item of items) {
        insertItem.run('oi_' + Math.random().toString(36).substr(2, 9), orderId, item.productId, item.quantity, item.price);
      }
      insertActivity.run('act_' + Math.random().toString(36).substr(2, 9), userId, 'Order Placed', `Order ID: ${orderId}, Total: Rs. ${total}`);
    });
    
    transaction();
    res.json({ success: true, orderId });
  });

  app.get("/api/activity", (req, res) => {
    const activity = db.prepare(`
      SELECT a.*, u.name as user_name, u.email as user_email 
      FROM user_activity a 
      JOIN users u ON a.user_id = u.id
      ORDER BY a.created_at DESC
      LIMIT 100
    `).all();
    res.json(activity);
  });

  app.get("/api/users", (req, res) => {
    const users = db.prepare("SELECT * FROM users").all();
    res.json(users);
  });

  app.put("/api/users/:id", (req, res) => {
    const { name, phone, address, city, pincode, role } = req.body;
    if (role) {
      db.prepare("UPDATE users SET name = ?, phone = ?, address = ?, city = ?, pincode = ?, role = ? WHERE id = ?").run(
        name, phone, address, city, pincode, role, req.params.id
      );
    } else {
      db.prepare("UPDATE users SET name = ?, phone = ?, address = ?, city = ?, pincode = ? WHERE id = ?").run(
        name, phone, address, city, pincode, req.params.id
      );
    }
    const updatedUser = db.prepare("SELECT * FROM users WHERE id = ?").get(req.params.id);
    res.json({ success: true, user: updatedUser });
  });

  app.get("/api/notifications/:userId", (req, res) => {
    const notifications = db.prepare(`
      SELECT n.*, un.is_read 
      FROM notifications n
      LEFT JOIN user_notifications un ON n.id = un.notification_id AND un.user_id = ?
      WHERE n.target_user_id IS NULL OR n.target_user_id = ?
      ORDER BY n.created_at DESC
    `).all(req.params.userId, req.params.userId);
    res.json(notifications);
  });

  app.post("/api/notifications", (req, res) => {
    const { title, message, image, targetUserId } = req.body;
    const id = 'notif_' + Math.random().toString(36).substr(2, 9);
    db.prepare("INSERT INTO notifications (id, title, message, image, target_user_id) VALUES (?, ?, ?, ?, ?)").run(
      id, title, message, image || null, targetUserId || null
    );
    res.json({ success: true });
  });

  app.post("/api/notifications/read", (req, res) => {
    const { userId, notificationId } = req.body;
    db.prepare("INSERT OR REPLACE INTO user_notifications (user_id, notification_id, is_read) VALUES (?, ?, 1)").run(
      userId, notificationId
    );
    res.json({ success: true });
  });

  app.post("/api/users/login", (req, res) => {
    const { id, email, name, phone } = req.body;
    const role = email === 'sportseracares@gmail.com' ? 'admin' : 'user';
    
    // Check by email first to avoid unique constraint violations
    let user = db.prepare("SELECT * FROM users WHERE email = ?").get(email);
    
    if (!user) {
      // Create new user if they don't exist
      db.prepare("INSERT INTO users (id, email, name, phone, role) VALUES (?, ?, ?, ?, ?)").run(
        id, 
        email, 
        name, 
        phone || null, 
        role
      );
      user = db.prepare("SELECT * FROM users WHERE id = ?").get(id);
    } else {
      // Update role if it's the owner email but not admin (e.g. from old data)
      if (email === 'sportseracares@gmail.com' && user.role !== 'admin') {
        db.prepare("UPDATE users SET role = 'admin' WHERE id = ?").run(user.id);
        user.role = 'admin';
      }
    }

    // Log activity
    db.prepare("INSERT INTO user_activity (id, user_id, action, details) VALUES (?, ?, ?, ?)").run(
      'act_' + Math.random().toString(36).substr(2, 9),
      user.id,
      'Login',
      `User logged in via ${id.startsWith('google') ? 'Google' : 'Mobile'}`
    );
    
    res.json({ success: true, user });
  });

  app.get("/api/admin/stats", (req, res) => {
    const totalSales = db.prepare("SELECT SUM(total) as total FROM orders WHERE status != 'cancelled'").get() as any;
    const totalOrders = db.prepare("SELECT COUNT(*) as count FROM orders").get() as any;
    const totalUsers = db.prepare("SELECT COUNT(*) as count FROM users").get() as any;
    const totalProducts = db.prepare("SELECT COUNT(*) as count FROM products").get() as any;
    const pendingReviews = db.prepare("SELECT COUNT(*) as count FROM reviews WHERE status = 'pending'").get() as any;
    
    const recentOrders = db.prepare(`
      SELECT o.*, u.name as user_name 
      FROM orders o 
      JOIN users u ON o.user_id = u.id 
      ORDER BY o.created_at DESC 
      LIMIT 5
    `).all();

    res.json({
      stats: {
        revenue: totalSales?.total || 0,
        orders: totalOrders?.count || 0,
        users: totalUsers?.count || 0,
        products: totalProducts?.count || 0,
        pendingReviews: pendingReviews?.count || 0
      },
      recentOrders
    });
  });

  // Review Endpoints
  app.get("/api/reviews/:productId", (req, res) => {
    const reviews = db.prepare("SELECT * FROM reviews WHERE product_id = ? AND status = 'approved' ORDER BY created_at DESC").all(req.params.productId);
    res.json(reviews);
  });

  app.post("/api/reviews", (req, res) => {
    const { productId, userId, userName, rating, comment } = req.body;
    
    // Check if user has purchased the product
    const purchase = db.prepare(`
      SELECT oi.id 
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      WHERE o.user_id = ? AND oi.product_id = ? AND o.status = 'delivered'
    `).get(userId, productId);

    if (!purchase) {
      return res.status(403).json({ error: "You can only review products you have purchased and received." });
    }

    const id = 'rev_' + Math.random().toString(36).substr(2, 9);
    db.prepare("INSERT INTO reviews (id, product_id, user_id, user_name, rating, comment) VALUES (?, ?, ?, ?, ?, ?)").run(
      id, productId, userId, userName, rating, comment
    );
    res.json({ success: true, message: "Review submitted for moderation." });
  });

  app.get("/api/admin/reviews", (req, res) => {
    const reviews = db.prepare(`
      SELECT r.*, p.name as product_name 
      FROM reviews r
      JOIN products p ON r.product_id = p.id
      ORDER BY r.created_at DESC
    `).all();
    res.json(reviews);
  });

  app.put("/api/reviews/:id/status", (req, res) => {
    const { status } = req.body;
    db.prepare("UPDATE reviews SET status = ? WHERE id = ?").run(status, req.params.id);
    res.json({ success: true });
  });

  app.get("/api/user/:userId/purchases", (req, res) => {
    const purchases = db.prepare(`
      SELECT DISTINCT oi.product_id
      FROM order_items oi
      JOIN orders o ON oi.order_id = o.id
      WHERE o.user_id = ? AND o.status = 'delivered'
    `).all(req.params.userId);
    res.json(purchases.map((p: any) => p.product_id));
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(__dirname, "dist")));
    app.get("*", (req, res) => {
      res.sendFile(path.join(__dirname, "dist", "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
