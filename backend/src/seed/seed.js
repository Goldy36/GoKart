import { randomBytes } from "node:crypto";
import "dotenv/config";
import mongoose from "mongoose";
import { connectDB } from "../config/db.js";
import User from "../models/User.js";
import Restaurant from "../models/Restaurant.js";
import FoodItem from "../models/FoodItem.js";
import Review from "../models/Review.js";

const HD = {
  biryani:
    "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?q=80&w=1400&auto=format&fit=crop",
  pizza:
    "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=1400&auto=format&fit=crop",
  noodles:
    "https://images.unsplash.com/photo-1585032226651-759b368d7246?q=80&w=1400&auto=format&fit=crop",
  burger:
    "https://images.unsplash.com/photo-1571091718767-18b5b1457add?q=80&w=1400&auto=format&fit=crop",
  salad:
    "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1400&auto=format&fit=crop",
  pasta:
    "https://images.unsplash.com/photo-1645112411341-6c4fd023882c?q=80&w=1400&auto=format&fit=crop"
};

const seed = async () => {
  if (process.env.NODE_ENV === "production" || !/^mongodb:\/\/(localhost|127\.0\.0\.1)[:/]/.test(process.env.MONGO_URI)) throw new Error("Demo seed requires a local development database");
  await connectDB();

  await Promise.all([User.deleteMany({}), Restaurant.deleteMany({}), FoodItem.deleteMany({}), Review.deleteMany({})]);

  const admin = await User.create({
    name: "GoKart Admin",
    email: "admin@gokart.com",
    password: randomBytes(24).toString("base64url"),
    role: "admin"
  });

  const owner1 = await User.create({
    name: "Spice Hub Owner",
    email: "owner1@gokart.com",
    password: "Owner@123",
    role: "restaurantOwner"
  });

  const owner2 = await User.create({
    name: "Urban Bites Owner",
    email: "owner2@gokart.com",
    password: "Owner@123",
    role: "restaurantOwner"
  });

  const owner3 = await User.create({
    name: "Wok Republic Owner",
    email: "owner3@gokart.com",
    password: "Owner@123",
    role: "restaurantOwner"
  });

  const owner4 = await User.create({
    name: "Coastal Pot Owner",
    email: "owner4@gokart.com",
    password: "Owner@123",
    role: "restaurantOwner"
  });

  const owner5 = await User.create({
    name: "Green Fork Owner",
    email: "owner5@gokart.com",
    password: "Owner@123",
    role: "restaurantOwner"
  });

  const owner6 = await User.create({
    name: "Spice Symphony Owner",
    email: "owner6@gokart.com",
    password: "Owner@123",
    role: "restaurantOwner"
  });

  const owner7 = await User.create({
    name: "Olive & Oven Owner",
    email: "owner7@gokart.com",
    password: "Owner@123",
    role: "restaurantOwner"
  });

  const owner8 = await User.create({
    name: "Saffron Table Owner",
    email: "owner8@gokart.com",
    password: "Owner@123",
    role: "restaurantOwner"
  });

  const user = await User.create({
    name: "Demo User",
    email: "user@gokart.com",
    password: "User@123",
    role: "user",
    addresses: [
      {
        label: "Home",
        line1: "221B Baker Street",
        city: "Bengaluru",
        state: "Karnataka",
        zipCode: "560001",
        lat: 12.9716,
        lng: 77.5946
      }
    ]
  });

  const user2 = await User.create({
    name: "Aarav Kapoor",
    email: "user2@gokart.com",
    password: "User@123",
    role: "user",
    addresses: [
      {
        label: "Office",
        line1: "44 Residency Road",
        city: "Bengaluru",
        state: "Karnataka",
        zipCode: "560025",
        lat: 12.9692,
        lng: 77.6101
      }
    ]
  });

  const user3 = await User.create({
    name: "Meera Iyer",
    email: "user3@gokart.com",
    password: "User@123",
    role: "user",
    addresses: [
      {
        label: "Home",
        line1: "12 Koramangala 5th Block",
        city: "Bengaluru",
        state: "Karnataka",
        zipCode: "560095",
        lat: 12.9352,
        lng: 77.6245
      }
    ]
  });

  const rest1 = await Restaurant.create({
    owner: owner1._id,
    name: "Spice Hub",
    description: "Indian comfort food and spicy delights.",
    image: HD.biryani,
    cuisines: ["Indian", "Biryani"],
    rating: 4.6,
    avgDeliveryTime: 30,
    minOrder: 149,
    address: "MG Road, Bengaluru",
    lat: 12.9758,
    lng: 77.6056
  });

  const rest2 = await Restaurant.create({
    owner: owner2._id,
    name: "Urban Bites",
    description: "Fast food, fusion, and weekend cravings.",
    image: HD.pizza,
    cuisines: ["Fast Food", "Italian", "Chinese"],
    rating: 4.4,
    avgDeliveryTime: 28,
    minOrder: 129,
    address: "Indiranagar, Bengaluru",
    lat: 12.9784,
    lng: 77.6408
  });

  const rest3 = await Restaurant.create({
    owner: owner3._id,
    name: "Wok Republic",
    description: "Pan-Asian bowls, noodles, and stir-fries.",
    image: HD.noodles,
    cuisines: ["Chinese", "Thai", "Pan Asian"],
    rating: 4.7,
    avgDeliveryTime: 26,
    minOrder: 159,
    address: "Koramangala, Bengaluru",
    lat: 12.9352,
    lng: 77.6245
  });

  const rest4 = await Restaurant.create({
    owner: owner4._id,
    name: "Coastal Pot",
    description: "Coastal curries, seafood grills, and rice combos.",
    image: "https://images.unsplash.com/photo-1559847844-5315695dadae?q=80&w=1400&auto=format&fit=crop",
    cuisines: ["Coastal", "Seafood", "South Indian"],
    rating: 4.6,
    avgDeliveryTime: 34,
    minOrder: 199,
    address: "HSR Layout, Bengaluru",
    lat: 12.9116,
    lng: 77.6474
  });

  const rest5 = await Restaurant.create({
    owner: owner5._id,
    name: "Green Fork",
    description: "Healthy bowls, salads, wraps, and smoothies.",
    image: HD.salad,
    cuisines: ["Healthy", "Salads", "Continental"],
    rating: 4.6,
    avgDeliveryTime: 24,
    minOrder: 139,
    address: "Whitefield, Bengaluru",
    lat: 12.9698,
    lng: 77.7499
  });

  const rest6 = await Restaurant.create({
    owner: owner6._id,
    name: "Spice Symphony",
    description: "North Indian signatures, kebabs, and rich curries.",
    image: "https://images.unsplash.com/photo-1559339352-11d035aa65de?q=80&w=1200&auto=format&fit=crop",
    cuisines: ["North Indian", "Kebabs"],
    rating: 4.9,
    avgDeliveryTime: 29,
    minOrder: 179,
    address: "JP Nagar, Bengaluru",
    lat: 12.9081,
    lng: 77.5853
  });

  const rest7 = await Restaurant.create({
    owner: owner7._id,
    name: "Olive & Oven",
    description: "Italian and continental comfort classics.",
    image: "https://images.unsplash.com/photo-1424847651672-bf20a4b0982b?q=80&w=1200&auto=format&fit=crop",
    cuisines: ["Italian", "Continental"],
    rating: 4.8,
    avgDeliveryTime: 31,
    minOrder: 199,
    address: "Brigade Road, Bengaluru",
    lat: 12.9719,
    lng: 77.6079
  });

  const rest8 = await Restaurant.create({
    owner: owner8._id,
    name: "Saffron Table",
    description: "Modern Indian plates and chef specials.",
    image: "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?q=80&w=1200&auto=format&fit=crop",
    cuisines: ["Modern Indian", "Indian"],
    rating: 4.8,
    avgDeliveryTime: 27,
    minOrder: 189,
    address: "Malleshwaram, Bengaluru",
    lat: 13.0067,
    lng: 77.5663
  });

  const foods = await FoodItem.insertMany([
    {
      restaurant: rest1._id,
      name: "Hyderabadi Chicken Biryani",
      description: "Aromatic basmati, slow-cooked chicken, saffron notes.",
      image: HD.biryani,
      price: 289,
      cuisine: "Indian",
      tasteTags: ["spicy", "comfort", "indian"],
      moodTags: ["happy", "stressed"],
      rating: 4.7
    },
    {
      restaurant: rest1._id,
      name: "Protein Kebab Salad Bowl",
      description: "Lean protein, greens, mint yogurt dressing.",
      image: HD.salad,
      price: 249,
      cuisine: "Healthy",
      tasteTags: ["healthy", "light", "protein"],
      moodTags: ["tired", "happy"],
      rating: 4.5
    },
    {
      restaurant: rest2._id,
      name: "Margherita Pizza",
      description: "Classic tomato, mozzarella and basil.",
      image: "https://images.unsplash.com/photo-1598023696416-0193a0bcd302?q=80&w=1200&auto=format&fit=crop",
      price: 249,
      cuisine: "Italian",
      tasteTags: ["cheesy", "italian"],
      moodTags: ["happy", "bored"],
      rating: 4.6
    },
    {
      restaurant: rest2._id,
      name: "Farmhouse Pizza",
      description: "Loaded farmhouse pizza with veggies.",
      image: "https://images.unsplash.com/photo-1513104890138-7c749659a591?q=80&w=1200&auto=format&fit=crop",
      price: 279,
      cuisine: "Italian",
      tasteTags: ["cheesy", "comfort"],
      moodTags: ["happy"],
      rating: 4.5
    },
    {
      restaurant: rest2._id,
      name: "Pepper Paneer Pizza",
      description: "Paneer cubes, peppers, and spicy sauce.",
      image: "https://images.unsplash.com/photo-1604382355076-af4b0eb60143?q=80&w=1200&auto=format&fit=crop",
      price: 289,
      cuisine: "Italian",
      tasteTags: ["spicy", "cheesy"],
      moodTags: ["happy", "stressed"],
      rating: 4.5
    },
    {
      restaurant: rest2._id,
      name: "Tandoori Momos",
      description: "Smoky momos tossed in tandoori masala.",
      image: "https://images.unsplash.com/photo-1626082927389-6cd097cdc6ec?q=80&w=1200&auto=format&fit=crop",
      price: 179,
      cuisine: "Street Food",
      tasteTags: ["spicy", "snacks"],
      moodTags: ["bored", "happy"],
      rating: 4.4
    },
    {
      restaurant: rest2._id,
      name: "Steamed Veg Momos",
      description: "Soft steamed momos with veggie filling.",
      image: "https://www.iwmbuzz.com/wp-content/uploads/2022/01/the-easiest-way-to-prepare-delicious-chicken-cheese-momo.jpg",
      price: 169,
      cuisine: "Street Food",
      tasteTags: ["light", "snacks"],
      moodTags: ["calm", "happy"],
      rating: 4.4
    },
    {
      restaurant: rest2._id,
      name: "Cheese Corn Momos",
      description: "Creamy cheese and corn stuffed momos.",
      image: "https://musteatfood.com/wp-content/uploads/2025/05/Chicken-Cheese-Momo-with-Herbs.jpg",
      price: 189,
      cuisine: "Street Food",
      tasteTags: ["cheesy", "snacks"],
      moodTags: ["happy", "bored"],
      rating: 4.6
    },
    {
      restaurant: rest2._id,
      name: "Butter Chicken",
      description: "Creamy tomato-based classic butter chicken.",
      image: "https://tse2.mm.bing.net/th/id/OIP.JK5NaVyloMQFazIWJJ_lRwHaLF?cb=thfvnextfalcon&rs=1&pid=ImgDetMain&o=7&rm=3",
      price: 320,
      cuisine: "Indian",
      tasteTags: ["rich", "comfort", "indian"],
      moodTags: ["happy", "stressed"],
      rating: 4.9
    },
    {
      restaurant: rest2._id,
      name: "Chicken Biryani",
      description: "Fragrant rice layered with juicy chicken.",
      image: "https://wallpaperaccess.com/full/1972917.jpg",
      price: 280,
      cuisine: "Indian",
      tasteTags: ["spicy", "comfort", "indian"],
      moodTags: ["happy", "hungry"],
      rating: 4.8
    },
    {
      restaurant: rest2._id,
      name: "Schezwan Noodles",
      description: "Hot and spicy noodles with veggies.",
      image: "https://images.unsplash.com/photo-1617093727343-374698b1b08d?q=80&w=1200&auto=format&fit=crop",
      price: 210,
      cuisine: "Chinese",
      tasteTags: ["spicy", "fast food"],
      moodTags: ["bored", "stressed"],
      rating: 4.7
    },
    {
      restaurant: rest2._id,
      name: "Paneer Tikka",
      description: "Chargrilled paneer with smoky spices.",
      image: "https://www.indianveggiedelight.com/wp-content/uploads/2021/08/air-fryer-paneer-tikka-featured.jpg",
      price: 260,
      cuisine: "Indian",
      tasteTags: ["spicy", "protein"],
      moodTags: ["happy"],
      rating: 4.8
    },
    {
      restaurant: rest2._id,
      name: "Masala Dosa",
      description: "Crispy dosa with masala potato filling.",
      image: "https://tse4.mm.bing.net/th/id/OIP.BJwK1TGMGt8oxpDDN14FVwHaHa?cb=thfvnextfalcon&rs=1&pid=ImgDetMain&o=7&rm=3",
      price: 150,
      cuisine: "South Indian",
      tasteTags: ["savory", "light"],
      moodTags: ["calm", "happy"],
      rating: 4.7
    },
    {
      restaurant: rest2._id,
      name: "Dal Makhani",
      description: "Slow-cooked black lentils in creamy gravy.",
      image: "https://tse1.mm.bing.net/th/id/OIP.kEXgEnNOftqKuXi_QtEydgHaHa?cb=thfvnextfalcon&rs=1&pid=ImgDetMain&o=7&rm=3",
      price: 210,
      cuisine: "Indian",
      tasteTags: ["comfort", "indian"],
      moodTags: ["happy", "tired"],
      rating: 4.5
    },
    {
      restaurant: rest2._id,
      name: "Chole Bhature",
      description: "Punjabi chole served with fluffy bhature.",
      image: "https://static.vecteezy.com/system/resources/previews/015/933/043/large_2x/chole-bhature-is-a-north-indian-food-dish-a-combination-of-chana-masala-and-bhatura-or-puri-free-photo.jpg",
      price: 170,
      cuisine: "Indian",
      tasteTags: ["spicy", "street food"],
      moodTags: ["happy", "bored"],
      rating: 4.6
    },
    {
      restaurant: rest2._id,
      name: "Hakka Noodles",
      description: "Wok-tossed hakka noodles with sauces.",
      image: "https://www.whiskaffair.com/wp-content/uploads/2020/03/Hakka-Noodles-2-3.jpg",
      price: 210,
      cuisine: "Chinese",
      tasteTags: ["umami", "fast food"],
      moodTags: ["bored", "happy"],
      rating: 4.5
    },
    {
      restaurant: rest2._id,
      name: "Veg Fried Rice",
      description: "Classic fried rice loaded with vegetables.",
      image: "https://tse1.mm.bing.net/th/id/OIP.Fcx8uUc8_SGPkWPdCPaRFAHaHa?cb=thfvnextfalcon&w=1200&h=1200&rs=1&pid=ImgDetMain&o=7&rm=3",
      price: 190,
      cuisine: "Chinese",
      tasteTags: ["light", "fast food"],
      moodTags: ["happy", "tired"],
      rating: 4.4
    },
    {
      restaurant: rest2._id,
      name: "Tandoori Chicken",
      description: "Smoky roasted chicken with tandoori spices.",
      image: "https://ladysavor.com/wp-content/uploads/2025/04/Tandoori-Chicken-Recipe-758x948.jpg",
      price: 340,
      cuisine: "Indian",
      tasteTags: ["spicy", "protein"],
      moodTags: ["happy", "stressed"],
      rating: 4.8
    },
    {
      restaurant: rest2._id,
      name: "Chicken Shawarma",
      description: "Juicy shawarma rolled with sauces.",
      image: "https://1.bp.blogspot.com/-Lmxxa3snXOw/Xul3v_eFFPI/AAAAAAAA0T4/CwazWI4hxPUgaOPnUuElIKFu-uXMIibRgCLcBGAsYHQ/s1600/DSC07980.jpg",
      price: 220,
      cuisine: "Arabian",
      tasteTags: ["savory", "fast food"],
      moodTags: ["bored", "happy"],
      rating: 4.6
    },
    {
      restaurant: rest2._id,
      name: "Mutton Rogan Josh",
      description: "Kashmiri style mutton curry.",
      image: "https://tse2.mm.bing.net/th/id/OIP.e5rhS3LwatOwGTOZ85MiawHaHa?cb=thfvnextfalcon&rs=1&pid=ImgDetMain&o=7&rm=3",
      price: 360,
      cuisine: "Indian",
      tasteTags: ["rich", "spicy"],
      moodTags: ["happy"],
      rating: 4.7
    },
    {
      restaurant: rest2._id,
      name: "Palak Paneer",
      description: "Paneer cubes in spinach gravy.",
      image: "https://tse4.mm.bing.net/th/id/OIP.2TgMlJkP-e98OfieQdAKrwHaHa?cb=thfvnextfalcon&rs=1&pid=ImgDetMain&o=7&rm=3",
      price: 240,
      cuisine: "Indian",
      tasteTags: ["healthy", "comfort"],
      moodTags: ["calm", "happy"],
      rating: 4.5
    },
    {
      restaurant: rest2._id,
      name: "Pav Bhaji",
      description: "Spiced mashed veggies with buttery pav.",
      image: "https://preview.redd.it/pav-bhaji-delicious-pav-bhaji-recipe-v0-379r3v3ss7fa1.jpg?auto=webp&s=5e788a8e3f04bc076f8f26eee934083f04fb75f5",
      price: 160,
      cuisine: "Street Food",
      tasteTags: ["spicy", "street food"],
      moodTags: ["happy", "bored"],
      rating: 4.6
    },
    {
      restaurant: rest2._id,
      name: "Idli Sambar",
      description: "Soft idlis served with sambar and chutney.",
      image: "https://static.vecteezy.com/system/resources/previews/015/933/612/large_2x/idly-sambar-or-idli-with-sambhar-and-green-red-chutney-popular-south-indian-breakfast-free-photo.jpg",
      price: 120,
      cuisine: "South Indian",
      tasteTags: ["light", "healthy"],
      moodTags: ["calm", "tired"],
      rating: 4.4
    },
    {
      restaurant: rest2._id,
      name: "Kadai Paneer",
      description: "Paneer in tangy tomato kadai masala.",
      image: "https://tse4.mm.bing.net/th/id/OIP.mHaWku0S_NdT-oJnPqwepAHaHa?cb=thfvnextfalcon&w=1024&h=1024&rs=1&pid=ImgDetMain&o=7&rm=3",
      price: 270,
      cuisine: "Indian",
      tasteTags: ["spicy", "comfort"],
      moodTags: ["happy"],
      rating: 4.5
    },
    {
      restaurant: rest2._id,
      name: "Fish Curry",
      description: "Traditional fish curry with robust spices.",
      image: "https://amazingfoodanddrink.com/wp-content/uploads/2025/03/Best-Fish-Curry-Recipe-with-Coconut-or-Spicy-Variations-5.jpg",
      price: 330,
      cuisine: "Coastal",
      tasteTags: ["spicy", "seafood"],
      moodTags: ["happy", "adventurous"],
      rating: 4.6
    },
    {
      restaurant: rest2._id,
      name: "Chicken Korma",
      description: "Mildly spiced creamy chicken korma.",
      image: "https://insanelygoodrecipes.com/wp-content/uploads/2024/10/chicken-korma-2.jpg",
      price: 310,
      cuisine: "Indian",
      tasteTags: ["rich", "comfort"],
      moodTags: ["happy", "tired"],
      rating: 4.7
    },
    {
      restaurant: rest2._id,
      name: "Samosa Chaat",
      description: "Crispy samosa topped with chutneys and curd.",
      image: "https://allwaysdelicious.com/wp-content/uploads/2022/10/samosa-chaat-sq-1-1024x1024.jpg",
      price: 140,
      cuisine: "Street Food",
      tasteTags: ["tangy", "spicy"],
      moodTags: ["bored", "happy"],
      rating: 4.5
    },
    {
      restaurant: rest2._id,
      name: "Gulab Jamun",
      description: "Soft milk dumplings soaked in sugar syrup.",
      image: "https://tse2.mm.bing.net/th/id/OIP.povaUd1_FMyb0x0mjclU8gHaHY?cb=thfvnextfalcon&rs=1&pid=ImgDetMain&o=7&rm=3",
      price: 130,
      cuisine: "Dessert",
      tasteTags: ["sweet", "dessert"],
      moodTags: ["sad", "happy"],
      rating: 4.8
    },
    {
      restaurant: rest3._id,
      name: "Kung Pao Chicken",
      description: "Spicy Sichuan chicken with peanuts and peppers.",
      image: "https://images.unsplash.com/photo-1525755662778-989d0524087e?q=80&w=1400&auto=format&fit=crop",
      price: 295,
      cuisine: "Chinese",
      tasteTags: ["spicy", "umami"],
      moodTags: ["stressed", "happy"],
      rating: 4.8
    },
    {
      restaurant: rest3._id,
      name: "Thai Green Curry Bowl",
      description: "Coconut green curry with jasmine rice.",
      image: "https://images.unsplash.com/photo-1455619452474-d2be8b1e70cd?q=80&w=1400&auto=format&fit=crop",
      price: 310,
      cuisine: "Thai",
      tasteTags: ["creamy", "herby", "comfort"],
      moodTags: ["calm", "tired"],
      rating: 4.7
    },
    {
      restaurant: rest3._id,
      name: "Smoky Chilli Garlic Noodles",
      description: "Wok tossed noodles with chili garlic sauce.",
      image: HD.noodles,
      price: 230,
      cuisine: "Chinese",
      tasteTags: ["spicy", "fast food"],
      moodTags: ["bored", "happy"],
      rating: 4.6
    },
    {
      restaurant: rest3._id,
      name: "Crispy Corn Pepper Salt",
      description: "Golden crispy corn tossed with pepper and herbs.",
      image: "https://images.unsplash.com/photo-1617093727343-374698b1b08d?q=80&w=1200&auto=format&fit=crop",
      price: 190,
      cuisine: "Pan Asian",
      tasteTags: ["crispy", "savory"],
      moodTags: ["party", "happy"],
      rating: 4.5
    },
    {
      restaurant: rest3._id,
      name: "Burnt Garlic Fried Rice",
      description: "Fragrant rice with burnt garlic and veggies.",
      image: "https://images.unsplash.com/photo-1603133872878-684f208fb84b?q=80&w=1400&auto=format&fit=crop",
      price: 220,
      cuisine: "Chinese",
      tasteTags: ["umami", "comfort"],
      moodTags: ["tired", "happy"],
      rating: 4.6
    },
    {
      restaurant: rest4._id,
      name: "Mangalorean Fish Curry",
      description: "Tangy coconut fish curry with steamed rice.",
      image: "https://images.unsplash.com/photo-1625944230945-1b7dd3b949ab?q=80&w=1400&auto=format&fit=crop",
      price: 340,
      cuisine: "Coastal",
      tasteTags: ["spicy", "seafood"],
      moodTags: ["adventurous", "happy"],
      rating: 4.9
    },
    {
      restaurant: rest4._id,
      name: "Prawn Ghee Roast",
      description: "Juicy prawns in fiery Mangalorean ghee roast masala.",
      image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?q=80&w=1400&auto=format&fit=crop",
      price: 390,
      cuisine: "Seafood",
      tasteTags: ["spicy", "rich"],
      moodTags: ["party", "happy"],
      rating: 4.8
    },
    {
      restaurant: rest4._id,
      name: "Neer Dosa Combo",
      description: "Soft neer dosa with veg and non-veg side options.",
      image: "https://images.unsplash.com/photo-1610192244261-3f33de3f55e8?q=80&w=1400&auto=format&fit=crop",
      price: 210,
      cuisine: "South Indian",
      tasteTags: ["light", "comfort"],
      moodTags: ["calm", "tired"],
      rating: 4.6
    },
    {
      restaurant: rest4._id,
      name: "Malabar Parotta & Chicken Curry",
      description: "Layered parotta served with spicy chicken gravy.",
      image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?q=80&w=1400&auto=format&fit=crop",
      price: 280,
      cuisine: "South Indian",
      tasteTags: ["spicy", "comfort"],
      moodTags: ["hungry", "happy"],
      rating: 4.7
    },
    {
      restaurant: rest4._id,
      name: "Lemon Coriander Crab Soup",
      description: "Light crab broth with lemon and coriander.",
      image: "https://images.unsplash.com/photo-1547592166-23ac45744acd?q=80&w=1400&auto=format&fit=crop",
      price: 260,
      cuisine: "Seafood",
      tasteTags: ["light", "savory"],
      moodTags: ["calm", "tired"],
      rating: 4.5
    },
    {
      restaurant: rest5._id,
      name: "Mediterranean Falafel Bowl",
      description: "Falafel, hummus, couscous, and fresh greens.",
      image: "https://images.unsplash.com/photo-1512621776951-a57141f2eefd?q=80&w=1400&auto=format&fit=crop",
      price: 260,
      cuisine: "Healthy",
      tasteTags: ["fresh", "protein", "healthy"],
      moodTags: ["calm", "light"],
      rating: 4.7
    },
    {
      restaurant: rest5._id,
      name: "Peri Peri Paneer Wrap",
      description: "Whole wheat wrap with paneer, lettuce, and peri sauce.",
      image: "https://images.unsplash.com/photo-1626700051175-6818013e1d4f?q=80&w=1400&auto=format&fit=crop",
      price: 220,
      cuisine: "Healthy",
      tasteTags: ["spicy", "protein"],
      moodTags: ["happy", "bored"],
      rating: 4.6
    },
    {
      restaurant: rest5._id,
      name: "Avocado Corn Salad",
      description: "Avocado, roasted corn, greens, and citrus dressing.",
      image: HD.salad,
      price: 240,
      cuisine: "Salads",
      tasteTags: ["fresh", "light", "healthy"],
      moodTags: ["calm", "tired"],
      rating: 4.5
    },
    {
      restaurant: rest5._id,
      name: "Pesto Veggie Pasta",
      description: "Whole wheat pasta tossed in basil pesto.",
      image: HD.pasta,
      price: 275,
      cuisine: "Continental",
      tasteTags: ["herby", "comfort"],
      moodTags: ["happy", "calm"],
      rating: 4.6
    },
    {
      restaurant: rest5._id,
      name: "Berry Yogurt Smoothie",
      description: "Greek yogurt smoothie blended with berries and honey.",
      image: "https://images.unsplash.com/photo-1502741224143-90386d7f8c82?q=80&w=1400&auto=format&fit=crop",
      price: 170,
      cuisine: "Beverages",
      tasteTags: ["sweet", "fresh", "healthy"],
      moodTags: ["tired", "sad"],
      rating: 4.4
    },
    {
      restaurant: rest6._id,
      name: "Lucknowi Galouti Kebab",
      description: "Melt-in-mouth kebab served with ulte tawe ka paratha.",
      image: "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?q=80&w=1400&auto=format&fit=crop",
      price: 360,
      cuisine: "North Indian",
      tasteTags: ["rich", "spicy", "protein"],
      moodTags: ["happy", "party"],
      rating: 4.9
    },
    {
      restaurant: rest6._id,
      name: "Dal Bukhara",
      description: "Slow-cooked black lentils in buttery tomato cream.",
      image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?q=80&w=1400&auto=format&fit=crop",
      price: 290,
      cuisine: "North Indian",
      tasteTags: ["comfort", "rich"],
      moodTags: ["tired", "happy"],
      rating: 4.8
    },
    {
      restaurant: rest6._id,
      name: "Butter Chicken Symphony",
      description: "Signature butter chicken finished with smoked butter.",
      image: "https://images.unsplash.com/photo-1603894584373-5ac82b2ae398?q=80&w=1400&auto=format&fit=crop",
      price: 340,
      cuisine: "North Indian",
      tasteTags: ["rich", "comfort", "spicy"],
      moodTags: ["happy", "stressed"],
      rating: 4.9
    },
    {
      restaurant: rest6._id,
      name: "Nawabi Veg Platter",
      description: "Paneer tikka, hara bhara kebab, and malai broccoli.",
      image: "https://images.unsplash.com/photo-1567188040759-fb8a883dc6d8?q=80&w=1400&auto=format&fit=crop",
      price: 320,
      cuisine: "North Indian",
      tasteTags: ["spicy", "protein"],
      moodTags: ["happy", "calm"],
      rating: 4.7
    },
    {
      restaurant: rest6._id,
      name: "Saffron Phirni",
      description: "Chilled creamy phirni infused with saffron and nuts.",
      image: "https://images.unsplash.com/photo-1589302168068-964664d93dc0?q=80&w=1400&auto=format&fit=crop",
      price: 160,
      cuisine: "Dessert",
      tasteTags: ["sweet", "dessert"],
      moodTags: ["sad", "happy"],
      rating: 4.6
    },
    {
      restaurant: rest7._id,
      name: "Truffle Mushroom Risotto",
      description: "Creamy arborio rice with truffle oil and mushrooms.",
      image: "https://images.unsplash.com/photo-1473093295043-cdd812d0e601?q=80&w=1400&auto=format&fit=crop",
      price: 380,
      cuisine: "Italian",
      tasteTags: ["creamy", "comfort"],
      moodTags: ["calm", "happy"],
      rating: 4.8
    },
    {
      restaurant: rest7._id,
      name: "Four Cheese Pizza",
      description: "Mozzarella, cheddar, parmesan, and gouda wood-fired pizza.",
      image: "https://images.unsplash.com/photo-1541745537411-b8046dc6d66c?q=80&w=1400&auto=format&fit=crop",
      price: 350,
      cuisine: "Italian",
      tasteTags: ["cheesy", "comfort"],
      moodTags: ["happy", "party"],
      rating: 4.8
    },
    {
      restaurant: rest7._id,
      name: "Herb Grilled Chicken",
      description: "Tender grilled chicken with herb butter vegetables.",
      image: "https://images.unsplash.com/photo-1532550907401-a500c9a57435?q=80&w=1400&auto=format&fit=crop",
      price: 360,
      cuisine: "Continental",
      tasteTags: ["savory", "protein"],
      moodTags: ["healthy", "happy"],
      rating: 4.7
    },
    {
      restaurant: rest7._id,
      name: "Penne Arrabbiata",
      description: "Penne pasta in spicy tomato basil sauce.",
      image: "https://images.unsplash.com/photo-1621996346565-e3dbc646d9a9?q=80&w=1400&auto=format&fit=crop",
      price: 290,
      cuisine: "Italian",
      tasteTags: ["spicy", "comfort"],
      moodTags: ["bored", "happy"],
      rating: 4.6
    },
    {
      restaurant: rest7._id,
      name: "Tiramisu Jar",
      description: "Coffee soaked sponge with mascarpone cream layers.",
      image: "https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?q=80&w=1400&auto=format&fit=crop",
      price: 210,
      cuisine: "Dessert",
      tasteTags: ["sweet", "dessert"],
      moodTags: ["sad", "romantic"],
      rating: 4.7
    },
    {
      restaurant: rest8._id,
      name: "Smoked Paneer Lababdar",
      description: "Paneer cubes in smoky tomato-cashew gravy.",
      image: "https://images.unsplash.com/photo-1631452180519-c014fe946bc7?q=80&w=1400&auto=format&fit=crop",
      price: 310,
      cuisine: "Modern Indian",
      tasteTags: ["rich", "comfort", "spicy"],
      moodTags: ["happy", "stressed"],
      rating: 4.8
    },
    {
      restaurant: rest8._id,
      name: "Tandoori Broccoli Steak",
      description: "Char-grilled broccoli steaks with hung curd glaze.",
      image: "https://images.unsplash.com/photo-1515003197210-e0cd71810b5f?q=80&w=1400&auto=format&fit=crop",
      price: 270,
      cuisine: "Modern Indian",
      tasteTags: ["healthy", "savory"],
      moodTags: ["calm", "light"],
      rating: 4.6
    },
    {
      restaurant: rest8._id,
      name: "Nalli Nihari",
      description: "Slow-braised mutton shank in aromatic nihari gravy.",
      image: "https://images.unsplash.com/photo-1546833999-b9f581a1996d?q=80&w=1400&auto=format&fit=crop",
      price: 390,
      cuisine: "Indian",
      tasteTags: ["rich", "spicy"],
      moodTags: ["happy", "hungry"],
      rating: 4.9
    },
    {
      restaurant: rest8._id,
      name: "Laccha Paratha Basket",
      description: "Flaky laccha parathas served with pickles and dip.",
      image: "https://images.unsplash.com/photo-1512058564366-18510be2db19?q=80&w=1400&auto=format&fit=crop",
      price: 170,
      cuisine: "Indian",
      tasteTags: ["comfort", "savory"],
      moodTags: ["happy", "tired"],
      rating: 4.5
    },
    {
      restaurant: rest8._id,
      name: "Rose Rabdi Kulfi",
      description: "House kulfi with rose rabdi and pistachio dust.",
      image: "https://images.unsplash.com/photo-1488477304112-4944851de03d?q=80&w=1400&auto=format&fit=crop",
      price: 190,
      cuisine: "Dessert",
      tasteTags: ["sweet", "dessert"],
      moodTags: ["happy", "romantic"],
      rating: 4.7
    }
  ]);

  const foodByName = new Map(foods.map((item) => [item.name, item]));

  await Review.insertMany([
    {
      user: user._id,
      restaurant: rest1._id,
      foodItem: foodByName.get("Hyderabadi Chicken Biryani")?._id,
      rating: 5,
      comment: "Perfect spice balance and portion size. Ordered twice this week."
    },
    {
      user: user2._id,
      restaurant: rest1._id,
      foodItem: foodByName.get("Protein Kebab Salad Bowl")?._id,
      rating: 4,
      comment: "Fresh and filling, great post-workout meal."
    },
    {
      user: user3._id,
      restaurant: rest2._id,
      foodItem: foodByName.get("Pepper Paneer Pizza")?._id,
      rating: 5,
      comment: "Cheesy with a spicy kick. Highly recommended."
    },
    {
      user: user._id,
      restaurant: rest2._id,
      foodItem: foodByName.get("Tandoori Momos")?._id,
      rating: 4,
      comment: "Smoky flavor was solid, chutney could be spicier."
    },
    {
      user: user2._id,
      restaurant: rest3._id,
      foodItem: foodByName.get("Kung Pao Chicken")?._id,
      rating: 5,
      comment: "Authentic wok flavor and nicely packed."
    },
    {
      user: user3._id,
      restaurant: rest3._id,
      foodItem: foodByName.get("Thai Green Curry Bowl")?._id,
      rating: 4,
      comment: "Creamy and aromatic. Could be a little less sweet."
    },
    {
      user: user._id,
      restaurant: rest4._id,
      foodItem: foodByName.get("Mangalorean Fish Curry")?._id,
      rating: 5,
      comment: "Best coastal curry I have tried on delivery apps."
    },
    {
      user: user2._id,
      restaurant: rest4._id,
      foodItem: foodByName.get("Neer Dosa Combo")?._id,
      rating: 4,
      comment: "Comforting and light. Great for dinner."
    },
    {
      user: user3._id,
      restaurant: rest5._id,
      foodItem: foodByName.get("Mediterranean Falafel Bowl")?._id,
      rating: 5,
      comment: "Very fresh ingredients and generous bowl size."
    },
    {
      user: user._id,
      restaurant: rest5._id,
      foodItem: foodByName.get("Berry Yogurt Smoothie")?._id,
      rating: 4,
      comment: "Refreshing and not overly sweet."
    },
    {
      user: user2._id,
      restaurant: rest6._id,
      foodItem: foodByName.get("Lucknowi Galouti Kebab")?._id,
      rating: 5,
      comment: "Rich flavor and super tender kebabs. Premium quality."
    },
    {
      user: user3._id,
      restaurant: rest6._id,
      foodItem: foodByName.get("Butter Chicken Symphony")?._id,
      rating: 5,
      comment: "One of the best butter chicken gravies in the city."
    },
    {
      user: user._id,
      restaurant: rest7._id,
      foodItem: foodByName.get("Truffle Mushroom Risotto")?._id,
      rating: 4,
      comment: "Creamy and filling. Truffle aroma is lovely."
    },
    {
      user: user2._id,
      restaurant: rest7._id,
      foodItem: foodByName.get("Four Cheese Pizza")?._id,
      rating: 5,
      comment: "Perfect crust and generous cheese."
    },
    {
      user: user3._id,
      restaurant: rest8._id,
      foodItem: foodByName.get("Nalli Nihari")?._id,
      rating: 5,
      comment: "Deep flavors, slow-cooked perfectly."
    },
    {
      user: user._id,
      restaurant: rest8._id,
      foodItem: foodByName.get("Smoked Paneer Lababdar")?._id,
      rating: 4,
      comment: "Smoky, rich, and goes great with paratha."
    }
  ]);

  console.log("Seed data created");
  console.log("Admin:", admin.email, "Run npm run reset-admin to set a password");
  console.log("User:", user.email, " / User@123");
  await mongoose.connection.close();
};

seed().catch(async (e) => {
  console.error("Seed failed", e);
  await mongoose.connection.close();
  process.exit(1);
});
