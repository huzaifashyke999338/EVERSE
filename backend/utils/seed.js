import 'dotenv/config';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import User from '../models/User.js';
import Team from '../models/Team.js';
import Tournament from '../models/Tournament.js';
import Circle from '../models/Circle.js';

// Seeds a small demo dataset. Run with: npm run seed
const run = async () => {
  await connectDB();
  console.log('Clearing demo collections…');
  await Promise.all([User.deleteMany({}), Team.deleteMany({}), Tournament.deleteMany({}), Circle.deleteMany({})]);

  const admin = await User.create({
    username: 'admin',
    email: 'admin@everse.gg',
    password: 'password123',
    role: 'admin',
    isVerified: true,
    elo: 1400,
  });

  const organizer = await User.create({
    username: 'organizer',
    email: 'org@everse.gg',
    password: 'password123',
    role: 'organizer',
    isVerified: true,
    region: 'NA',
    elo: 1250,
  });

  const players = await User.create(
    Array.from({ length: 8 }).map((_, i) => ({
      username: `player${i + 1}`,
      email: `player${i + 1}@everse.gg`,
      password: 'password123',
      role: 'player',
      isVerified: true,
      region: i % 2 ? 'EU' : 'NA',
      elo: 900 + i * 80,
    }))
  );

  // Create two teams of 4
  const teamA = await Team.create({
    name: 'Neon Vipers',
    game: 'Valorant',
    region: 'NA',
    captain: players[0]._id,
    members: players.slice(0, 4).map((p) => p._id),
    elo: 1100,
  });
  const teamB = await Team.create({
    name: 'Cyber Wolves',
    game: 'Valorant',
    region: 'EU',
    captain: players[4]._id,
    members: players.slice(4, 8).map((p) => p._id),
    elo: 1180,
  });
  await User.updateMany({ _id: { $in: players.slice(0, 4).map((p) => p._id) } }, { $addToSet: { teams: teamA._id } });
  await User.updateMany({ _id: { $in: players.slice(4, 8).map((p) => p._id) } }, { $addToSet: { teams: teamB._id } });

  const circle = await Circle.create({
    name: 'NA Valorant Hub',
    description: 'North American Valorant community.',
    gameTags: ['Valorant'],
    region: 'NA',
    privacy: 'public',
    owner: organizer._id,
    members: [organizer._id, ...players.map((p) => p._id)],
  });

  await Tournament.create({
    name: 'E-Verse Launch Cup',
    game: 'Valorant',
    organizer: organizer._id,
    circle: circle._id,
    slots: 8,
    format: 'single_elimination',
    roundFormat: 'Bo3',
    entryFee: 0,
    prizePool: 1000,
    region: 'NA',
    status: 'registration',
    schedule: new Date(Date.now() + 7 * 24 * 3600 * 1000),
    description: 'The inaugural E-Verse tournament. Open to all.',
  });

  console.log('\n✅ Seed complete!');
  console.log('Login as admin:     admin@everse.gg / password123');
  console.log('Login as organizer: org@everse.gg / password123');
  console.log('Login as player:    player1@everse.gg / password123');
  await mongoose.disconnect();
  process.exit(0);
};

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
