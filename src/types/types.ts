// This file contains TypeScript interfaces
// that define the structure and behavior of data used in the chat-based application 

import { UUID } from "crypto";

export interface User {
  id: UUID;
  name: string;
  email: string;
  role: 'student' | 'admin';
}

export interface Token {
  accessToken: string;
  tokenType: string;
}

export interface ContentType {
  type: 'text' | 'formula' | 'table';
}

export interface MessageContent {
  type: ContentType['type'];
  content: string | string[][];
}

export interface Message {
  id: UUID;
  content: string;
  sender: 'user' | 'ai';
  timestamp: Date;
}

export interface MessageBrief {
  id: UUID | string;
  content: string;
  sender: 'user' | 'ai';
  metadata?: {
    options?: { [key: string]: { [key: string]: string } };
  };
}

export interface MessageFeedback {
  messageId: UUID;
  rating: number;
  comment: string;
}

export interface ChatSession {
  id: UUID;
  userId: UUID;
  title: string;
  messages: Message[];
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatSessions {
  data: ChatSession[];
}

export interface AIGenerateRequest {
  prompt: string;
  sessionId: string;
}

export interface ErrorResponse {
  code: string;
  message: string;
}

export interface PaginationInfo {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  itemsPerPage: number;
}

export interface ExerciseOptionContent {
  content: string;
}

export interface ExerciseOptions {
  [id: string]: ExerciseOptionContent;
} 
