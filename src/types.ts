export interface AIAnalysis {
  classifiedCategory: string;
  suggestedPriority: 'low' | 'medium' | 'high' | 'critical';
  isEvidenceVerified: boolean;
  evidenceNotes: string;
  detectedLanguage: string;
  translatedDescription: string | null;
  extractedText: string | null;
  reasoning: string; // Internal Thinking process
  processedAt: string;
}

export interface CivicReport {
  id: string;
  title: string;
  description: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'submitted' | 'under_review' | 'in_progress' | 'resolved';
  latitude: number;
  longitude: number;
  locationName: string;
  imageUrl: string | null;
  reporterName: string;
  isAnonymous: boolean;
  createdAt: string;
  updatedAt: string;
  officialNotes: string | null;
  aiAnalysis: AIAnalysis | null;
}

export interface SystemNotification {
  id: string;
  reportId: string;
  reportTitle: string;
  type: 'status_update' | 'new_report' | 'ai_analysis';
  message: string;
  timestamp: string;
  read: boolean;
}

export interface MapMarker {
  id: string;
  latitude: number;
  longitude: number;
  title: string;
  category: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'submitted' | 'under_review' | 'in_progress' | 'resolved';
}
