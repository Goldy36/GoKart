import 'dotenv/config';
import { connectDB } from './src/config/db.js';
import Restaurant from './src/models/Restaurant.js';

async function getRestaurantIds() {
  try {
    await connectDB();
    
    const restaurants = await Restaurant.find().select('_id name portalLoginId').lean();
    
    console.log('\n=== RESTAURANT IDs AND PORTAL LOGIN IDs ===\n');
    
    restaurants.forEach((r, index) => {
      console.log(`${index + 1}. ${r.name}`);
      console.log(`   MongoDB ID: ${r._id}`);
      console.log(`   Portal ID:  ${r.portalLoginId || 'Not Generated'}`);
      console.log('');
    });
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

getRestaurantIds();
