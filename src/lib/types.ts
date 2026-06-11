export interface Chunk {
  id: string;
  source: string;   // library id
  section: string;  // heading the chunk came from
  text: string;
}

export interface EmbeddedChunk extends Chunk {
  embedding: number[];
}

export interface LibraryMeta {
  id: string;
  title: string;
  emoji: string;
  description: string;
  suggestedQuestions: string[];
}

export interface Citation {
  id: string;     // chunk id
  quote: string;  // exact substring from the chunk the answer relies on
}

export interface AnswerPayload {
  answer: string;
  citations: Citation[];
  confidence: number; // 0..1
  refusal: boolean;
}

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  payload?: AnswerPayload;
  retrieved?: Chunk[];
  error?: string;
}
