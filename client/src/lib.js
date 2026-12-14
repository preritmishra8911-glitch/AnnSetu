export const roleHome = { donor: '/donor', ngo: '/browse', volunteer: '/deliveries', admin: '/admin' };

export const categoryEmoji = { cooked: '🍛', bakery: '🍞', packed: '📦', 'fruits-veg': '🥭', sweets: '🍮' };
export const categoryName = { cooked: 'Cooked meal', bakery: 'Bakery', packed: 'Packed food', 'fruits-veg': 'Fruits & veg', sweets: 'Sweets' };

export const orgTypes = ['restaurant', 'hotel', 'hostel', 'college', 'event'];

export const userCoords = (user) => {
  const [lng, lat] = user?.location?.coordinates || [88.3639, 22.5726];
  return { lat, lng };
};
