require('dotenv').config({ quiet: true });

const mongoose = require('mongoose');
const Furniture = require('../models/Furniture');

const sampleFurniture = [
  {
    name: 'Midnight Lounge Chair',
    description: 'A deep-buttoned lounge chair with generous cushioning for a comfortable reading corner.',
    price: 349.99,
    category: 'Chair',
    image: '/images/blog-img2.png',
    isReserved: false,
  },
  {
    name: 'Heritage Side Table',
    description: 'A compact wooden side table with two drawers and classic turned legs.',
    price: 219.5,
    category: 'Table',
    image: '/images/blog-img3.png',
    isReserved: true,
  },
  {
    name: 'Terracotta Conversation Sofa',
    description: 'A three-seat conversation sofa with supportive cushions and integrated side surfaces.',
    price: 899,
    category: 'Sofa',
    image: '/images/blog-img1.png',
    isReserved: false,
  },
  {
    name: 'Classic Leather Sofa Set',
    description: 'A coordinated black leather sofa set designed for a welcoming living room.',
    price: 1499.99,
    category: 'Sofa',
    image: '/images/banner-img.png',
    isReserved: true,
  },
  {
    name: 'Walnut Round Table',
    description: 'An elegant round walnut table with a detailed frame and warm traditional finish.',
    price: 629,
    category: 'Table',
    image: '/images/banner-img1.png',
    isReserved: false,
  },
  {
    name: 'Entryway Storage Cabinet',
    description: 'A built-in style storage cabinet with open shelving, drawers, and a comfortable bench.',
    price: 1199,
    category: 'Cabinet',
    image: '/images/img-1.png',
    isReserved: false,
  },
];

const seedFurniture = async () => {
  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is not configured in .env.');
  }

  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
    });

    const sampleNames = sampleFurniture.map((furniture) => furniture.name);

    await Furniture.deleteMany({ name: { $in: sampleNames } });
    const insertedFurniture = await Furniture.insertMany(sampleFurniture);

    console.log(`Successfully seeded ${insertedFurniture.length} furniture records.`);
  } finally {
    await mongoose.disconnect();
  }
};

seedFurniture().catch((error) => {
  console.error(`Furniture seed error: ${error.message}`);
  process.exitCode = 1;
});
