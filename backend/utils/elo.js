// ELO rating system
export const K_FACTOR = 32;
export const DEFAULT_ELO = 1000;

// Expected score for A vs B
export const expectedScore = (ratingA, ratingB) =>
  1 / (1 + Math.pow(10, (ratingB - ratingA) / 400));

// Returns the new rating for a player/team.
// result: 1 = win, 0 = loss, 0.5 = draw
export const newRating = (rating, opponentRating, result, k = K_FACTOR) => {
  const expected = expectedScore(rating, opponentRating);
  return Math.round(rating + k * (result - expected));
};

// Compute ELO change for both sides of a match.
// Returns { newA, newB, deltaA, deltaB }
export const computeMatchElo = (ratingA, ratingB, resultA, k = K_FACTOR) => {
  const newA = newRating(ratingA, ratingB, resultA, k);
  const newB = newRating(ratingB, ratingA, 1 - resultA, k);
  return { newA, newB, deltaA: newA - ratingA, deltaB: newB - ratingB };
};

export const tierForElo = (elo) => {
  if (elo > 1500) return 'Platinum';
  if (elo >= 1200) return 'Gold';
  if (elo >= 1000) return 'Silver';
  return 'Bronze';
};

// Recalculate a team's ELO as the average of its members.
export const averageElo = (members = []) => {
  if (!members.length) return DEFAULT_ELO;
  const sum = members.reduce((acc, m) => acc + (m.elo ?? DEFAULT_ELO), 0);
  return Math.round(sum / members.length);
};
