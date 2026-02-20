
export enum Status {
  Idle = 'idle',
  Loading = 'loading',
  Success = 'success',
  Error = 'error',
}

export enum AppState {
  Idle = 'idle',
  Setup = 'setup',
  Live = 'live',
  Analysis = 'analysis',
  Memory = 'memory',
  Drafting = 'drafting',
}

export enum LiveRecordingState {
  Idle = 'idle',
  RequestingPermission = 'requesting_permission',
  Connecting = 'connecting',
  Live = 'live',
  Stopped = 'stopped',
  Error = 'error',
}

export enum LegalPersona {
  FederalAppellate = 'federal_appellate',
  TrialJudge = 'trial_judge',
  StandardForensic = 'standard_forensic',
}

// Added missing ApiProvider type
export type ApiProvider = 'gemini' | 'groq' | 'local';

// Added missing ApiSettings type
export interface ApiSettings {
  provider: ApiProvider;
  groqApiKey?: string;
  localUrl?: string;
}

export interface GroundingChunk {
  web?: {
    uri: string;
    title: string;
  };
}

export interface Message {
  role: 'user' | 'model';
  text: string;
  groundingChunks?: GroundingChunk[];
}

export interface Objection {
  id: string;
  type: string;
  description: string;
  severity: 'low' | 'med' | 'high';
  timestamp: string;
  basis?: string; // Legal basis for preservation
}

export interface EvidenceClip {
    id: string;
    text: string;
    timestamp: string;
    speaker: string;
    category: 'bias' | 'error' | 'fact' | 'ruling';
}

export interface TrackedCitation {
    citation: string;
    status: 'verified' | 'warning' | 'checking';
    sourceUrl?: string;
    note?: string;
}

// Added missing TrackedKeywordHit type
export interface TrackedKeywordHit {
    keyword: string;
    timestamp: number;
}

// Added missing CaseMention type
export interface CaseMention {
    citation: string;
    timestamp: number;
}

// Added missing LegalEntityProfile type
export interface LegalEntityProfile {
    id: string;
    name: string;
    role: 'judge' | 'attorney' | 'witness' | 'other';
    reputationScore: number;
    lastSeen: string;
    behaviorPatterns: string[];
    notes: string;
}

export interface InsightData {
  metrics: {
    constitutionalRisk: number;
    proceduralIntegrity: number;
    tensionLevel: number;
    reversalProbability: number;
  };
  timeline: {
    timestamp: string;
    description: string;
    type: 'ruling' | 'objection' | 'argument' | 'procedure' | 'error';
  }[];
}

export interface IntelligenceMemory {
    entities: Record<string, LegalEntityProfile>;
    globalObservedPatterns: string[];
    masterDraft: string;
    evidenceClips: EvidenceClip[];
    version: number;
}

export interface TranscriptionResult {
  id: string;
  fileName: string;
  transcription: string;
  summary: string;
  legalAnalysis: string;
  entities: any[];
  chatHistory: Message[];
  objections: Objection[];
  citations?: TrackedCitation[];
  insights?: InsightData;
  status: Status;
  summaryStatus: Status;
  legalAnalysisStatus: Status;
  speechStatus: Status;
  insightStatus: Status;
  chatStatus?: Status; // Added missing chatStatus property
  progress: number;
  progressMessage?: string;
  persona?: LegalPersona;
  briefingAudio?: string; // Base64 PCM data
  keywords?: string[]; // Added missing keywords property
  keywordHits?: TrackedKeywordHit[]; // Added missing keywordHits property
  caseMentions?: CaseMention[]; // Added missing caseMentions property
}
