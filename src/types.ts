/**
 * Mascotas Encontradas y Perdidas - Type Definitions
 */

export interface Location {
  lat: number;
  lng: number;
  address: string;
}

export interface PetReport {
  id: string;
  type: 'lost' | 'found';
  petType: 'dog' | 'cat' | 'other';
  image: string; // Base64 encoding or image URL
  description: string;
  hour: string; // Hour/time of event
  date: string; // Date of event
  size: 'small' | 'medium' | 'large';
  color: string;
  gender: 'macho' | 'hembra' | 'desconocido';
  location: Location;
  resolved: boolean;
  contactInfo: string;
  createdAt: number;
  observations?: {
    id: string;
    author: string;
    text: string;
    createdAt: number;
  }[];
}

export interface RegisteredPet {
  id: string;
  name: string;
  ownerName: string;
  phone: string;
  image: string; // Base64 reference image for AI comparison
  petType: 'dog' | 'cat' | 'other';
  size: 'small' | 'medium' | 'large';
  color: string;
  gender: 'macho' | 'hembra' | 'desconocido';
  additionalInfo?: string;
  createdAt: number;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  date: string;
  type: 'match' | 'new_report' | 'system';
  read: boolean;
  petId?: string; // Links to registered pet if it's a match
  reportId?: string; // Links to matching report
}

export interface MatchAnalysis {
  matchFound: boolean;
  confidence: number; // Percentage 0 - 100
  reasoning: string;
  detectedName?: string;
  detectedOwner?: string;
  detectedPhone?: string;
}
