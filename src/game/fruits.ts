export interface FruitTier {
  id: number;
  name: string;
  malayName: string;
  shortName: string;
  radius: number;
  points: number;
  baseColor: string;
  midColor: string;
  darkColor: string;
  highlightColor: string;
  particleColors: string[];
  description: string;
}

export const FRUIT_TIERS: FruitTier[] = [
  {
    id: 0,
    name: 'Calamansi',
    malayName: 'Limau Kasturi',
    shortName: 'Calamansi',
    radius: 15,
    points: 2,
    baseColor: '#7CE832',
    midColor: '#37B827',
    darkColor: '#166B1B',
    highlightColor: '#E5FFBF',
    particleColors: ['#95F24B', '#37B827', '#D9FF85', '#FFFFFF'],
    description: 'Tiny bright green citrus',
  },
  {
    id: 1,
    name: 'Longan',
    malayName: 'Mata Kucing',
    shortName: 'Longan',
    radius: 20,
    points: 4,
    baseColor: '#F3D08F',
    midColor: '#C9934B',
    darkColor: '#7D4E1D',
    highlightColor: '#FFF5DB',
    particleColors: ['#F3D08F', '#C9934B', '#FFF5DB', '#8B5A2B'],
    description: 'Small golden-tan sphere',
  },
  {
    id: 2,
    name: 'Lychee',
    malayName: 'Laici',
    shortName: 'Lychee',
    radius: 26,
    points: 8,
    baseColor: '#FF758F',
    midColor: '#E0325A',
    darkColor: '#8B1130',
    highlightColor: '#FFD6DF',
    particleColors: ['#FF758F', '#E0325A', '#FFE3EC', '#B5F266'],
    description: 'Bumpy pinkish-red berry',
  },
  {
    id: 3,
    name: 'Rambutan',
    malayName: 'Rambutan',
    shortName: 'Rambutan',
    radius: 33,
    points: 14,
    baseColor: '#FF4338',
    midColor: '#C8171E',
    darkColor: '#73070E',
    highlightColor: '#FFB3AC',
    particleColors: ['#FF4338', '#C8171E', '#A8E036', '#FFE5E0'],
    description: 'Vibrant red with spiky hair fringe',
  },
  {
    id: 4,
    name: 'Mangosteen',
    malayName: 'Manggis',
    shortName: 'Mangosteen',
    radius: 41,
    points: 22,
    baseColor: '#7E358A',
    midColor: '#4D1858',
    darkColor: '#25072C',
    highlightColor: '#D49EE0',
    particleColors: ['#8B3D99', '#5A1F69', '#59B842', '#FFFFFF'],
    description: 'Deep purple with green calyx crown',
  },
  {
    id: 5,
    name: 'Starfruit',
    malayName: 'Belimbing',
    shortName: 'Starfruit',
    radius: 49,
    points: 32,
    baseColor: '#FFE44D',
    midColor: '#F4AE1A',
    darkColor: '#AD6900',
    highlightColor: '#FFF8B8',
    particleColors: ['#FFE44D', '#F4AE1A', '#A8D836', '#FFFDF0'],
    description: 'Golden yellow ribbed fruit',
  },
  {
    id: 6,
    name: 'Guava',
    malayName: 'Jambu Batu',
    shortName: 'Guava',
    radius: 58,
    points: 46,
    baseColor: '#B8EB9D',
    midColor: '#73C261',
    darkColor: '#3B7830',
    highlightColor: '#EDFFE0',
    particleColors: ['#B8EB9D', '#73C261', '#FF9EB5', '#FFFFFF'],
    description: 'Crisp pastel green tropical apple',
  },
  {
    id: 7,
    name: 'Mango',
    malayName: 'Mangga Harumanis',
    shortName: 'Mango',
    radius: 68,
    points: 64,
    baseColor: '#FFD045',
    midColor: '#FF7D24',
    darkColor: '#B83900',
    highlightColor: '#FFF2B2',
    particleColors: ['#FFD045', '#FF7D24', '#FF4D4D', '#FFF6D6'],
    description: 'Warm sunset orange-yellow',
  },
  {
    id: 8,
    name: 'Papaya',
    malayName: 'Betik',
    shortName: 'Papaya',
    radius: 78,
    points: 90,
    baseColor: '#FFAC33',
    midColor: '#EB6014',
    darkColor: '#8F2900',
    highlightColor: '#FFE1A3',
    particleColors: ['#FFAC33', '#EB6014', '#70B83B', '#2A1810'],
    description: 'Large amber-orange melon sphere',
  },
  {
    id: 9,
    name: 'King Durian',
    malayName: 'Musang King',
    shortName: 'Durian',
    radius: 90,
    points: 150,
    baseColor: '#C5C93E',
    midColor: '#7D8E22',
    darkColor: '#434F0B',
    highlightColor: '#F3F79E',
    particleColors: ['#FFD94D', '#C5C93E', '#7D8E22', '#FFF6BA'],
    description: 'Massive thorny golden-green boss fruit',
  },
];

// Only the first 5 tiers can drop from the top
export const DROP_WEIGHTS = [30, 26, 22, 14, 8];

export function pickRandomDropTier(): number {
  const total = DROP_WEIGHTS.reduce((sum, w) => sum + w, 0);
  let r = Math.random() * total;
  for (let i = 0; i < DROP_WEIGHTS.length; i++) {
    r -= DROP_WEIGHTS[i];
    if (r <= 0) return i;
  }
  return 0;
}

export const DURIAN_DOUBLE_MERGE_BONUS = 1000;
