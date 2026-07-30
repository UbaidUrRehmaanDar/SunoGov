import { NextResponse } from 'next/server';
import { getAllCities, getIssuesForCity } from '@/lib/kb';

export async function GET() {
  const cities = getAllCities();
  const result = cities.map((cityName) => {
    const issues = getIssuesForCity(cityName);
    return {
      id: cityName.toLowerCase().replace(/\s+/g, '_'),
      name: cityName,
      issue_count: issues.length,
    };
  });

  return NextResponse.json(result);
}
