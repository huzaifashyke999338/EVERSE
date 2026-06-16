// Rank ladder derived from ELO. ELO itself stays internal; users see rank names.
//   0 – 999     Rookie
//   1000 – 1299 Contender
//   1300 – 1599 Challenger
//   1600 – 1899 Vanguard
//   1900 – 2199 Elite
//   2200 – 2499 Dominion
//   2500 – 2799 Mythic
//   2800 – 3099 Ascendant
//   3100+       Eternal Champion
export const rankForElo = (elo = 0) => {
  if (elo >= 3100) return 'Eternal Champion';
  if (elo >= 2800) return 'Ascendant';
  if (elo >= 2500) return 'Mythic';
  if (elo >= 2200) return 'Dominion';
  if (elo >= 1900) return 'Elite';
  if (elo >= 1600) return 'Vanguard';
  if (elo >= 1300) return 'Challenger';
  if (elo >= 1000) return 'Contender';
  return 'Rookie';
};

export const rankColor = (rank) =>
  ({
    Rookie: 'text-gray-300 bg-gray-400/10 border-gray-400/30',
    Contender: 'text-green-300 bg-green-500/10 border-green-500/30',
    Challenger: 'text-emerald-300 bg-emerald-500/10 border-emerald-500/30',
    Vanguard: 'text-blue-300 bg-blue-500/10 border-blue-500/30',
    Elite: 'text-cyan-300 bg-cyan-500/10 border-cyan-500/30',
    Dominion: 'text-purple-300 bg-purple-500/10 border-purple-500/30',
    Mythic: 'text-fuchsia-300 bg-fuchsia-500/10 border-fuchsia-500/30',
    Ascendant: 'text-amber-300 bg-amber-500/10 border-amber-500/30',
    'Eternal Champion':
      'text-yellow-200 bg-gradient-to-r from-amber-500/20 to-fuchsia-500/20 border-yellow-400/40',
  }[rank] || 'text-gray-300 bg-gray-400/10 border-gray-400/30');

// Backwards-compatible aliases — existing TierBadge call sites keep working,
// now showing the new rank names.
export const tierForElo = rankForElo;
export const tierColor = rankColor;
