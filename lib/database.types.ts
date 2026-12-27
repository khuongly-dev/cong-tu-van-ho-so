// Generated from the Supabase schema (Supabase connector > generate_typescript_types).
// Regenerate this file whenever a table is added or changed.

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
      admin_users: {
        Row: {
          created_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          user_id?: string
        }
        Relationships: []
      }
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
          full_name: string | null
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
          full_name?: string | null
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
          full_name?: string | null
          id?: string
          package?: string
          phone?: string
          quote?: number
          status?: string
        }
        Relationships: []
      }
      scholarships: {
        Row: {
          created_at: string
          id: string
          min_gpa: number | null
          min_ielts: number | null
          name: string
          school_id: string
          support: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          min_gpa?: number | null
          min_ielts?: number | null
          name: string
          school_id: string
          support: string
        }
        Update: {
          created_at?: string
          id?: string
          min_gpa?: number | null
          min_ielts?: number | null
          name?: string
          school_id?: string
          support?: string
        }
        Relationships: [
          {
            foreignKeyName: "scholarships_school_id_fkey"
            columns: ["school_id"]
            isOneToOne: false
            referencedRelation: "schools"
            referencedColumns: ["id"]
          },
        ]
      }
      schools: {
        Row: {
          country: string
          created_at: string
          id: string
          min_gpa: number
          min_ielts: number
          name: string
        }
        ComputedFields: never
        Insert: {
          country: string
          created_at?: string
          id?: string
          min_gpa: number
          min_ielts: number
          name: string
        }
        Update: {
          country?: string
          created_at?: string
          id?: string
          min_gpa?: number
          min_ielts?: number
          name?: string
        }
        Relationships: []
      }
      student_documents: {
        Row: {
          doc_type: string
          extracted: NonNullable<Json>
          file_name: string
          profile_id: string
          uploaded_at: string
        }
        ComputedFields: never
        Insert: {
          doc_type: string
          extracted?: NonNullable<Json>
          file_name: string
          profile_id: string
          uploaded_at?: string
        }
        Update: {
          doc_type?: string
          extracted?: NonNullable<Json>
          file_name?: string
          profile_id?: string
          uploaded_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_documents_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "student_profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      student_profiles: {
        Row: {
          created_at: string
          id: string
          scholarship_key: string | null
          scholarship_suggested_at: string | null
          scholarship_suggestion: Json | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          scholarship_key?: string | null
          scholarship_suggested_at?: string | null
          scholarship_suggestion?: Json | null
        }
        Update: {
          created_at?: string
          id?: string
          scholarship_key?: string | null
          scholarship_suggested_at?: string | null
          scholarship_suggestion?: Json | null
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
