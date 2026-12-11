const User = require('../models/User');

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const searchUsers = async (search = '') => {
  const filter = { isActive: true };
  const trimmed = String(search || '').trim();

  if (trimmed) {
    const regex = new RegExp(escapeRegex(trimmed), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const users = await User.find(filter)
    .select('name email role isActive')
    .sort({ name: 1 })
    .limit(25);

  return users.map((u) => ({
    id: u._id.toString(),
    name: u.name,
    email: u.email,
    role: u.role,
  }));
};

module.exports = {
  searchUsers,
};
