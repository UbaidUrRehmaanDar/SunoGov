import fs from 'fs';
import path from 'path';

// Types
interface Department {
  department_name: string;
  parent_organization?: string;
  province?: string;
  city?: string;
  portal_url?: string | null;
  mobile_app?: string | null;
  email?: string | null;
  helpline?: string | null;
  emergency_helpline?: string | null;
  whatsapp?: string | null;
  office_address?: string | null;
  maps_link?: string | null;
  working_hours?: string | null;
  source?: string;
  official_website?: string | null;
  verification_status?: string;
  last_updated?: string;
  officer_title?: string;
}

interface Issue {
  issue_id: string;
  display_name: string;
  department_id: string;
  why_responsible?: string;
  emergency_priority?: string;
  required_info?: string[];
  supporting_docs?: string[];
  avg_resolution_time?: string | null;
  tracking_available?: boolean;
  escalation?: string;
  source?: string;
  verification_status?: string;
}

// In-memory storage
let departments: Record<string, Department> = {};
let issues: Record<string, Issue[]> = {};
let aliases: Record<string, string[]> = {};
let lookup: Map<string, Issue> = new Map();
let aliasIndex: Map<string, string> = new Map();

// Load knowledge base
export function loadKnowledgeBase(): void {
  const dataDir = path.join(process.cwd(), 'data');

  departments = JSON.parse(
    fs.readFileSync(path.join(dataDir, 'departments.json'), 'utf-8')
  );

  issues = JSON.parse(
    fs.readFileSync(path.join(dataDir, 'issues.json'), 'utf-8')
  );

  aliases = JSON.parse(
    fs.readFileSync(path.join(dataDir, 'aliases.json'), 'utf-8')
  );

  // Build lookup
  lookup = new Map();
  for (const [city, issuesList] of Object.entries(issues)) {
    for (const issue of issuesList) {
      lookup.set(`${city.toLowerCase()}|${issue.issue_id.toLowerCase()}`, issue);
    }
  }

  // Build alias index
  aliasIndex = new Map();
  for (const [issueId, synonyms] of Object.entries(aliases)) {
    for (const synonym of synonyms) {
      aliasIndex.set(synonym.toLowerCase(), issueId);
    }
  }
}

// Resolve city + issue_id to issue
export function resolve(city: string, issueId: string): Issue | null {
  const key = `${city.toLowerCase()}|${issueId.toLowerCase()}`;
  return lookup.get(key) || null;
}

// Resolve with alias mapping
export function resolveWithAlias(city: string, issueId: string): Issue | null {
  const result = resolve(city, issueId);
  if (result) return result;

  const mappedId = aliasIndex.get(issueId.toLowerCase());
  if (mappedId) {
    return resolve(city, mappedId);
  }

  return null;
}

// Get department by ID
export function getDepartment(departmentId: string): Department | null {
  return departments[departmentId] || null;
}

// Get all issue IDs
export function getAllIssueIds(): string[] {
  return Object.keys(aliases);
}

// Get all cities
export function getAllCities(): string[] {
  return Object.keys(issues);
}

// Get issues for a city
export function getIssuesForCity(city: string): Issue[] {
  return issues[city] || [];
}

// Initialize on module load
loadKnowledgeBase();
