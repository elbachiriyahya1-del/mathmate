export interface Message {
  id: string;
  role: 'user' | 'model';
  content: string;
  timestamp: number;
}

export interface TeacherNote {
  id: string;
  name: string;
  content: string; // Extracted text content
  uploadDate: number;
  userId: string;
}

export interface ChatSession {
  id: string;
  messages: Message[];
  notes: TeacherNote[];
}
