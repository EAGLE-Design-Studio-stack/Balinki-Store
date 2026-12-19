import type {
  Banner,
  Category,
  Product,
  Rider,
  StoreSettings,
  VendorInventoryItem,
  VendorStore,
} from '../types';

export const BRAND_LOGO_URL = '/assets/aistudio/Balinki_stationery_and_gift_shop_logo_50593467.png';

export const HERO_BANNER_IMAGES = {
  toys: '/src/assets/images/hero_toys_banner_1797673230009.jpg',
  gifts: '/src/assets/images/hero_gifts_banner_1797673229472.jpg',
  stationery: '/src/assets/images/hero_stationery_banner_1797673249739.jpg',
};

export const PRODUCT_PHOTOS = {
  teddy: '/src/assets/images/prod_plush_teddy_1797673230498.jpg',
  rcCar: '/src/assets/images/prod_rc_car_1797673229270.jpg',
  hamper: '/src/assets/images/prod_gift_hamper_1797673227763.jpg',
};

export const DEFAULT_VENDORS: VendorStore[] = [
  {
    id: 'vendor-main',
    name: 'Balinki Stationery & Gifts',
    ownerName: 'Chandan Pandit',
    ownerEmail: 'owner@balinki.in',
    phone: '9876543210',
    accessPin: '1111',
    address: 'Durga Mandap Road, Near Chowk, Sariya',
    city: 'Giridih, Jharkhand',
    pinCode: '825320',
    lat: 24.1656,
    lng: 85.8555,
    expressRadiusKm: 5,
    expressDeliveryMinutes: 10,
    isOpen: true,
    active: true,
    shopCategory: 'Gifts & Stationery',
    description: 'Flagship gift hampers, school stationery, and toys store ready for instant Balinki dispatch.',
    prepTimeMinutes: 4,
    readyForInstantDelivery: true,
    approvalStatus: 'Approved',
    accentColor: '#F97316',
  },
  {
    id: 'vendor-station',
    name: 'Sharma Toy & Party Mart',
    ownerName: 'Rajesh Sharma',
    ownerEmail: 'station@balinki.in',
    phone: '9835123456',
    accessPin: '2222',
    address: 'Hazaribagh Road Station Colony, Sariya',
    city: 'Giridih, Jharkhand',
    pinCode: '825320',
    lat: 24.1728,
    lng: 85.8648,
    expressRadiusKm: 5,
    expressDeliveryMinutes: 12,
    isOpen: true,
    active: true,
    shopCategory: 'Toys & Party Supplies',
    description: 'RC racers, birthday balloons, soft toys, and return-gift combos picked up by Balinki riders.',
    prepTimeMinutes: 5,
    readyForInstantDelivery: true,
    approvalStatus: 'Approved',
    accentColor: '#0B2A6B',
  },
  {
    id: 'vendor-bagodar',
    name: 'Gupta Book & Gift Palace',
    ownerName: 'Amit Gupta',
    ownerEmail: 'bagodar@balinki.in',
    phone: '9934098765',
    accessPin: '3333',
    address: 'GT Road, Bagodar Chowk',
    city: 'Giridih, Jharkhand',
    pinCode: '825322',
    lat: 24.0844,
    lng: 85.8396,
    expressRadiusKm: 6,
    expressDeliveryMinutes: 15,
    isOpen: true,
    active: true,
    shopCategory: 'Books, Art & Gifts',
    description: 'Local partner shop stocked with art kits, notebooks, games, and wholesale festive packs.',
    prepTimeMinutes: 6,
    readyForInstantDelivery: true,
    approvalStatus: 'Approved',
    accentColor: '#EA580C',
  },
];

export function buildVendorInventoryForStore(
  vendorId: string,
  products: Product[],
  existing: VendorInventoryItem[] = []
): VendorInventoryItem[] {
  const existingMap = new Map<string, VendorInventoryItem>();
  existing.forEach((item) => {
    if (item.vendorId === vendorId) {
      existingMap.set(item.productId, item);
    }
  });
  return products.map((product) => {
    const prev = existingMap.get(product.id);
    if (prev) return prev;
    return {
      id: `${vendorId}__${product.id}`,
      vendorId,
      productId: product.id,
      price: product.price,
      mrp: product.mrp,
      stock: product.stock,
      available: product.stock > 0,
    };
  });
}

export function buildInitialVendorInventory(
  vendors: VendorStore[],
  products: Product[]
): VendorInventoryItem[] {
  return vendors.flatMap((v) => buildVendorInventoryForStore(v.id, products));
}

