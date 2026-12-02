import {
  Briefcase,
  Laptop,
  TrendingUp,
  Gift,
  Home,
  ShoppingBasket,
  Utensils,
  Car,
  Zap,
  Repeat,
  ShoppingBag,
  HeartPulse,
  GraduationCap,
  Plane,
  Shield,
  Target,
  Tag,
} from 'lucide-react';

const ICON_BY_KEY = {
  briefcase: Briefcase,
  laptop: Laptop,
  'trending-up': TrendingUp,
  gift: Gift,
  home: Home,
  'shopping-basket': ShoppingBasket,
  utensils: Utensils,
  car: Car,
  zap: Zap,
  repeat: Repeat,
  'shopping-bag': ShoppingBag,
  'heart-pulse': HeartPulse,
  'graduation-cap': GraduationCap,
  plane: Plane,
  shield: Shield,
  target: Target,
  tag: Tag,
};

const ICON_BY_CATEGORY = {
  Salary: Briefcase,
  Freelance: Laptop,
  Investments: TrendingUp,
  'Cashback & Refunds': Gift,
  'Housing & Rent': Home,
  Groceries: ShoppingBasket,
  'Dining & Coffee': Utensils,
  'Transport & Fuel': Car,
  'Utilities & Internet': Zap,
  Subscriptions: Repeat,
  Shopping: ShoppingBag,
  'Health & Fitness': HeartPulse,
  Education: GraduationCap,
  Travel: Plane,
};

const COLOR_BY_CATEGORY = {
  Salary: '#0F7B55',
  Freelance: '#1B6B93',
  Investments: '#2B7A78',
  'Cashback & Refunds': '#4E8C6E',
  'Housing & Rent': '#0E2A25',
  Groceries: '#2D6A4F',
  'Dining & Coffee': '#C8432B',
  'Transport & Fuel': '#3A5A8C',
  'Utilities & Internet': '#B86E0B',
  Subscriptions: '#6B4E9B',
  Shopping: '#A64B63',
  'Health & Fitness': '#16796F',
  Education: '#3F6280',
  Travel: '#8C5A2B',
};

export function getCategoryColor(category) {
  return COLOR_BY_CATEGORY[category] || '#3E534C';
}

export default function CategoryIcon({ category, icon, className = 'w-4 h-4' }) {
  const Icon = (icon && ICON_BY_KEY[icon]) || ICON_BY_CATEGORY[category] || Tag;
  return <Icon className={className} strokeWidth={1.9} />;
}
