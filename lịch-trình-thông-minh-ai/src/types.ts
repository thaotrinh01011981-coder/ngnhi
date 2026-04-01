export interface Event {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  location?: string;
  description?: string;
}

export type AIResponseType = 'event_parsed' | 'conflict_analysis' | 'daily_summary' | 'smart_reminder';

export interface EventParsedResponse {
  type: 'event_parsed';
  event: Omit<Event, 'id'> & { id?: string };
}

export interface ConflictAnalysisResponse {
  type: 'conflict_analysis';
  hasConflict: boolean;
  conflicts: Array<{
    event1: string;
    event2: string;
    reason: string;
  }>;
  suggestion: string;
}

export interface DailySummaryResponse {
  type: 'daily_summary';
  summary: string;
  highlights: string[];
  advice: string;
}

export interface SmartReminderResponse {
  type: 'smart_reminder';
  reminders: Array<{
    time: string;
    message: string;
  }>;
}

export type AIResponse = 
  | EventParsedResponse 
  | ConflictAnalysisResponse 
  | DailySummaryResponse 
  | SmartReminderResponse;