export const DEFAULT_RIDERS: Rider[] = [
  {
    id: 'rider-rohit',
    riderCode: 'RDR-101',
    name: 'Rohit Kumar',
    phone: '9801122334',
    address: 'Near Durga Mandap, Sariya, Giridih',
    aadhaarNumber: 'XXXX-XXXX-4821',
    bikeNumber: 'JH-11-AB-4021',
    vehicle: 'EV Scooty · JH-11-AB-4021',
    zone: 'Durga Mandap Road & Sariya Bazar',
    loginPin: '1111',
    status: 'Available',
    active: true,
    lat: 24.1642,
    lng: 85.8532,
  },
  {
    id: 'rider-akash',
    riderCode: 'RDR-102',
    name: 'Akash Verma',
    phone: '9934567812',
    address: 'Station Colony, Hazaribagh Rd, Sariya',
    aadhaarNumber: 'XXXX-XXXX-7390',
    bikeNumber: 'JH-11-C-8814',
    vehicle: 'Hero Splendor · JH-11-C-8814',
    zone: 'Station Colony & Hazaribagh Road',
    loginPin: '2222',
    status: 'Available',
    active: true,
    lat: 24.1704,
    lng: 85.8615,
  },
  {
    id: 'rider-deepak',
    riderCode: 'RDR-103',
    name: 'Deepak Pandit',
    phone: '9709234510',
    address: 'Main Chowk, Bagodar, Giridih',
    aadhaarNumber: 'XXXX-XXXX-2156',
    bikeNumber: 'JH-11-D-2290',
    vehicle: 'TVS Jupiter · JH-11-D-2290',
    zone: 'Bagodar & Giridih Standard Route',
    loginPin: '3333',
    status: 'Offline',
    active: true,
    lat: 24.0955,
    lng: 85.8421,
  },
];

export const DEFAULT_STORE_SETTINGS: StoreSettings = {
  storeName: 'Balinki Stationery and Gift Shop',
  address: 'Durga Mandap Road, Sariya, Giridih, Jharkhand 825320',
  lat: 24.1656,
  lng: 85.8555,
  expressRadiusKm: 5,
  expressDeliveryMinutes: 10,
  expressFee: 19,
  standardFee: 39,
  freeDeliveryAbove: 499,
  standardEtaText: 'Standard Delivery · 1–2 Days',
  phone: '9876543210',
};

export const DEFAULT_CATEGORIES: Category[] = [
  {
    id: 'gifts',
    name: 'Gifts',
    slug: 'gifts',
    description: 'Curated hampers, mugs, frames & festive keepsakes',
    iconName: 'Gift',
    sortOrder: 1,
    active: true,
  },
  {
    id: 'stationery',
    name: 'Stationery',
    slug: 'stationery',
    description: 'Notebooks, pens, art sets & school essentials',
    iconName: 'PencilRuler',
    sortOrder: 2,
    active: true,
  },
  {
    id: 'toys',
    name: 'Toys',
    slug: 'toys',
    description: 'RC racers, building sets & action play',
    iconName: 'Car',
    sortOrder: 3,
    active: true,
  },
  {
    id: 'birthday-party',
    name: 'Birthday & Party',
    slug: 'birthday-party',
    description: 'Balloons, banners, candles & return gifts',
    iconName: 'PartyPopper',
    sortOrder: 4,
    active: true,
  },
  {
    id: 'soft-toys',
    name: 'Soft Toys',
    slug: 'soft-toys',
    description: 'Ultra-plush teddies, cushions & animal buddies',
    iconName: 'Heart',
    sortOrder: 5,
    active: true,
  },
  {
    id: 'games-puzzles',
    name: 'Games & Puzzles',
    slug: 'games-puzzles',
    description: 'Chess, Ludo, UNO, jigsaws & family boards',
    iconName: 'Puzzle',
    sortOrder: 6,
    active: true,
  },
  {
    id: 'wholesale-packs',
    name: 'Wholesale Packs',
    slug: 'wholesale-packs',
    description: 'Bulk return-gift bundles & shop packs',
    iconName: 'Boxes',
    sortOrder: 7,
    active: true,
  },
  {
    id: 'others',
    name: 'Others',
    slug: 'others',
    description: 'Wraps, ribbons, seasonal decor & accessories',
    iconName: 'LayoutGrid',
    sortOrder: 8,
    active: true,
  },
];

export const DEFAULT_BANNERS: Banner[] = [
  {
    id: 'banner-toys-express',
    title: 'Toys & Joy in 10 Minutes',
    subtitle: 'RC cars, wooden blocks, robots & action play delivered straight from local partner shops in Sariya.',
    ctaText: 'Shop Toys',
    ctaCategory: 'toys',
    imageUrl: HERO_BANNER_IMAGES.toys,
    sortOrder: 1,
    active: true,
  },
  {
    id: 'banner-gifts-hampers',
    title: 'Thoughtful Gifts, Wrapped & Ready',
    subtitle: 'Birthday hampers, ceramic mugs, LED lamps, photo frames & keepsakes with complimentary ribbon finish.',
    ctaText: 'Explore Gifts',
    ctaCategory: 'gifts',
    imageUrl: HERO_BANNER_IMAGES.gifts,
    sortOrder: 2,
    active: true,
  },
  {
    id: 'banner-stationery-school',
    title: 'School & Art Stationery Restock',
    subtitle: 'Hardcover notebooks, watercolor tins, gel pens, geometry boxes & wholesale school packs at honest prices.',
    ctaText: 'Browse Stationery',
    ctaCategory: 'stationery',
    imageUrl: HERO_BANNER_IMAGES.stationery,
    sortOrder: 3,
    active: true,
  },
  {
    id: 'banner-birthday-party',
    title: 'Birthday & Party Combos Under ₹499',
    subtitle: 'Balloon arches, foil curtains, banners, candles & return gift bags ready for instant home celebrations.',
    ctaText: 'Party Supplies',
    ctaCategory: 'birthday-party',
    imageUrl: PRODUCT_PHOTOS.hamper,
    sortOrder: 4,
    active: true,
  },
  {
    id: 'banner-plush-games',
    title: 'Cuddly Soft Toys & Family Games',
    subtitle: 'Giant teddies, bunny cushions, magnetic chess, UNO & puzzles with OTP-verified doorstep delivery.',
    ctaText: 'Shop Soft Toys',
    ctaCategory: 'soft-toys',
    imageUrl: PRODUCT_PHOTOS.teddy,
    sortOrder: 5,
    active: true,
  },
];

