const TOPPING_PRESETS = [
  {
    keywords: ["pizza"],
    options: [
      { name: "Extra Cheese", price: 40, maxQuantity: 3 },
      { name: "Olives", price: 30, maxQuantity: 3 },
      { name: "Mushrooms", price: 35, maxQuantity: 3 },
      { name: "Jalapenos", price: 25, maxQuantity: 3 }
    ]
  },
  {
    keywords: ["burger"],
    options: [
      { name: "Cheese", price: 25, maxQuantity: 3 },
      { name: "Fries", price: 45, maxQuantity: 2 },
      { name: "Extra Sauce", price: 20, maxQuantity: 3 }
    ]
  },
  {
    keywords: ["sandwich", "sub", "wrap", "roll"],
    options: [
      { name: "Cheese", price: 20, maxQuantity: 3 },
      { name: "Extra Sauce", price: 15, maxQuantity: 3 },
      { name: "Jalapenos", price: 20, maxQuantity: 3 }
    ]
  },
  {
    keywords: ["pasta", "noodle"],
    options: [
      { name: "Extra Cheese", price: 35, maxQuantity: 3 },
      { name: "Mushrooms", price: 30, maxQuantity: 3 },
      { name: "Olives", price: 25, maxQuantity: 3 }
    ]
  }
];

const normalizeOptions = (options = []) =>
  options
    .map((option) => {
      const name = String(option?.name || "").trim();
      const price = Number(option?.price ?? 0);
      const maxQuantity = Number(option?.maxQuantity ?? 3);
      if (!name) return null;
      return {
        name,
        key: name.toLowerCase(),
        price: Number.isFinite(price) && price >= 0 ? price : 0,
        maxQuantity: Number.isInteger(maxQuantity) && maxQuantity > 0 ? maxQuantity : 3
      };
    })
    .filter(Boolean);

export const resolveFoodItemToppings = (foodItem) => {
  if (!foodItem) return [];
  if (foodItem?.customization?.allowToppings === false) return [];

  const configured = normalizeOptions(foodItem?.customization?.toppingOptions || []);
  if (configured.length) return configured;

  const source = `${foodItem.name || ""} ${foodItem.cuisine || ""}`.toLowerCase();
  const preset = TOPPING_PRESETS.find((group) => group.keywords.some((keyword) => source.includes(keyword)));
  return preset ? normalizeOptions(preset.options) : [];
};
