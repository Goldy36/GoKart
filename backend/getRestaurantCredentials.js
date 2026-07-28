import 'dotenv/config';
import { connectDB } from './src/config/db.js';
import Restaurant from './src/models/Restaurant.js';
import User from './src/models/User.js';

async function getRestaurantCredentials() {
  try {
    await connectDB();
    
    const restaurants = await Restaurant.find()
      .select('_id name owner portalLoginId')
      .populate('owner', 'email name')
      .lean();
    
    console.log('\n=== RESTAURANT LOGIN CREDENTIALS ===\n');
    
    restaurants.forEach((r, index) => {
      console.log(`${index + 1}. ${r.name}`);
      console.log(`   MongoDB ID:     ${r._id}`);
      console.log(`   Portal ID:      ${r.portalLoginId || 'Not Generated'}`);
      console.log(`   Owner Email:    ${r.owner?.email || 'N/A'}`);
      console.log(`   Owner Password: Owner@123`);
      console.log('');
    });
    
    process.exit(0);
  } catch (error) {
    console.error('Error:', error.message);
    process.exit(1);
  }
}

getRestaurantCredentials();
