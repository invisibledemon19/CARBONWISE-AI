import { Category } from '@cw/types';

export interface FactorDefinition {
  name: string;
  factor: number; // kg CO2e per unit
  unit: string;
  description: string;
}

export const EMISSION_FACTORS: Record<Category, Record<string, FactorDefinition>> = {
  TRANSPORT: {
    car_petrol: {
      name: 'Petrol Car',
      factor: 0.17, // IPCC AR6 global average estimate
      unit: 'km',
      description: 'Average emissions for a gasoline-powered combustion engine vehicle.',
    },
    car_diesel: {
      name: 'Diesel Car',
      factor: 0.16,
      unit: 'km',
      description: 'Average emissions for a diesel combustion vehicle.',
    },
    car_electric: {
      name: 'Electric Car',
      factor: 0.05, // Accounts for power grid charging average
      unit: 'km',
      description: 'Grid-charging offset emissions for electric vehicles.',
    },
    flight_short: {
      name: 'Short-haul Flight (< 1500 km)',
      factor: 0.15, // Includes high-altitude radiative forcing index
      unit: 'km',
      description: 'Regional jet travel emissions per passenger km.',
    },
    flight_long: {
      name: 'Long-haul Flight (> 1500 km)',
      factor: 0.11, // High-altitude cruise is slightly more fuel-efficient per km
      unit: 'km',
      description: 'International flight emissions per passenger km.',
    },
    bus: {
      name: 'Public Bus',
      factor: 0.08,
      unit: 'km',
      description: 'Average municipal transit emissions per passenger km.',
    },
    train: {
      name: 'Train / Metro',
      factor: 0.04,
      unit: 'km',
      description: 'Electric-powered rail transit emissions per passenger km.',
    },
    motorcycle: {
      name: 'Motorcycle',
      factor: 0.11,
      unit: 'km',
      description: 'Average gasoline motorcycle emissions.',
    },
    cycling: {
      name: 'Bicycle / Walking',
      factor: 0.0,
      unit: 'km',
      description: 'Human-powered transit options.',
    },
  },
  ENERGY: {
    electricity: {
      name: 'Grid Electricity',
      factor: 0.40, // Regional grid average intensity
      unit: 'kWh',
      description: 'Average carbon footprint per kilowatt-hour consumed.',
    },
    gas: {
      name: 'Natural Gas',
      factor: 2.02, // EPA Greenhouse Gas factors
      unit: 'm3',
      description: 'Emissions per cubic meter of burned natural gas.',
    },
    heating_oil: {
      name: 'Heating Oil',
      factor: 2.68,
      unit: 'L',
      description: 'Emissions per liter of domestic heating oil.',
    },
    solar_offset: {
      name: 'Solar Grid Offset',
      factor: -0.40, // Negative factor to represent offset of green energy
      unit: 'kWh',
      description: 'Credit applied for self-generated solar energy pushed back to grid.',
    },
  },
  DIET: {
    vegan: {
      name: 'Vegan Meal',
      factor: 0.51, // Poore & Nemecek (2018) lifecycle lifecycle average
      unit: 'meal',
      description: 'Exclusively plant-based diet lifecycle emissions.',
    },
    vegetarian: {
      name: 'Vegetarian Meal',
      factor: 0.82,
      unit: 'meal',
      description: 'Dairy/egg plant-focused diet lifecycle emissions.',
    },
    omnivore: {
      name: 'Balanced Omnivore Meal',
      factor: 1.54,
      unit: 'meal',
      description: 'Moderate poultry, fish, and meat consumption.',
    },
    beef_heavy: {
      name: 'Beef-Heavy Meal',
      factor: 3.12,
      unit: 'meal',
      description: 'High red-meat (beef/lamb) intensive diet emissions.',
    },
    food_waste: {
      name: 'Food Waste',
      factor: 2.50, // Accounts for decomposition and embedded farming emissions
      unit: 'kg',
      description: 'Wasted raw food carbon equivalent.',
    },
  },
  SHOPPING: {
    clothing: {
      name: 'Clothing / Textiles',
      factor: 0.42, // EEIO spend-based emissions
      unit: 'USD',
      description: 'Carbon emissions generated per dollar spent on clothing.',
    },
    electronics: {
      name: 'Electronics',
      factor: 0.85, // Material extraction and manufacturing intensive
      unit: 'USD',
      description: 'Footprint of semiconductor manufacturing per dollar spent.',
    },
    furniture: {
      name: 'Furniture',
      factor: 0.48,
      unit: 'USD',
      description: 'Emissions per dollar spent on wood, metal, or fabric furniture.',
    },
    other: {
      name: 'Other Retail Goods',
      factor: 0.32,
      unit: 'USD',
      description: 'Average retail consumption carbon footprint.',
    },
  },
};
