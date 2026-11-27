require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const User = require('./models/User');
const Store = require('./models/Store');
const Category = require('./models/Category');
const Product = require('./models/Product');
const Reservation = require('./models/Reservation');
const Review = require('./models/Review');
const Wishlist = require('./models/Wishlist');
const Notification = require('./models/Notification');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/shelfsense';

const categories = [
  { name: 'Mobiles & Smartphones', slug: 'mobiles', description: 'Latest smartphones and mobile phones', image: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=400&q=80' },
  { name: 'Laptops & Computers', slug: 'laptops', description: 'Laptops, desktops and computing accessories', image: 'https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=400&q=80' },
  { name: 'Audio & Headphones', slug: 'audio', description: 'Headphones, earbuds, speakers and audio equipment', image: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=400&q=80' },
  { name: 'Cameras & Photography', slug: 'cameras', description: 'DSLR, mirrorless cameras and photography gear', image: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=400&q=80' },
  { name: 'Home Appliances', slug: 'appliances', description: 'Refrigerators, washing machines, ACs and more', image: 'https://images.unsplash.com/photo-1558618666-fcd25c85cd64?w=400&q=80' },
  { name: 'Televisions', slug: 'tv', description: 'Smart TVs, LED, OLED and gaming monitors', image: 'https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=400&q=80' },
  { name: 'Wearables & Smart Watch', slug: 'wearables', description: 'Smart watches, fitness bands and wearables', image: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=400&q=80' },
  { name: 'Tablets & iPads', slug: 'tablets', description: 'Tablets, iPads and e-readers', image: 'https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=400&q=80' },
  { name: 'Gaming', slug: 'gaming', description: 'Gaming consoles, games and accessories', image: 'https://images.unsplash.com/photo-1612287230202-1ff1d85d1bdf?w=400&q=80' },
  { name: 'Accessories', slug: 'accessories', description: 'Cables, chargers, cases and tech accessories', image: 'https://images.unsplash.com/photo-1625895197185-efcec01cffe0?w=400&q=80' },
];

const storeData = [
  { name: 'ABC Electronics', city: 'Bengaluru', state: 'Karnataka', address: '12 MG Road, Bengaluru', pincode: '560001', lat: 12.9757, lng: 77.6069, phone: '9876543210', openingTime: '10:00 AM', closingTime: '09:00 PM', description: 'Your one-stop electronics destination in the heart of Bengaluru.' },
  { name: 'TechZone Infotech', city: 'Bengaluru', state: 'Karnataka', address: '45 Jayanagar 4th Block, Bengaluru', pincode: '560041', lat: 12.9250, lng: 77.5938, phone: '9887766554', openingTime: '09:30 AM', closingTime: '08:30 PM', description: 'Authorized service center and retail outlet for premium brands.' },
  { name: 'SmartGadgets Hub', city: 'Bengaluru', state: 'Karnataka', address: '78 Koramangala, 5th Block', pincode: '560095', lat: 12.9352, lng: 77.6245, phone: '9765432198', openingTime: '10:00 AM', closingTime: '10:00 PM', description: 'Latest gadgets and accessories at competitive prices.' },
  { name: 'Digital World', city: 'Mumbai', state: 'Maharashtra', address: '22 Andheri East, Near Metro Station', pincode: '400069', lat: 19.1136, lng: 72.8697, phone: '9123456780', openingTime: '10:00 AM', closingTime: '09:30 PM', description: 'Mumbai largest electronics and digital goods store.' },
  { name: 'Chennai Tech Store', city: 'Chennai', state: 'Tamil Nadu', address: '88 Anna Nagar, Chennai', pincode: '600040', lat: 13.0850, lng: 80.2101, phone: '9444123456', openingTime: '09:00 AM', closingTime: '09:00 PM', description: 'Authorized dealer for Apple, Samsung and more.' },
];

const productTemplates = [
  // Mobiles
  { name: 'Samsung Galaxy S24 Ultra', brand: 'Samsung', catSlug: 'mobiles', description: '200MP camera, 12GB RAM, S-Pen included, 6.8" QHD+ Dynamic AMOLED display.', mrp: 134999, price: 124999, images: ['https://images.unsplash.com/photo-1610945264803-c22b62d2a7b3?w=600&q=80'] },
  { name: 'Apple iPhone 15 Pro Max', brand: 'Apple', catSlug: 'mobiles', description: 'A17 Pro chip, 48MP main camera, Titanium frame, Action Button, USB-C.', mrp: 159900, price: 149900, images: ['https://images.unsplash.com/photo-1695048133142-1a20484d2569?w=600&q=80'] },
  { name: 'OnePlus 12', brand: 'OnePlus', catSlug: 'mobiles', description: 'Snapdragon 8 Gen 3, 50MP Hasselblad triple camera, 100W SUPERVOOC charging.', mrp: 64999, price: 59999, images: ['https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=600&q=80'] },
  { name: 'Google Pixel 8 Pro', brand: 'Google', catSlug: 'mobiles', description: 'Google Tensor G3 chip, 50MP main + 48MP telephoto, Temperature sensor.', mrp: 106999, price: 99999, images: ['https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=600&q=80'] },
  { name: 'Vivo V30 Pro', brand: 'Vivo', catSlug: 'mobiles', description: '50MP Zeiss dual portrait camera, Snapdragon 7 Gen 3, 80W FlashCharge.', mrp: 46999, price: 42999, images: ['https://images.unsplash.com/photo-1601784551446-20c9e07cdbdb?w=600&q=80'] },
  // Audio
  { name: 'Samsung Galaxy Buds 3', brand: 'Samsung', catSlug: 'audio', description: 'Active Noise Cancellation, 360 Audio, Blade-like open-air design, IPX5 water resistant.', mrp: 11999, price: 9999, images: ['https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=600&q=80'] },
  { name: 'Sony WH-1000XM5', brand: 'Sony', catSlug: 'audio', description: 'Industry-leading ANC, 30hr battery, Multipoint connection, Premium over-ear headphones.', mrp: 34990, price: 26990, images: ['https://images.unsplash.com/photo-1546435770-a3e426bf472b?w=600&q=80'] },
  { name: 'Apple AirPods Pro 2', brand: 'Apple', catSlug: 'audio', description: 'H2 chip, Adaptive Audio, Transparency mode, MagSafe charging case.', mrp: 24900, price: 22999, images: ['https://images.unsplash.com/photo-1600294037681-c80b4cb5b434?w=600&q=80'] },
  { name: 'Bose QuietComfort 45', brand: 'Bose', catSlug: 'audio', description: 'World-class noise cancellation, 24hr battery, comfortable around-ear fit.', mrp: 32000, price: 26999, images: ['https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=600&q=80'] },
  // Laptops
  { name: 'MacBook Pro 14 M3', brand: 'Apple', catSlug: 'laptops', description: 'Apple M3 chip, 18hr battery, 14.2" Liquid Retina XDR, MagSafe 3 charging.', mrp: 168900, price: 159900, images: ['https://images.unsplash.com/photo-1517336714731-489689fd1ca8?w=600&q=80'] },
  { name: 'Dell XPS 15 (2024)', brand: 'Dell', catSlug: 'laptops', description: 'Intel Core i9, OLED 3.5K display, NVIDIA RTX 4060, 15.6" ultrabook.', mrp: 149990, price: 134990, images: ['https://images.unsplash.com/photo-1496181133206-80ce9b88a853?w=600&q=80'] },
  { name: 'Asus ROG Zephyrus G14', brand: 'Asus', catSlug: 'laptops', description: 'AMD Ryzen 9, RTX 4060, AniMe Matrix LED lid, 2K 165Hz display.', mrp: 159990, price: 139990, images: ['https://images.unsplash.com/photo-1525547719571-a2d4ac8945e2?w=600&q=80'] },
  // Wearables
  { name: 'Apple Watch Series 9', brand: 'Apple', catSlug: 'wearables', description: 'S9 chip, Double Tap gesture, Crash Detection, Always-On Retina display.', mrp: 41900, price: 38900, images: ['https://images.unsplash.com/photo-1434493789847-2f02dc6ca35d?w=600&q=80'] },
  { name: 'Samsung Galaxy Watch 6 Classic', brand: 'Samsung', catSlug: 'wearables', description: 'Rotating bezel, BioActive sensor, sleep coaching, 43mm sapphire crystal.', mrp: 32999, price: 28999, images: ['https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=600&q=80'] },
  // Tablets
  { name: 'Apple iPad Pro 12.9 M2', brand: 'Apple', catSlug: 'tablets', description: 'M2 chip, 12.9" Liquid Retina XDR, ProMotion 120Hz, Apple Pencil 2 support.', mrp: 112900, price: 99900, images: ['https://images.unsplash.com/photo-1544244015-0df4b3ffc6b0?w=600&q=80'] },
  { name: 'Samsung Galaxy Tab S9+', brand: 'Samsung', catSlug: 'tablets', description: 'Snapdragon 8 Gen 2, 12.4" Dynamic AMOLED 2X, S Pen included, IP68.', mrp: 84999, price: 74999, images: ['https://images.unsplash.com/photo-1561154464-82e9adf32764?w=600&q=80'] },
  // TVs
  { name: 'LG OLED C3 65 inch', brand: 'LG', catSlug: 'tv', description: 'OLED evo panel, 4K 120Hz, Dolby Vision IQ, AI Picture Pro, webOS 23.', mrp: 209990, price: 174990, images: ['https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?w=600&q=80'] },
  { name: 'Sony Bravia 7 55 inch', brand: 'Sony', catSlug: 'tv', description: 'Mini LED, 4K XR 120Hz, Cognitive Processor XR, Google TV, HDMI 2.1.', mrp: 159990, price: 139990, images: ['https://images.unsplash.com/photo-1461151304267-38535e780c79?w=600&q=80'] },
  // Gaming
  { name: 'Sony PlayStation 5 Slim', brand: 'Sony', catSlug: 'gaming', description: 'Custom AMD CPU & GPU, 4K gaming, 120fps, DualSense wireless controller included.', mrp: 54990, price: 49990, images: ['https://images.unsplash.com/photo-1607853202273-797f1c22a38e?w=600&q=80'] },
  { name: 'Xbox Series X', brand: 'Microsoft', catSlug: 'gaming', description: '12 teraflops GPU, 4K@120fps, Quick Resume, 1TB NVMe SSD, Game Pass ready.', mrp: 49990, price: 46990, images: ['https://images.unsplash.com/photo-1621259182978-fbf93132d53d?w=600&q=80'] },
  // Cameras
  { name: 'Sony Alpha A7 IV', brand: 'Sony', catSlug: 'cameras', description: '33MP BSI full-frame sensor, 4K 60p video, Eye-AF, dual card slots.', mrp: 274990, price: 249990, images: ['https://images.unsplash.com/photo-1516035069371-29a1b244cc32?w=600&q=80'] },
  // Accessories
  { name: 'Anker 100W USB-C GaN Charger', brand: 'Anker', catSlug: 'accessories', description: 'GaN II technology, 4-port 100W fast charger, foldable prongs, universal compatibility.', mrp: 4999, price: 3499, images: ['https://images.unsplash.com/photo-1625895197185-efcec01cffe0?w=600&q=80'] },
  { name: 'Samsung 1TB T7 Portable SSD', brand: 'Samsung', catSlug: 'accessories', description: 'USB 3.2 Gen 2 SSD, 1050 MB/s read, AES 256-bit encryption, durable metal body.', mrp: 12999, price: 9999, images: ['https://images.unsplash.com/photo-1618411640018-972a6cfc97e4?w=600&q=80'] },
];

const seedDatabase = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Connected to MongoDB...');

    // Clear existing data
    await User.deleteMany();
    await Store.deleteMany();
    await Category.deleteMany();
    await Product.deleteMany();
    await Reservation.deleteMany();
    await Review.deleteMany();
    await Wishlist.deleteMany();
    await Notification.deleteMany();

    console.log('Cleared existing data...');

    // === USERS ===
    const adminUser = await User.create({
      name: 'ShelfSense Admin',
      email: 'admin@shelfsense.com',
      phone: '9000000001',
      password: 'Admin@123',
      role: 'ADMIN',
      isVerified: true,
    });
    console.log('Admin created: admin@shelfsense.com / Admin@123');

    const customerUser = await User.create({
      name: 'Rahul Sharma',
      email: 'customer@shelfsense.com',
      phone: '9000000002',
      password: 'Customer@123',
      role: 'CUSTOMER',
      isVerified: true,
    });
    console.log('Customer created: customer@shelfsense.com / Customer@123');

    const retailerUsers = [];
    for (let i = 0; i < storeData.length; i++) {
      const retailer = await User.create({
        name: `${storeData[i].name} Owner`,
        email: `retailer${i + 1}@shelfsense.com`,
        phone: storeData[i].phone,
        password: 'Retailer@123',
        role: 'RETAILER',
        isVerified: true,
      });
      retailerUsers.push(retailer);
    }
    console.log(`${retailerUsers.length} retailer users created`);

    // === CATEGORIES ===
    const createdCategories = [];
    for (const cat of categories) {
      const c = await Category.create(cat);
      createdCategories.push(c);
    }
    console.log(`${createdCategories.length} categories created`);

    // Build category map by slug for easy lookup
    const catMap = {};
    createdCategories.forEach(c => { catMap[c.slug] = c._id; });

    // === STORES ===
    const createdStores = [];
    for (let i = 0; i < storeData.length; i++) {
      const s = storeData[i];
      const store = await Store.create({
        name: s.name,
        owner: retailerUsers[i]._id,
        email: `retailer${i + 1}@shelfsense.com`,
        phone: s.phone,
        address: s.address,
        city: s.city,
        state: s.state,
        pincode: s.pincode,
        latitude: s.lat,
        longitude: s.lng,
        location: { type: 'Point', coordinates: [s.lng, s.lat] },
        openingTime: s.openingTime,
        closingTime: s.closingTime,
        description: s.description,
        image: `https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800&q=80`,
        rating: 4.2 + Math.random() * 0.6,
        verificationStatus: 'APPROVED',
      });
      createdStores.push(store);
    }
    console.log(`${createdStores.length} stores created & approved`);

    // === PRODUCTS ===
    // Each product gets added to 2-3 stores with different prices and stock levels
    const createdProducts = [];
    let skuCounter = 1000;

    for (const template of productTemplates) {
      const catId = catMap[template.catSlug];
      if (!catId) continue;

      // Assign to 2 random stores with slightly different prices
      const shuffledStores = [...createdStores].sort(() => Math.random() - 0.5).slice(0, Math.min(3, createdStores.length));

      for (const store of shuffledStores) {
        const priceVariation = Math.round((Math.random() * 0.05 - 0.025) * template.price / 10) * 10;
        const sellingPrice = Math.max(template.price + priceVariation, template.price * 0.95);
        const stock = Math.floor(Math.random() * 15) + 1; // 1 to 15 units

        const prod = await Product.create({
          name: template.name,
          description: template.description,
          brand: template.brand,
          category: catId,
          store: store._id,
          sku: `SKU-${skuCounter++}`,
          barcode: `BC${8000000000000 + skuCounter}`,
          mrp: template.mrp,
          sellingPrice: Math.round(sellingPrice),
          stockQuantity: stock,
          images: template.images,
          rating: 3.8 + Math.random() * 1.2,
          numReviews: Math.floor(Math.random() * 120) + 5,
        });
        createdProducts.push(prod);
      }
    }
    console.log(`${createdProducts.length} products created across ${createdStores.length} stores`);

    // === SAMPLE RESERVATIONS ===
    const activeProduct = createdProducts[0];
    if (activeProduct) {
      const reservationCode = 'SS-RES-DEMO1';
      const expiresAt = new Date(Date.now() + 25 * 60 * 1000);

      activeProduct.reservedQuantity = 1;
      await activeProduct.save();

      const reservation = await Reservation.create({
        customer: customerUser._id,
        store: activeProduct.store,
        product: activeProduct._id,
        quantity: 1,
        price: activeProduct.sellingPrice,
        reservationCode,
        status: 'ACTIVE',
        expiresAt,
      });
      console.log(`Sample reservation created: ${reservationCode}`);

      // Sample notification
      await Notification.create({
        user: customerUser._id,
        title: 'Welcome to ShelfSense! 🎉',
        message: 'Your account has been set up. Start searching for products near you!',
        type: 'SYSTEM',
      });
    }

    // === SAMPLE REVIEWS ===
    for (let i = 0; i < Math.min(5, createdProducts.length); i++) {
      const prod = createdProducts[i];
      const sampleReviews = [
        { rating: 5, comment: 'Excellent product! Very satisfied with the quality and quick reservation process.' },
        { rating: 4, comment: 'Great value for money. Store staff was helpful in reserving for me.' },
        { rating: 4.5, comment: 'Genuinely impressed. Product condition was perfect, exactly as described.' },
      ];
      for (const r of sampleReviews.slice(0, 2)) {
        await Review.create({
          customer: customerUser._id,
          product: prod._id,
          store: prod.store,
          rating: r.rating,
          comment: r.comment,
        });
      }
    }
    console.log('Sample reviews created');

    console.log('\n=== SEED COMPLETE ===');
    console.log('\nDemo Accounts:');
    console.log('  Admin:    admin@shelfsense.com    / Admin@123');
    console.log('  Customer: customer@shelfsense.com / Customer@123');
    console.log('  Retailer: retailer1@shelfsense.com / Retailer@123');
    console.log('\nAll retailer stores are pre-approved and ready!');
    console.log(`Total products seeded: ${createdProducts.length}`);

    await mongoose.disconnect();
    console.log('\nDatabase disconnected. Seeding complete!');
    process.exit(0);
  } catch (error) {
    console.error('Seed Error:', error);
    process.exit(1);
  }
};

seedDatabase();