export const DEFAULT_PRODUCTS: Product[] = [
  // ---- 1. GIFTS (10) ----
  { id: 'gift-1', name: 'Signature Celebration Gift Hamper', brand: 'Balinki Luxe', description: 'Curated kraft keepsake box with speckled ceramic mug, artisan chocolate bar, amber jar candle & greeting card.', imageUrl: PRODUCT_PHOTOS.hamper, packSize: '4-Piece Box', mrp: 1299, price: 899, stock: 18, categories: ['gifts', 'birthday-party'], featured: true },
  { id: 'gift-2', name: 'LED Warm Moon Table Lamp', brand: 'LumiCraft', description: 'Rechargeable 3D textured moon lamp with wooden tripod stand and 3 touch-dimmable ambient color modes.', artworkKey: 'giftbox', packSize: '15 cm · USB', mrp: 999, price: 649, stock: 22, categories: ['gifts'], featured: true },
  { id: 'gift-3', name: 'Ceramic Coffee Mug & Coaster Set', brand: 'ClayHaus', description: 'Matte glazed 350 ml mug paired with a matching cork coaster inside a rigid magnetic gift box.', artworkKey: 'mug', packSize: 'Set of 2', mrp: 699, price: 449, stock: 30, categories: ['gifts'], featured: false },
  { id: 'gift-4', name: 'Wooden Collage Photo Frame (6-Slot)', brand: 'MemoryLane', description: 'Classic walnut-finish wall frame holding six 4×6 inch photographs with shatterproof acrylic front.', artworkKey: 'giftbox', packSize: '6 Photos · Wall', mrp: 899, price: 579, stock: 16, categories: ['gifts'], featured: false },
  { id: 'gift-5', name: 'Scented Soy Wax Candle Trio', brand: 'AromaNest', description: 'Hand-poured vanilla, lavender & sandalwood amber glass jars offering 25+ hours of clean burn time.', artworkKey: 'candles', packSize: '3 × 100g Jars', mrp: 799, price: 499, stock: 26, categories: ['gifts'], featured: false },
  { id: 'gift-6', name: 'Luxury Metal Ballpoint Pen Box', brand: 'ScribbleGold', description: 'Weighted matte navy brass pen with gold clip, smooth blue refill & velvet-lined presentation case.', artworkKey: 'pens', packSize: '1 Pen + Case', mrp: 549, price: 349, stock: 40, categories: ['gifts', 'stationery'], featured: false },
  { id: 'gift-7', name: 'Couple / Bestie Keychain & Diary Combo', brand: 'Balinki Studio', description: 'PU-leather pocket diary bundled with two engraved metal heart keychains inside a ribbon box.', artworkKey: 'notebook', packSize: '3-Piece Combo', mrp: 649, price: 399, stock: 28, categories: ['gifts'], featured: false },
  { id: 'gift-8', name: 'Crystal Rotating Music Snow Globe', brand: 'DreamGlow', description: 'Illuminated glass snow globe playing a gentle melody with floating glitter snowfall. Great anniversary gift.', artworkKey: 'giftbox', packSize: '12 cm · Boxed', mrp: 1199, price: 799, stock: 12, categories: ['gifts'], featured: true },
  { id: 'gift-9', name: 'Desktop Brass Mini Clock & Pen Stand', brand: 'HeritageDesk', description: 'Antique gold table organizer featuring a silent quartz clock and dual pen slots for study or office.', artworkKey: 'mug', packSize: '1 Unit · Box', mrp: 949, price: 629, stock: 15, categories: ['gifts'], featured: false },
  { id: 'gift-10', name: 'Festive Dry Fruit & Diya Gift Box', brand: 'ShubhUtsav', description: 'Decorative brocade-finish keepsake hamper holding 4 brass tea-light diyas and festive greeting sleeve.', artworkKey: 'candles', packSize: '5-Piece Set', mrp: 849, price: 549, stock: 20, categories: ['gifts'], featured: false },

  // ---- 2. STATIONERY (10) ----
  { id: 'stat-1', name: 'Hardcover Pastel Notebook Trio', brand: 'PaperMint', description: '100 GSM bleed-free ruled pages in sewn lay-flat binding. Ideal for school, college notes & journaling.', artworkKey: 'notebook', packSize: 'Set of 3 · A5', mrp: 450, price: 319, stock: 42, categories: ['stationery'], featured: true },
  { id: 'stat-2', name: 'Artist Watercolor Tin & Brush Set', brand: 'HueMaster', description: '24 vibrant matte pigment pans in a sleek metal travel palette with a natural wood round brush.', artworkKey: 'watercolor', packSize: '24 Shades · Tin', mrp: 599, price: 399, stock: 30, categories: ['stationery'], featured: true },
  { id: 'stat-3', name: 'Smooth 0.5mm Rainbow Gel Pen Set', brand: 'FlowInk', description: 'Quick-dry smudge-resistant ink pens in 12 vivid colors for neat diagrams, notes & craft cards.', artworkKey: 'pens', packSize: 'Pack of 12', mrp: 240, price: 159, stock: 64, categories: ['stationery'], featured: false },
  { id: 'stat-4', name: 'Precision Steel Geometry Compass Box', brand: 'ClassPro', description: 'Complete math set with rust-free compass, divider, protractor, set squares, ruler, eraser & sharpener.', artworkKey: 'notebook', packSize: '9-Piece Metal Box', mrp: 299, price: 199, stock: 50, categories: ['stationery'], featured: false },
  { id: 'stat-5', name: 'Dual-Tip Alcohol Sketch Marker Set', brand: 'ArtLineX', description: '24 blendable brush + chisel tip markers in a zippered carry pouch for students and illustrators.', artworkKey: 'watercolor', packSize: '24 Colors · Bag', mrp: 899, price: 599, stock: 20, categories: ['stationery'], featured: false },
  { id: 'stat-6', name: 'Pastel Highlighter & Sticky Note Kit', brand: 'StudyPop', description: '6 chisel soft-tone highlighters plus 4 neon sticky note pads for exam revision and textbook marking.', artworkKey: 'pens', packSize: '10-Piece Kit', mrp: 320, price: 219, stock: 45, categories: ['stationery'], featured: false },
  { id: 'stat-7', name: 'Hardbound Spiral Drawing Sketchbook', brand: 'SketchCraft', description: '140 GSM acid-free textured cartridge sheets suitable for pencil shading, charcoal & oil pastels.', artworkKey: 'notebook', packSize: 'A4 · 60 Sheets', mrp: 299, price: 199, stock: 38, categories: ['stationery'], featured: false },
  { id: 'stat-8', name: '3D Zipper EVA School Pencil Pouch', brand: 'KidPack', description: 'Shockproof waterproof hard-shell pouch with mesh pockets and elastic slots holding up to 40 pens.', artworkKey: 'pens', packSize: 'Large · 1 pc', mrp: 399, price: 249, stock: 35, categories: ['stationery'], featured: false },
  { id: 'stat-9', name: 'Hexagonal HB Graphite Pencil Tub', brand: 'DomsPro', description: 'Break-resistant dark graphite pencils with non-toxic matte finish plus dust-free erasers inside tub.', artworkKey: 'pens', packSize: 'Pack of 24 + 5', mrp: 199, price: 139, stock: 70, categories: ['stationery'], featured: false },
  { id: 'stat-10', name: '12-Color Acrylic Paint Tubes + Palette', brand: 'CanvasJoy', description: 'Rich opaque acrylic paints for canvas, wood & terracotta projects with free flat mixing palette.', artworkKey: 'watercolor', packSize: '12 × 20 ml', mrp: 399, price: 279, stock: 26, categories: ['stationery'], featured: false },

  // ---- 3. TOYS (10) ----
  { id: 'toy-1', name: 'Turbo Off-Road RC Racing Buggy', brand: 'SpeedPulse', description: 'Rechargeable 2.4 GHz stunt buggy with rugged rubber tires, bright LED bar & responsive pistol remote.', imageUrl: PRODUCT_PHOTOS.rcCar, packSize: '1:16 Scale · Set', mrp: 1899, price: 1299, stock: 14, categories: ['toys'], featured: true },
  { id: 'toy-2', name: 'Alphabet & Number Wooden Blocks', brand: 'TinyRoots', description: 'Smooth painted beechwood stacking blocks helping toddlers master ABCs, numbers & early shapes.', artworkKey: 'blocks', packSize: '40 Pieces', mrp: 699, price: 449, stock: 28, categories: ['toys'], featured: true },
  { id: 'toy-3', name: 'Die-Cast Metal City Car Collection', brand: 'MetroWheels', description: 'Free-wheel alloy miniature cars built tough for everyday floor racing & return-gift surprises.', artworkKey: 'diecast', packSize: 'Set of 5 Cars', mrp: 599, price: 389, stock: 32, categories: ['toys'], featured: false },
  { id: 'toy-4', name: 'Musical Dancing Light-Up Robot', brand: 'FunBot', description: '360° spinning LED robot toy with cheerful nursery beats, waving arms & bump-and-go sensors.', artworkKey: 'action', packSize: '1 Unit · Boxed', mrp: 799, price: 499, stock: 20, categories: ['toys'], featured: false },
  { id: 'toy-5', name: 'Junior Kitchen Cooking Chef Playset', brand: 'PlayHome', description: '28-piece pretend-play stove, pots, pans, plates & play vegetables packed inside a mini suitcase.', artworkKey: 'blocks', packSize: '28 Pieces', mrp: 899, price: 599, stock: 18, categories: ['toys'], featured: false },
  { id: 'toy-6', name: 'Magnetic Building Tiles Starter Kit', brand: 'MagBuild', description: 'Translucent colorful magnetic squares & triangles inspiring 3D castles, bridges & STEM creativity.', artworkKey: 'blocks', packSize: '36 Tiles', mrp: 1499, price: 999, stock: 15, categories: ['toys'], featured: true },
  { id: 'toy-7', name: 'Pull-Back Construction Truck Trio', brand: 'TuffToys', description: 'Friction-powered dumper, excavator & road roller with moving arms for indoor and sandbox play.', artworkKey: 'diecast', packSize: 'Set of 3 Trucks', mrp: 549, price: 349, stock: 27, categories: ['toys'], featured: false },
  { id: 'toy-8', name: 'Kids Pretend Doctor Medical Suitcase', brand: 'MiniCare', description: 'Role-play stethoscope with sound, thermometer, syringe & tray stored neatly inside a carry case.', artworkKey: 'action', packSize: '18 Pieces', mrp: 699, price: 449, stock: 22, categories: ['toys'], featured: false },
  { id: 'toy-9', name: 'Automatic Bubble Blaster Gun + Refill', brand: 'PopJoy', description: 'Motorized 8-hole bubble maker producing hundreds of shimmering bubbles per minute with 2 solution bottles.', artworkKey: 'action', packSize: 'Gun + 2 Refills', mrp: 449, price: 279, stock: 40, categories: ['toys'], featured: false },
  { id: 'toy-10', name: 'Mini Flying Hand-Sensor Helicopter', brand: 'SkyZip', description: 'USB-rechargeable indoor drone helicopter with infrared hand hover sensor & durable flexible blades.', artworkKey: 'diecast', packSize: '1 Unit · USB', mrp: 749, price: 469, stock: 19, categories: ['toys'], featured: false },

  // ---- 4. BIRTHDAY & PARTY (10) ----
  { id: 'party-1', name: 'Sage & Gold Birthday Balloon Arch Kit', brand: 'FestiveCo', description: 'Complete DIY backdrop kit with matte latex balloons, confetti balloons, glue dots, tape strip & ribbon.', artworkKey: 'balloons', packSize: '65 Pieces', mrp: 499, price: 299, stock: 35, categories: ['birthday-party'], featured: true },
  { id: 'party-2', name: 'Tall Metallic Birthday Cake Candles', brand: 'GlowWick', description: 'Dripless gold-dipped tapered candles with clean-burn holders for birthday and anniversary cakes.', artworkKey: 'candles', packSize: 'Pack of 12', mrp: 199, price: 129, stock: 48, categories: ['birthday-party'], featured: false },
  { id: 'party-3', name: 'Foil Happy Birthday Banner + Curtains', brand: 'PartySpark', description: 'Rose-gold 16-inch foil letter balloons paired with 2 shimmering metallic fringe backdrop curtains.', artworkKey: 'balloons', packSize: '15-Piece Combo', mrp: 449, price: 279, stock: 30, categories: ['birthday-party'], featured: false },
  { id: 'party-4', name: 'Confetti Popper Party Shooters', brand: 'BoomJoy', description: 'Safe compressed-air foil confetti tubes bursting with golden stars for cake-cutting moments.', artworkKey: 'balloons', packSize: 'Pack of 4', mrp: 399, price: 249, stock: 36, categories: ['birthday-party'], featured: false },
  { id: 'party-5', name: 'Warm White LED Fairy String Lights', brand: 'TwinkleLit', description: '10-meter flexible copper wire micro-LED string for photo walls, curtains & home birthday setups.', artworkKey: 'candles', packSize: '10 m · 100 LED', mrp: 299, price: 179, stock: 52, categories: ['birthday-party'], featured: false },
  { id: 'party-6', name: 'Polka Dot Party Plates, Cups & Caps', brand: 'HappyTable', description: 'Food-grade disposable birthday tableware set with matching conical caps for 12 guests.', artworkKey: 'balloons', packSize: '36-Piece Set', mrp: 349, price: 229, stock: 34, categories: ['birthday-party'], featured: false },
  { id: 'party-7', name: 'Snow Spray & Ribbon Streamer Duo', brand: 'PartySpark', description: 'Easy-press party foam snow spray and multi-color curling ribbon spool for quick celebration fun.', artworkKey: 'balloons', packSize: '2 Cans + Roll', mrp: 249, price: 159, stock: 44, categories: ['birthday-party'], featured: false },
  { id: 'party-8', name: 'Royal Golden Crown & Sash Set', brand: 'CakeTopper', description: 'Birthday Queen/King satin sash bundled with a glittering metal headband tiara for memorable photos.', artworkKey: 'candles', packSize: '2-Piece Set', mrp: 399, price: 249, stock: 26, categories: ['birthday-party'], featured: false },
  { id: 'party-9', name: 'Dual-Action Fast Balloon Hand Pump', brand: 'FestiveCo', description: 'Heavy-duty push-pull air pump inflating balloons twice as fast with zero hand fatigue.', artworkKey: 'balloons', packSize: '1 Unit · Heavy', mrp: 199, price: 129, stock: 40, categories: ['birthday-party'], featured: false },
  { id: 'party-10', name: 'Acrylic Gold Happy Birthday Cake Topper', brand: 'CakeTopper', description: 'Reusable mirror-gold laser-cut cake topper giving home bakery cakes a boutique finish.', artworkKey: 'candles', packSize: 'Pack of 3', mrp: 249, price: 149, stock: 50, categories: ['birthday-party'], featured: false },

  // ---- 5. SOFT TOYS (10) ----
  { id: 'soft-1', name: 'Classic Honey Plush Teddy Bear', brand: 'CuddleCraft', description: 'Ultra-soft washable fur teddy bear finished with a woven bow tie. Safe non-toxic stitching for ages 3+.', imageUrl: PRODUCT_PHOTOS.teddy, packSize: '38 cm · 1 pc', mrp: 799, price: 549, stock: 24, categories: ['soft-toys'], featured: true },
  { id: 'soft-2', name: 'Floppy-Ear Cream Bunny Plushie', brand: 'CuddleCraft', description: 'Velvet-soft snuggle bunny crafted with hypoallergenic fiberfill and embroidered safety eyes.', artworkKey: 'bunny', packSize: '30 cm · 1 pc', mrp: 599, price: 399, stock: 22, categories: ['soft-toys'], featured: false },
  { id: 'soft-3', name: 'Round Plush Panda Pillow Cushion', brand: 'CloudHug', description: 'Squishy fleece panda cushion for bedrooms, car rides & cozy reading corners. Easy spot-clean cover.', artworkKey: 'panda', packSize: '35 cm · 1 pc', mrp: 649, price: 429, stock: 16, categories: ['soft-toys'], featured: false },
  { id: 'soft-4', name: 'Giant Huggable Brown Teddy (3 Feet)', brand: 'CuddleCraft', description: 'Supersize 90 cm anniversary & birthday surprise teddy stuffed with extra-fluffy bounce fiber.', artworkKey: 'bunny', packSize: '90 cm · Giant', mrp: 1999, price: 1399, stock: 8, categories: ['soft-toys', 'gifts'], featured: true },
  { id: 'soft-5', name: 'Rainbow Unicorn Soft Plush Toy', brand: 'DreamPlush', description: 'Magical pastel unicorn with shimmering horn, velvety mane & super-squishy huggable body.', artworkKey: 'bunny', packSize: '36 cm · 1 pc', mrp: 749, price: 499, stock: 19, categories: ['soft-toys'], featured: false },
  { id: 'soft-6', name: 'Baby Elephant Sleeping Pillow Plush', brand: 'CloudHug', description: 'Extra-gentle grey elephant bolster pillow adored by infants, toddlers & gifting occasions.', artworkKey: 'panda', packSize: '40 cm · 1 pc', mrp: 899, price: 599, stock: 14, categories: ['soft-toys'], featured: false },
  { id: 'soft-7', name: 'Reversible Happy/Grumpy Octopus Plush', brand: 'FlipBuddy', description: 'Trending double-sided mood-flip plushie made in buttery soft boa fabric in dual vibrant shades.', artworkKey: 'bunny', packSize: '20 cm · 1 pc', mrp: 399, price: 249, stock: 34, categories: ['soft-toys'], featured: false },
  { id: 'soft-8', name: 'Cute Golden Retriever Puppy Plush', brand: 'PawSoft', description: 'Lifelike floppy puppy toy with silky ears & gentle bean-weighted paws for kids bedtime comfort.', artworkKey: 'panda', packSize: '32 cm · 1 pc', mrp: 699, price: 449, stock: 18, categories: ['soft-toys'], featured: false },
  { id: 'soft-9', name: 'Heart Cushion with "Love You" Stitch', brand: 'Balinki Luxe', description: 'Vibrant crimson micro-velvet heart pillow ideal for Valentine, anniversary & birthday gifting.', artworkKey: 'bunny', packSize: '30 cm · 1 pc', mrp: 399, price: 259, stock: 30, categories: ['soft-toys'], featured: false },
  { id: 'soft-10', name: 'Adorable Mini Penguin Keychain Plush', brand: 'CloudHug', description: 'Pocket-sized soft penguin clip-on charm for school backpacks, handbags & car mirrors.', artworkKey: 'panda', packSize: '12 cm · 1 pc', mrp: 249, price: 149, stock: 45, categories: ['soft-toys'], featured: false },

  // ---- 6. GAMES & PUZZLES (10) ----
  { id: 'game-1', name: 'Folding Magnetic Wooden Chess Board', brand: 'MindCraft', description: 'Compact travel-ready wooden board with felt-base magnetic pieces & velvet internal storage tray.', artworkKey: 'chess', packSize: '10 × 10 in · Set', mrp: 899, price: 629, stock: 19, categories: ['games-puzzles'], featured: true },
  { id: 'game-2', name: 'Classic Color Family Card Deck (108)', brand: 'PlayDeck', description: 'Durable laminated 108-card family night deck suited for 2 to 10 players ages 7 and above.', artworkKey: 'cards', packSize: '108 Cards', mrp: 249, price: 169, stock: 56, categories: ['games-puzzles'], featured: false },
  { id: 'game-3', name: 'World Map Educational Jigsaw Puzzle', brand: 'BrainSpark', description: 'Sturdy matte-finish interlocking puzzle teaching continents, oceans & wildlife icons.', artworkKey: 'puzzle', packSize: '200 Pieces', mrp: 549, price: 349, stock: 21, categories: ['games-puzzles'], featured: false },
  { id: 'game-4', name: '2-in-1 Wooden Ludo & Snakes Board', brand: 'BoardJoy', description: 'Large family-size laminated wooden game board with vibrant pawns, shaker cup & smooth dice.', artworkKey: 'chess', packSize: '14 × 14 in', mrp: 499, price: 329, stock: 28, categories: ['games-puzzles'], featured: false },
  { id: 'game-5', name: 'Stickerless 3×3 High-Speed Magic Cube', brand: 'TwistPro', description: 'Corner-cutting anti-pop speed cube with smooth tension tuning for beginners & cube enthusiasts.', artworkKey: 'puzzle', packSize: '56 mm · 1 pc', mrp: 299, price: 189, stock: 42, categories: ['games-puzzles'], featured: false },
  { id: 'game-6', name: 'Tumbling Wooden Block Tower (54 Pcs)', brand: 'MindCraft', description: 'Classic natural hardwood stacking tower challenge testing steady hands for kids & adults alike.', artworkKey: 'blocks', packSize: '54 Hardwood Pcs', mrp: 699, price: 449, stock: 24, categories: ['games-puzzles'], featured: true },
  { id: 'game-7', name: 'India Business Property Trading Game', brand: 'BoardJoy', description: 'Iconic city-buying strategy board game with play notes, houses, hotels & chance cards.', artworkKey: 'cards', packSize: '2–6 Players', mrp: 399, price: 259, stock: 30, categories: ['games-puzzles'], featured: false },
  { id: 'game-8', name: 'Tournament Plywood Carrom Board (32")', brand: 'StrikeAce', description: 'Smooth waterproof playing surface with sturdy reinforced frame, wooden coins & striker.', artworkKey: 'chess', packSize: '32 × 32 in · Full', mrp: 1699, price: 1199, stock: 10, categories: ['games-puzzles'], featured: false },
  { id: 'game-9', name: 'Solar System Glow-in-Dark Floor Puzzle', brand: 'BrainSpark', description: 'Extra-thick jumbo floor puzzle featuring planets, constellations & space facts card.', artworkKey: 'puzzle', packSize: '100 Jumbo Pcs', mrp: 599, price: 399, stock: 17, categories: ['games-puzzles'], featured: false },
  { id: 'game-10', name: 'Pocket Scrabble Crossword Word Game', brand: 'MindCraft', description: 'Vocabulary-building board game with crisp letter tiles, tile racks & handy drawstring bag.', artworkKey: 'cards', packSize: 'Full Family Set', mrp: 549, price: 369, stock: 23, categories: ['games-puzzles'], featured: false },

  // ---- 7. WHOLESALE PACKS (10) ----
  { id: 'bulk-1', name: 'Kids Birthday Return Gift Pack (12 Sets)', brand: 'Balinki Wholesale', description: 'Value bundle of 12 assorted mini stationery pouches, erasers, pencils & sticker sheets ready to hand out.', artworkKey: 'wholesale', packSize: '12 Packs · Bulk', mrp: 1199, price: 799, stock: 25, categories: ['wholesale-packs', 'birthday-party'], featured: true },
  { id: 'bulk-2', name: 'Event Decorator Bulk Balloon Bag (200)', brand: 'FestiveCo Bulk', description: 'High-gauge assorted pastel & metallic balloons suited for school functions, shops & decorators.', artworkKey: 'bulk-balloon', packSize: '200 Pieces · Bag', mrp: 699, price: 449, stock: 38, categories: ['wholesale-packs', 'birthday-party'], featured: false },
  { id: 'bulk-3', name: 'A4 Copier Paper Ream Box (500 Sheets)', brand: 'PrintPrime', description: '75 GSM bright white jam-free printing paper ideal for schools, cyber cafes, offices & shops.', artworkKey: 'notebook', packSize: '500 Sheets · Ream', mrp: 360, price: 279, stock: 60, categories: ['wholesale-packs'], featured: false },
  { id: 'bulk-4', name: 'Bulk School Notebook Bundle (12 Copies)', brand: 'PaperMint Bulk', description: 'Single-ruled 172-page durable stitched notebooks bundled for annual student restocking.', artworkKey: 'notebook', packSize: '12 Notebooks', mrp: 699, price: 499, stock: 40, categories: ['wholesale-packs', 'stationery'], featured: false },
  { id: 'bulk-5', name: 'Blue Ballpoint Pen Office Jar (50 Pens)', brand: 'FlowInk Bulk', description: 'Low-viscosity smooth 0.7mm writing pens packed in a reusable countertop jar for bulk use.', artworkKey: 'pens', packSize: 'Jar of 50 Pens', mrp: 450, price: 299, stock: 48, categories: ['wholesale-packs', 'stationery'], featured: false },
  { id: 'bulk-6', name: 'Mini Gift Carry Bags Wholesale (24 Pcs)', brand: 'WrapCraft', description: 'Assorted glossy laminated paper gift bags with twisted rope handles for boutiques & events.', artworkKey: 'wrap', packSize: '24 Bags · Mixed', mrp: 599, price: 389, stock: 32, categories: ['wholesale-packs', 'others'], featured: false },
  { id: 'bulk-7', name: 'Assorted Mini Pull-Back Cars Box (12)', brand: 'MetroWheels Bulk', description: 'Display box of 12 colorful friction cars popular for school prizes and birthday party favors.', artworkKey: 'diecast', packSize: 'Box of 12 Cars', mrp: 799, price: 499, stock: 24, categories: ['wholesale-packs', 'toys'], featured: false },
  { id: 'bulk-8', name: 'Fevistick Glue Sticks Bulk Pack (10)', brand: 'StickPro', description: 'Washable non-toxic solid adhesive sticks for school craft rooms and office packing desks.', artworkKey: 'wholesale', packSize: 'Pack of 10 · 15g', mrp: 350, price: 249, stock: 36, categories: ['wholesale-packs'], featured: false },
  { id: 'bulk-9', name: 'Transparent BOPP Packing Tape Rolls (6)', brand: 'SealSafe', description: 'Heavy-duty 48mm high-tack shipping tape rolls for shopkeepers, parcels & home storage.', artworkKey: 'wrap', packSize: '6 Rolls · 65m', mrp: 399, price: 269, stock: 50, categories: ['wholesale-packs'], featured: false },
  { id: 'bulk-10', name: 'Party Foil Curtain Wholesale Pack (6)', brand: 'PartySpark Bulk', description: '6 shimmering metallic backdrop curtains (gold, silver & rose gold) for event planners.', artworkKey: 'bulk-balloon', packSize: '6 Curtains · 3×6ft', mrp: 599, price: 379, stock: 28, categories: ['wholesale-packs'], featured: false },

  // ---- 8. OTHERS (10) ----
  { id: 'other-1', name: 'Botanical Kraft Gift Wrap & Ribbon', brand: 'WrapCraft', description: 'Thick tear-resistant wrapping sheets paired with a 10-meter satin ribbon spool and gift tags.', artworkKey: 'wrap', packSize: '4 Sheets + Ribbon', mrp: 299, price: 189, stock: 40, categories: ['others', 'gifts'], featured: false },
  { id: 'other-2', name: 'Self-Adhesive Pull Bows Combo Pack', brand: 'WrapCraft', description: 'Instant blooming glossy pull bows in red, gold, silver & pink making every parcel look boutique-packed.', artworkKey: 'wrap', packSize: 'Pack of 10 Bows', mrp: 179, price: 119, stock: 54, categories: ['others'], featured: false },
  { id: 'other-3', name: '3D Decorative Wall Butterflies (12)', brand: 'HomeCharm', description: 'Double-wing metallic paper butterfly stickers with adhesive pads for bedroom walls & mirrors.', artworkKey: 'giftbox', packSize: '12 Pieces · Mixed', mrp: 249, price: 149, stock: 38, categories: ['others'], featured: false },
  { id: 'other-4', name: 'Brass-Tip Designer Greeting Cards (6)', brand: 'PaperMint', description: 'Thick textured matte cards with matching envelopes covering Birthday, Thanks & Best Wishes.', artworkKey: 'notebook', packSize: '6 Cards + Env.', mrp: 299, price: 189, stock: 44, categories: ['others'], featured: false },
  { id: 'other-5', name: 'Steel Desk Organizer Mesh Caddy', brand: 'HeritageDesk', description: 'Powder-coated black wire holder with 3 compartments sorting pens, scissors, sticky notes & clips.', artworkKey: 'pens', packSize: '1 Unit · Metal', mrp: 399, price: 259, stock: 26, categories: ['others'], featured: false },
  { id: 'other-6', name: 'Insulated Stainless Steel Sipper Bottle', brand: 'HydraKid', description: '500 ml BPA-free double-wall flask keeping water cold for 12 hours. Leakproof flip straw for school.', artworkKey: 'mug', packSize: '500 ml · 1 pc', mrp: 699, price: 449, stock: 22, categories: ['others'], featured: true },
  { id: 'other-7', name: 'Cartoon Silicon Baggage / School Tags', brand: 'KidPack', description: 'Writable name-card luggage tags with flexible loop straps identifying school bags & lunch totes.', artworkKey: 'action', packSize: 'Pack of 3 Tags', mrp: 199, price: 129, stock: 48, categories: ['others'], featured: false },
  { id: 'other-8', name: 'Multi-Purpose Cork Pin Notice Board', brand: 'StudyPop', description: 'Lightweight wooden-frame soft cork board with 12 colored push pins for study reminders & photos.', artworkKey: 'notebook', packSize: '12 × 18 in · Kit', mrp: 499, price: 329, stock: 20, categories: ['others'], featured: false },
  { id: 'other-9', name: 'Clear Waterproof Book Cover Roll (5m)', brand: 'ClassPro', description: 'Self-adhesive transparent matte lamination film protecting school textbooks & notebooks all year.', artworkKey: 'wrap', packSize: '45 cm × 5 m Roll', mrp: 249, price: 159, stock: 50, categories: ['others', 'stationery'], featured: false },
  { id: 'other-10', name: 'Mini Tabletop Electric Battery Fan', brand: 'CoolDesk', description: 'Portable USB-rechargeable silent desk fan with 3 breeze speeds & phone stand base for study desks.', artworkKey: 'mug', packSize: '1 Unit · USB-C', mrp: 599, price: 379, stock: 19, categories: ['others'], featured: false },
];
