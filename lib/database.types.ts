// Sinh tự động từ schema Supabase (Supabase connector → generate_typescript_types).
// Sinh lại file này mỗi khi thêm/sửa bảng.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      conversations: {
        Row: {
          channel: string
          id: string
          started_at: string
        }
        ComputedFields: never
        Insert: {
          channel?: string
          id?: string
          started_at?: string
        }
        Update: {
          channel?: string
          id?: string
          started_at?: string
        }
        Relationships: []
      }
      messages: {
        Row: {
          content: string
          conversation_id: string
          created_at: string
          id: number
          sender: string
        }
        ComputedFields: never
        Insert: {
          content: string
          conversation_id: string
          created_at?: string
          id?: never
          sender: string
        }
        Update: {
          content?: string
          conversation_id?: string
          created_at?: string
          id?: never
          sender?: string
        }
        Relationships: [
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversation_summaries"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      requests: {
        Row: {
          country: string
          created_at: string
          degree_level: string
          email: string
          id: string
          package: string
          phone: string
          quote: number
          status: string
        }
        ComputedFields: never
        Insert: {
          country: string
          created_at?: string
          degree_level: string
          email: string
          id?: string
          package: string
          phone: string
          quote: number
          status?: string
        }
        Update: {
          country?: string
          created_at?: string
          degree_level?: string
          email?: string
          id?: string
          package?: string
          phone?: string
          quote?: number
          status?: string
        }
        Relationships: []
      }
    }
    Views: {
      conversation_summaries: {
        Row: {
          channel: string | null
          first_question: string | null
          id: string | null
          last_message_at: string | null
          message_count: number | null
          started_at: string | null
        }
        ComputedFields: never
        Relationships: []
      }
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}
