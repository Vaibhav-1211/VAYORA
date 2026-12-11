import mongoose from 'mongoose';
import dotenv from 'dotenv';
import Event from '../models/Event';
import Seat from '../models/Seat';
import Reservation from '../models/Reservation';
import Booking from '../models/Booking';
import User from '../models/User';

dotenv.config();

const MONGO_URI = process.env.MONGO_URI ?? 'mongodb://localhost:27017/vayora';

interface SeedEventSpec {
  slug: string;
  legacySlugs?: string[];
  name: string;
  description: string;
  category: string;
  city: string;
  price: number;
  venue: string;
  daysFromNow: number;
  hourUtc: number;
  rows: number;
  cols: number;
  imageUrl: string;
}

const futureDate = (daysFromNow: number, hourUtc: number): Date => {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + daysFromNow);
  d.setUTCHours(hourUtc, 0, 0, 0);
  return d;
};

const SEED_EVENTS: SeedEventSpec[] = [
  // --- Original 3 events (preserved with enriched metadata) ---
  {
    slug: 'neon-nights-music-festival',
    name: 'Neon Nights Music Festival',
    description:
      'An electrifying night of live music featuring top electronic and indie artists. Immerse yourself in stunning light shows, curated food stalls, and an unforgettable atmosphere under the stars.',
    category: 'Music',
    city: 'London',
    price: 2499,
    venue: 'Brixton Academy, London',
    daysFromNow: 18,
    hourUtc: 19,
    rows: 5,
    cols: 10,
    imageUrl: 'https://images.unsplash.com/photo-1493225457124-a3eb161ffa5f?w=800',
  },
  {
    slug: 'the-phantom-of-the-opera',
    name: 'The Phantom of the Opera',
    description:
      "Andrew Lloyd Webber's timeless masterpiece returns for a limited season. Experience the romance, the drama, and the spectacular staging of one of the greatest musicals ever written.",
    category: 'Theatre',
    city: 'London',
    price: 3499,
    venue: 'Royal Albert Hall, London',
    daysFromNow: 28,
    hourUtc: 20,
    rows: 5,
    cols: 10,
    imageUrl: 'https://images.unsplash.com/photo-1503095396549-807759245b35?w=800',
  },
  {
    slug: 'comedy-gold-stand-up-night',
    name: 'Comedy Gold Stand-Up Night',
    description:
      "A hilarious evening with five of the UK's hottest stand-up comedians. Expect side-splitting sets, crowd interaction, and maybe a few surprises. Guaranteed laughs from start to finish.",
    category: 'Comedy',
    city: 'London',
    price: 1299,
    venue: "O2 Shepherd's Bush Empire, London",
    daysFromNow: 36,
    hourUtc: 21,
    rows: 5,
    cols: 10,
    imageUrl: 'https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=800',
  },

  // --- 22 fictional events across Indian cities & categories ---
  {
    slug: 'aarav-mehta-live-mumbai',
    legacySlugs: ['arijit-singh-live-mumbai'],
    name: 'Aarav Mehta Live in Concert — Mumbai',
    description:
      'An unforgettable open-air symphony night featuring soulful ballads, full live orchestra arrangements, and dazzling stage visuals in the heart of BKC.',
    category: 'Music',
    city: 'Mumbai',
    price: 2999,
    venue: 'BKC Open-Air Amphitheatre, Mumbai',
    daysFromNow: 7,
    hourUtc: 14,
    rows: 10,
    cols: 12,
    imageUrl: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?w=800',
  },
  {
    slug: 'kabir-sharma-kahani-unplugged-bengaluru',
    legacySlugs: ['zakir-khan-tathastu-bengaluru'],
    name: 'Kabir Sharma: Kahani Unplugged Live',
    description:
      'A beloved storyteller brings his signature warmth, sharp observational humor, and nostalgic anecdotes to Bengaluru for one special evening.',
    category: 'Comedy',
    city: 'Bengaluru',
    price: 999,
    venue: 'Indiranagar Civic Auditorium, Bengaluru',
    daysFromNow: 10,
    hourUtc: 14,
    rows: 8,
    cols: 10,
    imageUrl: 'https://images.unsplash.com/photo-1585699324551-f6c309eedeca?w=800',
  },
  {
    slug: 'delhi-street-food-craft-carnival',
    name: 'Delhi Street Food & Craft Carnival',
    description:
      'Over 60 classic Old Delhi chaat stalls, artisanal desserts, live indie acoustic bands, and weekend family fun under festoon lights.',
    category: 'Food',
    city: 'Delhi',
    price: 499,
    venue: 'Central Capital Lawns, New Delhi',
    daysFromNow: 12,
    hourUtc: 11,
    rows: 10,
    cols: 10,
    imageUrl: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800',
  },
  {
    slug: 'gujarat-t20-night-clash-ahmedabad',
    name: 'Gujarat T20 Night Clash: Ahmedabad vs Baroda',
    description:
      'Floodlit T20 rivalry showdown under the Motera sky with electric stadium atmosphere, fan zones, and boundary-line seating.',
    category: 'Sports',
    city: 'Ahmedabad',
    price: 1499,
    venue: 'Motera Cricket Stadium Pavilion, Ahmedabad',
    daysFromNow: 15,
    hourUtc: 14,
    rows: 10,
    cols: 12,
    imageUrl: 'https://images.unsplash.com/photo-1531415074968-036ba1b575da?w=800',
  },
  {
    slug: 'artisan-pottery-terracotta-pune',
    name: 'Artisan Pottery & Terracotta Weekend Workshop',
    description:
      'Hands-on wheel-throwing and hand-building session guided by master ceramicists. All clay, tools, glazing, and refreshments included.',
    category: 'Workshop',
    city: 'Pune',
    price: 1200,
    venue: 'Koregaon Park Studio, Pune',
    daysFromNow: 20,
    hourUtc: 5,
    rows: 5,
    cols: 6,
    imageUrl: 'https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?w=800',
  },
  {
    slug: 'coastal-beats-sunset-sessions-goa',
    legacySlugs: ['sunburn-sunset-sessions-goa'],
    name: 'Coastal Beats Sunset Sessions: Vagator Beach',
    description:
      'Golden-hour electronic sets overlooking the Arabian Sea with international DJs, immersive laser choreography, and coastal pop-ups.',
    category: 'Festival',
    city: 'Goa',
    price: 2799,
    venue: 'Vagator Hilltop, North Goa',
    daysFromNow: 23,
    hourUtc: 12,
    rows: 10,
    cols: 10,
    imageUrl: 'https://images.unsplash.com/photo-1514525253161-7a46d19cd819?w=800',
  },
  {
    slug: 'deccan-ai-cloud-summit-hyderabad',
    name: 'Deccan AI & Cloud Builders Summit 2027',
    description:
      'Full-day engineering conference featuring principal architects, live LLM systems demos, architecture clinics, and founder roundtables.',
    category: 'Conference',
    city: 'Hyderabad',
    price: 3499,
    venue: 'HITEC Convention Centre, Hyderabad',
    daysFromNow: 26,
    hourUtc: 4,
    rows: 8,
    cols: 12,
    imageUrl: 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800',
  },
  {
    slug: 'madras-margazhi-fusion-chennai',
    name: 'Madras Margazhi Fusion Collective',
    description:
      'Classical Carnatic violin and mridangam meet contemporary jazz improvisation in an acoustically pristine heritage auditorium.',
    category: 'Music',
    city: 'Chennai',
    price: 899,
    venue: 'Alwarpet Heritage Music Hall, Chennai',
    daysFromNow: 31,
    hourUtc: 13,
    rows: 6,
    cols: 10,
    imageUrl: 'https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?w=800',
  },
  {
    slug: 'banyan-tree-modern-stage-kolkata',
    legacySlugs: ['tagore-red-oleanders-kolkata'],
    name: 'The Banyan Tree — Modern Stage Adaptation',
    description:
      'A visually arresting contemporary theatrical drama exploring memory and ambition with a live percussive score and dramatic lighting.',
    category: 'Theatre',
    city: 'Kolkata',
    price: 650,
    venue: 'Maidan Performing Arts Centre, Kolkata',
    daysFromNow: 34,
    hourUtc: 13,
    rows: 6,
    cols: 12,
    imageUrl: 'https://images.unsplash.com/photo-1507676184212-d03ab07a01bf?w=800',
  },
  {
    slug: 'jaipur-heritage-folk-sufi-nights',
    name: 'Jaipur Heritage Folk & Sufi Nights',
    description:
      'Traditional Rajasthani folk ensembles, Sufi vocalists, classical puppet theatre, and artisan craft bazaars inside an open-air courtyard venue.',
    category: 'Festival',
    city: 'Jaipur',
    price: 1100,
    venue: 'Pink City Cultural Courtyard, Jaipur',
    daysFromNow: 39,
    hourUtc: 13,
    rows: 8,
    cols: 10,
    imageUrl: 'https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800',
  },
  {
    slug: 'imperial-courtyard-stage-musical-mumbai',
    legacySlugs: ['mughal-e-azam-broadway-mumbai'],
    name: 'The Imperial Courtyard: Grand Stage Musical',
    description:
      'Grand theatrical spectacle featuring live classical choreography, opulent handwoven costumes, and an original orchestral score.',
    category: 'Theatre',
    city: 'Mumbai',
    price: 2499,
    venue: 'Nariman Point Performing Arts Centre, Mumbai',
    daysFromNow: 44,
    hourUtc: 14,
    rows: 8,
    cols: 12,
    imageUrl: 'https://images.unsplash.com/photo-1518834107812-67b0b7c58434?w=800',
  },
  {
    slug: 'india-indie-game-expo-bengaluru',
    name: 'India Indie Game Dev & Design Expo',
    description:
      'Playtest 40+ unreleased Indian indie titles, attend shader and narrative design talks, and network with game studios.',
    category: 'Conference',
    city: 'Bengaluru',
    price: 1799,
    venue: 'Whitefield Tech Exhibition Hall, Bengaluru',
    daysFromNow: 49,
    hourUtc: 5,
    rows: 8,
    cols: 10,
    imageUrl: 'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800',
  },
  {
    slug: 'rohan-deshmukh-late-night-laughs-delhi',
    legacySlugs: ['abhishek-upmanyu-toxic-delhi'],
    name: 'Rohan Deshmukh: Late Night Laughs Delhi',
    description:
      'Brand-new 90-minute stand-up comedy hour packed with razor-sharp crowd work, relatable chaos, and rapid-fire punchlines.',
    category: 'Comedy',
    city: 'Delhi',
    price: 1199,
    venue: 'Hauz Khas Comedy Theatre, New Delhi',
    daysFromNow: 54,
    hourUtc: 14,
    rows: 8,
    cols: 12,
    imageUrl: 'https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=800',
  },
  {
    slug: 'deccan-meadow-acoustic-indie-pune',
    legacySlugs: ['nh7-acoustic-indie-pune'],
    name: 'Deccan Meadow Acoustic Indie Evening',
    description:
      'Intimate sunset lawns featuring independent singer-songwriters, vinyl listening corners, and craft beverage bars.',
    category: 'Music',
    city: 'Pune',
    price: 1599,
    venue: 'Viman Nagar Open Lawns, Pune',
    daysFromNow: 59,
    hourUtc: 12,
    rows: 10,
    cols: 10,
    imageUrl: 'https://images.unsplash.com/photo-1501281668745-f7f57925c3b4?w=800',
  },
  {
    slug: 'nizami-biryani-chai-hyderabad',
    name: 'Nizami Royal Biryani & Chai Tasting Trail',
    description:
      'Curated culinary showcase celebrating slow-cooked Deccani dum biryanis, Irani chai pairings, and heritage sweet-makers.',
    category: 'Food',
    city: 'Hyderabad',
    price: 799,
    venue: 'Charminar Culinary Courtyard, Hyderabad',
    daysFromNow: 64,
    hourUtc: 12,
    rows: 6,
    cols: 10,
    imageUrl: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=800',
  },
  {
    slug: 'junior-robotics-space-chennai',
    name: 'Junior Robotics & Space Planetarium Carnival',
    description:
      'Interactive family weekend with telescope stargazing, beginner robot-building zones, and live science magic demonstrations for kids aged 6–14.',
    category: 'Family',
    city: 'Chennai',
    price: 550,
    venue: 'Adyar Science & Planetarium Lawns, Chennai',
    daysFromNow: 70,
    hourUtc: 5,
    rows: 5,
    cols: 8,
    imageUrl: 'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800',
  },
  {
    slug: 'kolkata-midnight-half-marathon',
    name: 'Kolkata Midnight Half Marathon & Expo',
    description:
      'Timed 21K, 10K, and 5K floodlit stadium-to-avenue run complete with finisher medals, hydration zones, and recovery brunch.',
    category: 'Sports',
    city: 'Kolkata',
    price: 950,
    venue: 'Salt Lake Stadium Arena, Kolkata',
    daysFromNow: 76,
    hourUtc: 16,
    rows: 10,
    cols: 12,
    imageUrl: 'https://images.unsplash.com/photo-1461896836934-ffe607ba8211?w=800',
  },
  {
    slug: 'specialty-pourover-coffee-ahmedabad',
    name: 'Specialty Pour-Over Coffee & Latte Art Lab',
    description:
      'Small-group sensory cupping and pour-over brewing workshop featuring single-estate micro-lots and free-pour latte techniques.',
    category: 'Workshop',
    city: 'Ahmedabad',
    price: 850,
    venue: 'Sindhu Bhavan Roastery, Ahmedabad',
    daysFromNow: 82,
    hourUtc: 6,
    rows: 5,
    cols: 6,
    imageUrl: 'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?w=800',
  },
  {
    slug: 'konkan-seafood-heritage-goa',
    name: 'Konkan Coastal Seafood & Heritage Fest',
    description:
      'Beachfront celebration of Goan coastal kitchens, live brass bands, spice walks, and sunset chef cook-offs.',
    category: 'Food',
    city: 'Goa',
    price: 1250,
    venue: 'Miramar Beach Promenade, Panaji, Goa',
    daysFromNow: 89,
    hourUtc: 12,
    rows: 6,
    cols: 10,
    imageUrl: 'https://images.unsplash.com/photo-1504674900247-0877df9cc836?w=800',
  },
  {
    slug: 'royal-puppetry-magic-jaipur',
    name: 'Royal Puppetry, Magic & Storytelling Gala',
    description:
      'Delightful family evening blending traditional Kathputli string puppetry, illusionist acts, and interactive folktales for all ages.',
    category: 'Family',
    city: 'Jaipur',
    price: 450,
    venue: 'Amer Courtyard Cultural Arena, Jaipur',
    daysFromNow: 96,
    hourUtc: 12,
    rows: 6,
    cols: 8,
    imageUrl: 'https://images.unsplash.com/photo-1513151233558-d860c5398176?w=800',
  },
  {
    slug: 'mumbai-pro-badminton-finals',
    name: 'Mumbai Pro Badminton Invitational Finals',
    description:
      'Top national and international shuttlers face off in high-speed singles and doubles finals inside a premier indoor arena.',
    category: 'Sports',
    city: 'Mumbai',
    price: 1399,
    venue: 'Worli Indoor Sports Arena, Mumbai',
    daysFromNow: 104,
    hourUtc: 12,
    rows: 8,
    cols: 12,
    imageUrl: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?w=800',
  },
  {
    slug: 'typescript-genai-bootcamp-bengaluru',
    name: 'Full-Stack TypeScript & GenAI Hands-On Bootcamp',
    description:
      'Weekend intensive workshop building production-ready streaming AI apps, evaluation pipelines, and type-safe APIs from scratch.',
    category: 'Workshop',
    city: 'Bengaluru',
    price: 1999,
    venue: 'Indiranagar Makerspace Hub, Bengaluru',
    daysFromNow: 112,
    hourUtc: 5,
    rows: 5,
    cols: 8,
    imageUrl: 'https://images.unsplash.com/photo-1517245386807-bb43f82c33c4?w=800',
  },
];

