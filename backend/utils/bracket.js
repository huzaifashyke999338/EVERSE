import Match from '../models/Match.js';

// Standard single-elimination seeding order for a power-of-two bracket size.
// e.g. size 4 -> [1,4,3,2] (1v4, 3v2 reading as pairs)
const seedOrder = (size) => {
  let rounds = [[1, 2]];
  while (rounds[0].length < size) {
    const sum = rounds[0].length * 2 + 1;
    const next = [];
    for (const s of rounds[0]) {
      next.push(s);
      next.push(sum - s);
    }
    rounds = [next];
  }
  return rounds[0];
};

const nextPow2 = (n) => {
  let p = 1;
  while (p < n) p *= 2;
  return p;
};

/**
 * Generate single-elimination matches.
 * seeds: array of teamIds ordered best -> worst (index 0 = seed 1)
 * Returns created Match docs. Byes are handled by leaving a slot null and
 * auto-advancing the present team.
 */
export const generateSingleElimination = async (tournamentId, seeds) => {
  const size = nextPow2(seeds.length);
  const order = seedOrder(size); // 1-indexed seed positions
  const totalRounds = Math.log2(size);

  // Build empty rounds: round r has size / 2^r matches
  const rounds = [];
  for (let r = 1; r <= totalRounds; r++) {
    const count = size / Math.pow(2, r);
    rounds.push(new Array(count).fill(null));
  }

  // Create round 1 matches with seeded teams (or null for byes)
  const firstRound = [];
  for (let i = 0; i < size / 2; i++) {
    const seedA = order[i * 2];
    const seedB = order[i * 2 + 1];
    const teamA = seeds[seedA - 1] || null;
    const teamB = seeds[seedB - 1] || null;
    firstRound.push({
      tournament: tournamentId,
      round: 1,
      matchNumber: i,
      teamA,
      teamB,
      status: 'upcoming',
    });
  }

  // Create later-round placeholder matches
  const created = {};
  // Insert rounds top-down but we need nextMatch refs, so create from last round backwards
  for (let r = totalRounds; r >= 1; r--) {
    const count = size / Math.pow(2, r);
    created[r] = [];
    for (let m = 0; m < count; m++) {
      const base =
        r === 1
          ? firstRound[m]
          : { tournament: tournamentId, round: r, matchNumber: m, status: 'upcoming' };

      const doc = await Match.create(base);
      // nextMatch / nextSlot wiring happens in the round->round+1 loop below.
      created[r].push(doc);
    }
  }

  // Wire nextMatch / nextSlot from round r -> r+1
  for (let r = 1; r < totalRounds; r++) {
    for (let m = 0; m < created[r].length; m++) {
      const parentIndex = Math.floor(m / 2);
      const slot = m % 2 === 0 ? 'A' : 'B';
      const child = created[r][m];
      const parent = created[r + 1][parentIndex];
      child.nextMatch = parent._id;
      child.nextSlot = slot;
      await child.save();
    }
  }

  // Auto-advance byes in round 1
  for (const match of created[1]) {
    if (match.teamA && !match.teamB) {
      await advanceBye(match, match.teamA);
    } else if (!match.teamA && match.teamB) {
      await advanceBye(match, match.teamB);
    }
  }

  const all = [];
  for (let r = 1; r <= totalRounds; r++) all.push(...created[r]);
  return all;
};

const advanceBye = async (match, teamId) => {
  match.winner = teamId;
  match.status = 'completed';
  match.scoreA = match.teamA ? 1 : 0;
  match.scoreB = match.teamB ? 1 : 0;
  await match.save();
  if (match.nextMatch) {
    const next = await Match.findById(match.nextMatch);
    if (next) {
      if (match.nextSlot === 'A') next.teamA = teamId;
      else next.teamB = teamId;
      await next.save();
    }
  }
};

/**
 * Round-robin: every team plays every other team once.
 * Returns created Match docs (single "round" grouping by matchday).
 */
export const generateRoundRobin = async (tournamentId, teamIds) => {
  const teams = [...teamIds];
  if (teams.length % 2 !== 0) teams.push(null); // bye marker
  const n = teams.length;
  const rounds = n - 1;
  const half = n / 2;

  const arr = teams.slice();
  const created = [];

  for (let r = 0; r < rounds; r++) {
    let matchNumber = 0;
    for (let i = 0; i < half; i++) {
      const a = arr[i];
      const b = arr[n - 1 - i];
      if (a && b) {
        const doc = await Match.create({
          tournament: tournamentId,
          round: r + 1,
          matchNumber: matchNumber++,
          teamA: a,
          teamB: b,
          status: 'upcoming',
        });
        created.push(doc);
      }
    }
    // rotate (keep first fixed)
    const fixed = arr[0];
    const rest = arr.slice(1);
    rest.unshift(rest.pop());
    arr.splice(0, arr.length, fixed, ...rest);
  }

  return created;
};