const generateSeats = (
  eventId: mongoose.Types.ObjectId,
  rowCount: number,
  colCount: number
): Array<{ eventId: mongoose.Types.ObjectId; seatNumber: string; status: 'available' }> => {
  const seats: Array<{ eventId: mongoose.Types.ObjectId; seatNumber: string; status: 'available' }> = [];

  for (let r = 0; r < rowCount; r++) {
    const rowLetter = String.fromCharCode(65 + r); // A, B, C...
    for (let col = 1; col <= colCount; col++) {
      seats.push({
        eventId,
        seatNumber: `${rowLetter}${col}`,
        status: 'available',
      });
    }
  }

  return seats;
};

async function dropUnusedTextIndexes(): Promise<void> {
  const indexes = await Event.collection.indexes();
  for (const idx of indexes) {
    if (idx.name && idx.textIndexVersion !== undefined) {
      await Event.collection.dropIndex(idx.name);
      console.log(`🧹 Dropped unused text index: ${idx.name}`);
    }
  }
}

async function seed(): Promise<void> {
  const isReset = process.argv.includes('--reset');

  await mongoose.connect(MONGO_URI);
  console.log('✅ Connected to MongoDB');

  if (isReset) {
    console.log('⚠️  RESET MODE (--reset): wiping Users, Reservations, Bookings, Seats, and Events...');
    await Promise.all([
      Booking.deleteMany({}),
      Reservation.deleteMany({}),
      Seat.deleteMany({}),
      Event.deleteMany({}),
      User.deleteMany({}),
    ]);
    console.log('🗑️  Existing collections cleared.');
  } else {
    console.log('🌱 Running safe upsert seed (preserving existing users, bookings, and seats)...');
  }

  const demoEmail = 'demo@vayora.app';
  const existingDemo = await User.findOne({ email: demoEmail });
  if (!existingDemo) {
    await User.create({
      name: 'Demo User',
      email: demoEmail,
      password: 'Demo@1234',
    });
    console.log('  ✓ Created demo user: demo@vayora.app');
  }

  await dropUnusedTextIndexes();

  let createdCount = 0;
  let updatedCount = 0;
  let renamedCount = 0;
  const now = new Date();

  for (const spec of SEED_EVENTS) {
    const totalSeats = spec.rows * spec.cols;
    const slugCandidates = [spec.slug, ...(spec.legacySlugs ?? [])];
    const existing = await Event.findOne({
      $or: [{ slug: { $in: slugCandidates } }, { name: spec.name }],
    });

    if (existing) {
      const wasRenamed = existing.name !== spec.name || existing.slug !== spec.slug;
      const previousName = existing.name;

      existing.name = spec.name;
      existing.slug = spec.slug;
      existing.category = spec.category;
      existing.city = spec.city;
      existing.price = spec.price;
      existing.description = spec.description;
      existing.venue = spec.venue;
      existing.imageUrl = spec.imageUrl;

      // Only shift past dates forward so historical test events stay visible in upcoming list
      if (existing.dateTime < now) {
        existing.dateTime = futureDate(spec.daysFromNow, spec.hourUtc);
      }

      await existing.save();

      if (wasRenamed) {
        console.log(`  ↻ Renamed "${previousName}" → "${existing.name}" (seats/bookings preserved)`);
        renamedCount++;
      }

      const existingSeatCount = await Seat.countDocuments({ eventId: existing._id });
      if (existingSeatCount === 0) {
        const seats = generateSeats(existing._id as mongoose.Types.ObjectId, spec.rows, spec.cols);
        await Seat.insertMany(seats);
        console.log(`  ✓ Restored missing ${seats.length} seats for "${existing.name}"`);
      }

      updatedCount++;
    } else {
      const event = await Event.create({
        name: spec.name,
        slug: spec.slug,
        description: spec.description,
        category: spec.category,
        city: spec.city,
        price: spec.price,
        venue: spec.venue,
        dateTime: futureDate(spec.daysFromNow, spec.hourUtc),
        totalSeats,
        imageUrl: spec.imageUrl,
      });

      const seats = generateSeats(event._id as mongoose.Types.ObjectId, spec.rows, spec.cols);
      await Seat.insertMany(seats);
      console.log(`  ✓ Created "${event.name}" (${spec.city} · ${spec.category} · ₹${spec.price} · ${seats.length} seats)`);
      createdCount++;
    }
  }

  const totalEvents = await Event.countDocuments();
  const totalSeats = await Seat.countDocuments();
  console.log('');
  console.log(
    `✅ Seed complete! Created: ${createdCount}, Upserted existing: ${updatedCount}, Renamed in-place: ${renamedCount}.`
  );
  console.log(`   Database now has ${totalEvents} events and ${totalSeats} seats.`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('❌ Seed failed:', err);
  process.exit(1);
});
