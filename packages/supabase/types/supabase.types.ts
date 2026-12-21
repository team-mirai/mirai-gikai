export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  graphql_public: {
    Tables: {
      [_ in never]: never
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      graphql: {
        Args: {
          extensions?: Json
          operationName?: string
          query?: string
          variables?: Json
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
  public: {
    Tables: {
      api_rate_limits: {
        Row: {
          key: string
          request_count: number
          window_start: string
        }
        Insert: {
          key: string
          request_count?: number
          window_start: string
        }
        Update: {
          key?: string
          request_count?: number
          window_start?: string
        }
        Relationships: []
      }
      bill_article_reports: {
        Row: {
          bill_id: string
          body: string
          category:
            | Database["public"]["Enums"]["article_report_category"]
            | null
          created_at: string
          difficulty_level: Database["public"]["Enums"]["difficulty_level_enum"]
          id: string
        }
        Insert: {
          bill_id: string
          body: string
          category?:
            | Database["public"]["Enums"]["article_report_category"]
            | null
          created_at?: string
          difficulty_level: Database["public"]["Enums"]["difficulty_level_enum"]
          id?: string
        }
        Update: {
          bill_id?: string
          body?: string
          category?:
            | Database["public"]["Enums"]["article_report_category"]
            | null
          created_at?: string
          difficulty_level?: Database["public"]["Enums"]["difficulty_level_enum"]
          id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_article_reports_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      bill_contents: {
        Row: {
          bill_id: string
          content: string
          created_at: string
          difficulty_level: Database["public"]["Enums"]["difficulty_level_enum"]
          id: string
          summary: string
          title: string
          updated_at: string
        }
        Insert: {
          bill_id: string
          content: string
          created_at?: string
          difficulty_level: Database["public"]["Enums"]["difficulty_level_enum"]
          id?: string
          summary: string
          title: string
          updated_at?: string
        }
        Update: {
          bill_id?: string
          content?: string
          created_at?: string
          difficulty_level?: Database["public"]["Enums"]["difficulty_level_enum"]
          id?: string
          summary?: string
          title?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_contents_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      bill_diet_exchanges: {
        Row: {
          answer_summary: string
          answer_text: string
          answerer_image_url: string | null
          answerer_name: string
          answerer_title: string | null
          created_at: string
          display_order: number
          house: Database["public"]["Enums"]["house_enum"]
          id: string
          meeting_date: string
          meeting_name: string
          question_id: string
          question_summary: string
          question_text: string
          questioner_image_url: string | null
          questioner_name: string
          questioner_party: string | null
          source_url: string
          video_url: string | null
        }
        Insert: {
          answer_summary: string
          answer_text: string
          answerer_image_url?: string | null
          answerer_name: string
          answerer_title?: string | null
          created_at?: string
          display_order: number
          house: Database["public"]["Enums"]["house_enum"]
          id?: string
          meeting_date: string
          meeting_name: string
          question_id: string
          question_summary: string
          question_text: string
          questioner_image_url?: string | null
          questioner_name: string
          questioner_party?: string | null
          source_url: string
          video_url?: string | null
        }
        Update: {
          answer_summary?: string
          answer_text?: string
          answerer_image_url?: string | null
          answerer_name?: string
          answerer_title?: string | null
          created_at?: string
          display_order?: number
          house?: Database["public"]["Enums"]["house_enum"]
          id?: string
          meeting_date?: string
          meeting_name?: string
          question_id?: string
          question_summary?: string
          question_text?: string
          questioner_image_url?: string | null
          questioner_name?: string
          questioner_party?: string | null
          source_url?: string
          video_url?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "bill_diet_exchanges_question_id_fkey"
            columns: ["question_id"]
            isOneToOne: false
            referencedRelation: "bill_diet_questions"
            referencedColumns: ["id"]
          },
        ]
      }
      bill_diet_questions: {
        Row: {
          answer_summary: string
          bill_id: string
          created_at: string
          display_order: number
          hard_heading_texts: string[]
          id: string
          is_published: boolean
          normal_heading_texts: string[]
          question: string
          updated_at: string
        }
        Insert: {
          answer_summary: string
          bill_id: string
          created_at?: string
          display_order: number
          hard_heading_texts?: string[]
          id?: string
          is_published?: boolean
          normal_heading_texts?: string[]
          question: string
          updated_at?: string
        }
        Update: {
          answer_summary?: string
          bill_id?: string
          created_at?: string
          display_order?: number
          hard_heading_texts?: string[]
          id?: string
          is_published?: boolean
          normal_heading_texts?: string[]
          question?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_diet_questions_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      bill_status_changes: {
        Row: {
          bill_id: string
          changed_at: string
          from_status: Database["public"]["Enums"]["bill_status_enum"] | null
          id: string
          to_status: Database["public"]["Enums"]["bill_status_enum"]
        }
        Insert: {
          bill_id: string
          changed_at?: string
          from_status?: Database["public"]["Enums"]["bill_status_enum"] | null
          id?: string
          to_status: Database["public"]["Enums"]["bill_status_enum"]
        }
        Update: {
          bill_id?: string
          changed_at?: string
          from_status?: Database["public"]["Enums"]["bill_status_enum"] | null
          id?: string
          to_status?: Database["public"]["Enums"]["bill_status_enum"]
        }
        Relationships: [
          {
            foreignKeyName: "bill_status_changes_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      bill_supplementary_resolutions: {
        Row: {
          bill_id: string
          content: string | null
          created_at: string
          focus_points: string | null
          house: Database["public"]["Enums"]["house_enum"]
          id: string
          is_published: boolean
          reason: string | null
          reference_url: string | null
          stance: Database["public"]["Enums"]["supplementary_resolution_stance"]
          updated_at: string
        }
        Insert: {
          bill_id: string
          content?: string | null
          created_at?: string
          focus_points?: string | null
          house: Database["public"]["Enums"]["house_enum"]
          id?: string
          is_published?: boolean
          reason?: string | null
          reference_url?: string | null
          stance: Database["public"]["Enums"]["supplementary_resolution_stance"]
          updated_at?: string
        }
        Update: {
          bill_id?: string
          content?: string | null
          created_at?: string
          focus_points?: string | null
          house?: Database["public"]["Enums"]["house_enum"]
          id?: string
          is_published?: boolean
          reason?: string | null
          reference_url?: string | null
          stance?: Database["public"]["Enums"]["supplementary_resolution_stance"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_supplementary_resolutions_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: true
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      bill_videos: {
        Row: {
          bill_id: string
          created_at: string
          id: string
          kind: Database["public"]["Enums"]["bill_video_kind"]
          title: string
          youtube_video_id: string
        }
        Insert: {
          bill_id: string
          created_at?: string
          id?: string
          kind: Database["public"]["Enums"]["bill_video_kind"]
          title: string
          youtube_video_id: string
        }
        Update: {
          bill_id?: string
          created_at?: string
          id?: string
          kind?: Database["public"]["Enums"]["bill_video_kind"]
          title?: string
          youtube_video_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bill_videos_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      bills: {
        Row: {
          article_kind: Database["public"]["Enums"]["bill_article_kind"]
          common_name: string | null
          created_at: string
          diet_session_id: string | null
          first_published_at: string | null
          id: string
          is_featured: boolean
          is_review_completed: boolean
          knowledge_source: string | null
          name: string
          originating_house: Database["public"]["Enums"]["house_enum"]
          proposal_type: Database["public"]["Enums"]["bill_proposal_type"] | null
          publish_status: Database["public"]["Enums"]["bill_publish_status"]
          publish_status_order: number | null
          published_at: string | null
          share_thumbnail_url: string | null
          shugiin_url: string | null
          slug: string | null
          status: Database["public"]["Enums"]["bill_status_enum"]
          status_note: string | null
          status_order: number | null
          submitted_date: string | null
          thumbnail_url: string | null
          updated_at: string
          use_knowledge_source_in_chat: boolean
        }
        Insert: {
          article_kind?: Database["public"]["Enums"]["bill_article_kind"]
          common_name?: string | null
          created_at?: string
          diet_session_id?: string | null
          first_published_at?: string | null
          id?: string
          is_featured?: boolean
          is_review_completed?: boolean
          knowledge_source?: string | null
          name: string
          originating_house: Database["public"]["Enums"]["house_enum"]
          proposal_type?: Database["public"]["Enums"]["bill_proposal_type"] | null
          publish_status?: Database["public"]["Enums"]["bill_publish_status"]
          publish_status_order?: number | null
          published_at?: string | null
          share_thumbnail_url?: string | null
          shugiin_url?: string | null
          slug?: string | null
          status: Database["public"]["Enums"]["bill_status_enum"]
          status_note?: string | null
          status_order?: number | null
          submitted_date?: string | null
          thumbnail_url?: string | null
          updated_at?: string
          use_knowledge_source_in_chat?: boolean
        }
        Update: {
          article_kind?: Database["public"]["Enums"]["bill_article_kind"]
          common_name?: string | null
          created_at?: string
          diet_session_id?: string | null
          first_published_at?: string | null
          id?: string
          is_featured?: boolean
          is_review_completed?: boolean
          knowledge_source?: string | null
          name?: string
          originating_house?: Database["public"]["Enums"]["house_enum"]
          proposal_type?: Database["public"]["Enums"]["bill_proposal_type"] | null
          publish_status?: Database["public"]["Enums"]["bill_publish_status"]
          publish_status_order?: number | null
          published_at?: string | null
          share_thumbnail_url?: string | null
          shugiin_url?: string | null
          slug?: string | null
          status?: Database["public"]["Enums"]["bill_status_enum"]
          status_note?: string | null
          status_order?: number | null
          submitted_date?: string | null
          thumbnail_url?: string | null
          updated_at?: string
          use_knowledge_source_in_chat?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "bills_diet_session_id_fkey"
            columns: ["diet_session_id"]
            isOneToOne: false
            referencedRelation: "diet_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      bills_tags: {
        Row: {
          bill_id: string
          created_at: string
          tag_id: string
        }
        Insert: {
          bill_id: string
          created_at?: string
          tag_id: string
        }
        Update: {
          bill_id?: string
          created_at?: string
          tag_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "bills_tags_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "bills_tags_tag_id_fkey"
            columns: ["tag_id"]
            isOneToOne: false
            referencedRelation: "tags"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_usage_events: {
        Row: {
          cost_usd: number
          created_at: string
          id: string
          input_tokens: number
          metadata: Json | null
          model: string
          occurred_at: string
          output_tokens: number
          prompt_name: string | null
          session_id: string | null
          total_tokens: number
          user_id: string
        }
        Insert: {
          cost_usd?: number
          created_at?: string
          id?: string
          input_tokens?: number
          metadata?: Json | null
          model: string
          occurred_at?: string
          output_tokens?: number
          prompt_name?: string | null
          session_id?: string | null
          total_tokens?: number
          user_id: string
        }
        Update: {
          cost_usd?: number
          created_at?: string
          id?: string
          input_tokens?: number
          metadata?: Json | null
          model?: string
          occurred_at?: string
          output_tokens?: number
          prompt_name?: string | null
          session_id?: string | null
          total_tokens?: number
          user_id?: string
        }
        Relationships: []
      }
      chats: {
        Row: {
          bill_id: string
          created_at: string
          id: string
          message: string
          role: Database["public"]["Enums"]["chat_role_enum"]
          updated_at: string
          user_id: string | null
        }
        Insert: {
          bill_id: string
          created_at?: string
          id?: string
          message: string
          role: Database["public"]["Enums"]["chat_role_enum"]
          updated_at?: string
          user_id?: string | null
        }
        Update: {
          bill_id?: string
          created_at?: string
          id?: string
          message?: string
          role?: Database["public"]["Enums"]["chat_role_enum"]
          updated_at?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chats_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      diet_sessions: {
        Row: {
          created_at: string
          end_date: string
          id: string
          is_active: boolean
          name: string
          shugiin_url: string | null
          slug: string | null
          start_date: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          end_date: string
          id?: string
          is_active?: boolean
          name: string
          shugiin_url?: string | null
          slug?: string | null
          start_date: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          end_date?: string
          id?: string
          is_active?: boolean
          name?: string
          shugiin_url?: string | null
          slug?: string | null
          start_date?: string
          updated_at?: string
        }
        Relationships: []
      }
      expert_registrations: {
        Row: {
          affiliation: string
          created_at: string
          email: string
          id: string
          name: string
          updated_at: string
          user_id: string
        }
        Insert: {
          affiliation: string
          created_at?: string
          email: string
          id?: string
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          affiliation?: string
          created_at?: string
          email?: string
          id?: string
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      interview_configs: {
        Row: {
          bill_id: string
          chat_model: string | null
          created_at: string
          deleted_at: string | null
          estimated_duration: number | null
          id: string
          mode: Database["public"]["Enums"]["interview_mode_enum"]
          name: string
          prompt_overrides: Json | null
          published_at: string | null
          status: Database["public"]["Enums"]["interview_config_status_enum"]
          themes: string[] | null
          updated_at: string
        }
        Insert: {
          bill_id: string
          chat_model?: string | null
          created_at?: string
          deleted_at?: string | null
          estimated_duration?: number | null
          id?: string
          mode?: Database["public"]["Enums"]["interview_mode_enum"]
          name: string
          prompt_overrides?: Json | null
          published_at?: string | null
          status?: Database["public"]["Enums"]["interview_config_status_enum"]
          themes?: string[] | null
          updated_at?: string
        }
        Update: {
          bill_id?: string
          chat_model?: string | null
          created_at?: string
          deleted_at?: string | null
          estimated_duration?: number | null
          id?: string
          mode?: Database["public"]["Enums"]["interview_mode_enum"]
          name?: string
          prompt_overrides?: Json | null
          published_at?: string | null
          status?: Database["public"]["Enums"]["interview_config_status_enum"]
          themes?: string[] | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_configs_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_messages: {
        Row: {
          content: string
          created_at: string
          id: string
          interview_session_id: string
          role: Database["public"]["Enums"]["interview_role_enum"]
        }
        Insert: {
          content: string
          created_at?: string
          id?: string
          interview_session_id: string
          role: Database["public"]["Enums"]["interview_role_enum"]
        }
        Update: {
          content?: string
          created_at?: string
          id?: string
          interview_session_id?: string
          role?: Database["public"]["Enums"]["interview_role_enum"]
        }
        Relationships: [
          {
            foreignKeyName: "interview_messages_interview_session_id_fkey"
            columns: ["interview_session_id"]
            isOneToOne: false
            referencedRelation: "interview_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_opinion: {
        Row: {
          bill_sentiment: string | null
          concern: string | null
          content: string
          contextual_quote: string | null
          created_at: string
          id: string
          interview_report_id: string
          opinion_index: number
          proposal: string | null
          reasoning_types: string[]
          richness: number | null
          source_message_id: string | null
          tags_extracted_at: string | null
          title: string
          topic_extracted_at: string | null
        }
        Insert: {
          bill_sentiment?: string | null
          concern?: string | null
          content: string
          contextual_quote?: string | null
          created_at?: string
          id?: string
          interview_report_id: string
          opinion_index: number
          proposal?: string | null
          reasoning_types?: string[]
          richness?: number | null
          source_message_id?: string | null
          tags_extracted_at?: string | null
          title: string
          topic_extracted_at?: string | null
        }
        Update: {
          bill_sentiment?: string | null
          concern?: string | null
          content?: string
          contextual_quote?: string | null
          created_at?: string
          id?: string
          interview_report_id?: string
          opinion_index?: number
          proposal?: string | null
          reasoning_types?: string[]
          richness?: number | null
          source_message_id?: string | null
          tags_extracted_at?: string | null
          title?: string
          topic_extracted_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "interview_opinion_interview_report_id_fkey"
            columns: ["interview_report_id"]
            isOneToOne: false
            referencedRelation: "interview_report"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_questions: {
        Row: {
          created_at: string
          follow_up_guide: string | null
          id: string
          interview_config_id: string
          question: string
          question_order: number
          quick_replies: string[] | null
          target_audience: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          follow_up_guide?: string | null
          id?: string
          interview_config_id: string
          question: string
          question_order: number
          quick_replies?: string[] | null
          target_audience?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          follow_up_guide?: string | null
          id?: string
          interview_config_id?: string
          question?: string
          question_order?: number
          quick_replies?: string[] | null
          target_audience?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_questions_interview_config_id_fkey"
            columns: ["interview_config_id"]
            isOneToOne: false
            referencedRelation: "interview_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_rating_feedbacks: {
        Row: {
          created_at: string
          id: string
          interview_session_id: string
          tag: Database["public"]["Enums"]["interview_feedback_tag_enum"]
        }
        Insert: {
          created_at?: string
          id?: string
          interview_session_id: string
          tag: Database["public"]["Enums"]["interview_feedback_tag_enum"]
        }
        Update: {
          created_at?: string
          id?: string
          interview_session_id?: string
          tag?: Database["public"]["Enums"]["interview_feedback_tag_enum"]
        }
        Relationships: [
          {
            foreignKeyName: "interview_rating_feedbacks_interview_session_id_fkey"
            columns: ["interview_session_id"]
            isOneToOne: false
            referencedRelation: "interview_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_report: {
        Row: {
          admin_unpublished_at: string | null
          content_richness: Json | null
          created_at: string
          id: string
          interview_session_id: string
          is_data_reuse_consented: boolean
          is_public_by_admin: boolean
          is_public_by_user: boolean
          moderation_reasoning: string | null
          moderation_score: number | null
          moderation_status:
            | Database["public"]["Enums"]["moderation_status_enum"]
            | null
          opinions: Json | null
          opinions_reextracted_at: string | null
          role: Database["public"]["Enums"]["interview_report_role_enum"] | null
          role_description: string | null
          role_title: string | null
          stance: Database["public"]["Enums"]["stance_type_enum"] | null
          summary: string | null
          total_content_richness: number | null
          updated_at: string
        }
        Insert: {
          admin_unpublished_at?: string | null
          content_richness?: Json | null
          created_at?: string
          id?: string
          interview_session_id: string
          is_data_reuse_consented?: boolean
          is_public_by_admin?: boolean
          is_public_by_user?: boolean
          moderation_reasoning?: string | null
          moderation_score?: number | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status_enum"]
            | null
          opinions?: Json | null
          opinions_reextracted_at?: string | null
          role?:
            | Database["public"]["Enums"]["interview_report_role_enum"]
            | null
          role_description?: string | null
          role_title?: string | null
          stance?: Database["public"]["Enums"]["stance_type_enum"] | null
          summary?: string | null
          total_content_richness?: number | null
          updated_at?: string
        }
        Update: {
          admin_unpublished_at?: string | null
          content_richness?: Json | null
          created_at?: string
          id?: string
          interview_session_id?: string
          is_data_reuse_consented?: boolean
          is_public_by_admin?: boolean
          is_public_by_user?: boolean
          moderation_reasoning?: string | null
          moderation_score?: number | null
          moderation_status?:
            | Database["public"]["Enums"]["moderation_status_enum"]
            | null
          opinions?: Json | null
          opinions_reextracted_at?: string | null
          role?:
            | Database["public"]["Enums"]["interview_report_role_enum"]
            | null
          role_description?: string | null
          role_title?: string | null
          stance?: Database["public"]["Enums"]["stance_type_enum"] | null
          summary?: string | null
          total_content_richness?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_report_interview_session_id_fkey"
            columns: ["interview_session_id"]
            isOneToOne: true
            referencedRelation: "interview_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      interview_sessions: {
        Row: {
          archived_at: string | null
          completed_at: string | null
          created_at: string
          id: string
          interview_config_id: string
          langfuse_session_id: string | null
          rating: number | null
          started_at: string
          updated_at: string
          user_id: string
        }
        Insert: {
          archived_at?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          interview_config_id: string
          langfuse_session_id?: string | null
          rating?: number | null
          started_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          archived_at?: string | null
          completed_at?: string | null
          created_at?: string
          id?: string
          interview_config_id?: string
          langfuse_session_id?: string | null
          rating?: number | null
          started_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "interview_sessions_interview_config_id_fkey"
            columns: ["interview_config_id"]
            isOneToOne: false
            referencedRelation: "interview_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      mirai_stances: {
        Row: {
          bill_id: string
          comment: string | null
          created_at: string
          id: string
          is_published: boolean
          publish_at: string | null
          publish_review_date: string | null
          published_at: string | null
          reason_points: string[]
          reason_summary: string | null
          supplements: Json
          type: Database["public"]["Enums"]["stance_type_enum"]
          updated_at: string
        }
        Insert: {
          bill_id: string
          comment?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          publish_at?: string | null
          publish_review_date?: string | null
          published_at?: string | null
          reason_points?: string[]
          reason_summary?: string | null
          supplements?: Json
          type: Database["public"]["Enums"]["stance_type_enum"]
          updated_at?: string
        }
        Update: {
          bill_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          is_published?: boolean
          publish_at?: string | null
          publish_review_date?: string | null
          published_at?: string | null
          reason_points?: string[]
          reason_summary?: string | null
          supplements?: Json
          type?: Database["public"]["Enums"]["stance_type_enum"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "mirai_stances_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: true
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      preview_tokens: {
        Row: {
          bill_id: string
          created_at: string
          created_by: string | null
          expires_at: string
          id: string
          token: string
        }
        Insert: {
          bill_id: string
          created_at?: string
          created_by?: string | null
          expires_at: string
          id?: string
          token: string
        }
        Update: {
          bill_id?: string
          created_at?: string
          created_by?: string | null
          expires_at?: string
          id?: string
          token?: string
        }
        Relationships: [
          {
            foreignKeyName: "preview_tokens_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      report_reactions: {
        Row: {
          created_at: string
          id: string
          interview_report_id: string
          reaction_type: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          interview_report_id: string
          reaction_type: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          interview_report_id?: string
          reaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "report_reactions_interview_report_id_fkey"
            columns: ["interview_report_id"]
            isOneToOne: false
            referencedRelation: "interview_report"
            referencedColumns: ["id"]
          },
        ]
      }
      tags: {
        Row: {
          created_at: string
          description: string | null
          featured_priority: number | null
          id: string
          label: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          featured_priority?: number | null
          id?: string
          label: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          description?: string | null
          featured_priority?: number | null
          id?: string
          label?: string
          updated_at?: string
        }
        Relationships: []
      }
      topic: {
        Row: {
          created_at: string
          description: string
          id: string
          parent_topic_id: string | null
          sort_order: number
          title: string
          version_id: string
        }
        Insert: {
          created_at?: string
          description: string
          id?: string
          parent_topic_id?: string | null
          sort_order?: number
          title: string
          version_id: string
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          parent_topic_id?: string | null
          sort_order?: number
          title?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topic_parent_same_version_fkey"
            columns: ["version_id", "parent_topic_id"]
            isOneToOne: false
            referencedRelation: "topic"
            referencedColumns: ["version_id", "id"]
          },
          {
            foreignKeyName: "topic_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "topic_analysis_version"
            referencedColumns: ["id"]
          },
        ]
      }
      topic_analysis_classifications: {
        Row: {
          id: string
          interview_report_id: string
          opinion_index: number
          topic_id: string
          version_id: string
        }
        Insert: {
          id?: string
          interview_report_id: string
          opinion_index: number
          topic_id: string
          version_id: string
        }
        Update: {
          id?: string
          interview_report_id?: string
          opinion_index?: number
          topic_id?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topic_analysis_classifications_interview_report_id_fkey"
            columns: ["interview_report_id"]
            isOneToOne: false
            referencedRelation: "interview_report"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topic_analysis_classifications_topic_id_fkey"
            columns: ["topic_id"]
            isOneToOne: false
            referencedRelation: "topic_analysis_topics"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topic_analysis_classifications_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "topic_analysis_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      topic_analysis_topics: {
        Row: {
          created_at: string
          description_md: string
          id: string
          name: string
          representative_opinions: Json
          sort_order: number
          version_id: string
        }
        Insert: {
          created_at?: string
          description_md: string
          id?: string
          name: string
          representative_opinions?: Json
          sort_order?: number
          version_id: string
        }
        Update: {
          created_at?: string
          description_md?: string
          id?: string
          name?: string
          representative_opinions?: Json
          sort_order?: number
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topic_analysis_topics_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "topic_analysis_versions"
            referencedColumns: ["id"]
          },
        ]
      }
      topic_analysis_version: {
        Row: {
          bill_id: string
          completed_at: string | null
          created_at: string
          current_step: string | null
          error_message: string | null
          id: string
          is_published: boolean
          model: string | null
          progress: Json | null
          prompt_version: string | null
          source_opinion_count: number | null
          started_at: string | null
          status: Database["public"]["Enums"]["topic_analysis_status"]
          trigger: string
          version: number
        }
        Insert: {
          bill_id: string
          completed_at?: string | null
          created_at?: string
          current_step?: string | null
          error_message?: string | null
          id?: string
          is_published?: boolean
          model?: string | null
          progress?: Json | null
          prompt_version?: string | null
          source_opinion_count?: number | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["topic_analysis_status"]
          trigger: string
          version: number
        }
        Update: {
          bill_id?: string
          completed_at?: string | null
          created_at?: string
          current_step?: string | null
          error_message?: string | null
          id?: string
          is_published?: boolean
          model?: string | null
          progress?: Json | null
          prompt_version?: string | null
          source_opinion_count?: number | null
          started_at?: string | null
          status?: Database["public"]["Enums"]["topic_analysis_status"]
          trigger?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "topic_analysis_version_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      topic_analysis_versions: {
        Row: {
          bill_id: string
          completed_at: string | null
          created_at: string
          current_step: string | null
          error_message: string | null
          id: string
          intermediate_results: Json | null
          phase_data: Json | null
          started_at: string | null
          status: string
          summary_md: string | null
          updated_at: string
          version: number
        }
        Insert: {
          bill_id: string
          completed_at?: string | null
          created_at?: string
          current_step?: string | null
          error_message?: string | null
          id?: string
          intermediate_results?: Json | null
          phase_data?: Json | null
          started_at?: string | null
          status?: string
          summary_md?: string | null
          updated_at?: string
          version: number
        }
        Update: {
          bill_id?: string
          completed_at?: string | null
          created_at?: string
          current_step?: string | null
          error_message?: string | null
          id?: string
          intermediate_results?: Json | null
          phase_data?: Json | null
          started_at?: string | null
          status?: string
          summary_md?: string | null
          updated_at?: string
          version?: number
        }
        Relationships: [
          {
            foreignKeyName: "topic_analysis_versions_bill_id_fkey"
            columns: ["bill_id"]
            isOneToOne: false
            referencedRelation: "bills"
            referencedColumns: ["id"]
          },
        ]
      }
      topic_opinion: {
        Row: {
          opinion_id: string
          topic_id: string
          version_id: string
        }
        Insert: {
          opinion_id: string
          topic_id: string
          version_id: string
        }
        Update: {
          opinion_id?: string
          topic_id?: string
          version_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "topic_opinion_opinion_id_fkey"
            columns: ["opinion_id"]
            isOneToOne: false
            referencedRelation: "interview_opinion"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "topic_opinion_topic_fk"
            columns: ["version_id", "topic_id"]
            isOneToOne: false
            referencedRelation: "topic"
            referencedColumns: ["version_id", "id"]
          },
          {
            foreignKeyName: "topic_opinion_version_id_fkey"
            columns: ["version_id"]
            isOneToOne: false
            referencedRelation: "topic_analysis_version"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      apply_admin_role_if_eligible: {
        Args: { target_user_id: string }
        Returns: boolean
      }
      bulk_publish_reports: {
        Args: {
          p_config_id: string
          p_max_moderation_score: number
          p_min_content_richness: number
        }
        Returns: number
      }
      count_bulk_publish_targets: {
        Args: {
          p_config_id: string
          p_max_moderation_score: number
          p_min_content_richness: number
        }
        Returns: number
      }
      count_public_reports_by_bill_ids: {
        Args: { p_bill_ids: string[] }
        Returns: {
          bill_id: string
          report_count: number
        }[]
      }
      count_public_reports_by_stance: {
        Args: { p_bill_id: string }
        Returns: {
          count: number
          stance: string
        }[]
      }
      count_reactions_by_report_ids: {
        Args: { report_ids: string[] }
        Returns: {
          cnt: number
          interview_report_id: string
          reaction_type: string
        }[]
      }
      count_sessions_by_config_ids: {
        Args: { p_config_ids: string[] }
        Returns: {
          interview_config_id: string
          session_count: number
        }[]
      }
      extract_assistant_question_id: {
        Args: { content: string }
        Returns: string
      }
      find_open_data_interview_reports: {
        Args: {
          p_cursor_created_at?: string
          p_cursor_id?: string
          p_limit: number
          p_min_public_reports: number
        }
        Returns: {
          bill_id: string
          bill_name: string
          created_at: string
          interview_session_id: string
          opinions: Json
          report_id: string
          role: string
          role_description: string
          role_title: string
          stance: string
          summary: string
        }[]
      }
      find_public_reports_by_bill_id_ordered_by_reactions: {
        Args: {
          p_bill_id: string
          p_limit?: number
          p_offset?: number
          p_sort_order?: string
          p_stance?: string
        }
        Returns: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["interview_report_role_enum"]
          role_title: string
          stance: Database["public"]["Enums"]["stance_type_enum"]
          summary: string
          total_content_richness: number
        }[]
      }
      find_sessions_ordered_by_helpful_count: {
        Args: {
          p_ascending?: boolean
          p_config_id: string
          p_limit?: number
          p_offset?: number
          p_role?: string
          p_stance?: string
          p_status?: string
          p_visibility?: string
        }
        Returns: {
          session_id: string
        }[]
      }
      find_sessions_ordered_by_message_count: {
        Args: {
          p_ascending?: boolean
          p_config_id: string
          p_limit?: number
          p_offset?: number
          p_role?: string
          p_stance?: string
          p_status?: string
          p_visibility?: string
        }
        Returns: {
          session_id: string
        }[]
      }
      find_sessions_ordered_by_moderation_score: {
        Args: {
          p_ascending?: boolean
          p_config_id: string
          p_limit?: number
          p_offset?: number
          p_role?: string
          p_stance?: string
          p_status?: string
          p_visibility?: string
        }
        Returns: {
          session_id: string
        }[]
      }
      find_sessions_ordered_by_total_content_richness: {
        Args: {
          p_ascending?: boolean
          p_config_id: string
          p_limit?: number
          p_offset?: number
          p_role?: string
          p_stance?: string
          p_status?: string
          p_visibility?: string
        }
        Returns: {
          session_id: string
        }[]
      }
      get_admin_users: {
        Args: never
        Returns: {
          created_at: string
          email: string
          id: string
          last_sign_in_at: string
        }[]
      }
      get_chat_usage_metrics: {
        Args: { p_bill_id?: string; p_from?: string; p_to?: string }
        Returns: {
          event_count: number
          prompt_name: string
          total_cost_usd: number
          total_tokens: number
          unique_session_count: number
          unique_user_count: number
        }[]
      }
      get_interview_message_counts: {
        Args: { session_ids: string[] }
        Returns: {
          interview_session_id: string
          message_count: number
        }[]
      }
      get_interview_metrics_by_bill: {
        Args: { p_bill_id?: string }
        Returns: {
          bill_id: string
          bill_name: string
          completed_count: number
          completion_rate: number
          conducted_count: number
          total_duration_seconds: number
          total_duration_seconds_under_1h: number
        }[]
      }
      get_interview_statistics: {
        Args: { p_config_id: string }
        Returns: {
          avg_cost_usd: number
          avg_message_count: number
          avg_rating: number
          avg_total_content_richness: number
          completed_sessions: number
          feedback_irrelevant_questions: number
          feedback_misunderstood: number
          feedback_not_aligned: number
          feedback_other: number
          feedback_too_many_questions: number
          median_duration_seconds: number
          public_by_user_count: number
          role_daily_life_affected_count: number
          role_general_citizen_count: number
          role_subject_expert_count: number
          role_work_related_count: number
          stance_against_count: number
          stance_for_count: number
          stance_neutral_count: number
          total_cost_usd: number
          total_duration_seconds: number
          total_duration_seconds_under_1h: number
          total_sessions: number
        }[]
      }
      get_question_answer_counts: {
        Args: { p_config_id: string }
        Returns: {
          answered_session_count: number
          asked_session_count: number
          question: string
          question_id: string
          question_order: number
        }[]
      }
      increment_api_rate_limit: {
        Args: { p_key: string; p_limit: number; p_window_start: string }
        Returns: boolean
      }
      is_admin: { Args: never; Returns: boolean }
      mark_opinions_extracted: {
        Args: { p_extracted_at: string; p_ids: string[] }
        Returns: undefined
      }
      publish_bill_diet_questions: {
        Args: { p_bill_id: string; p_expected_updated_at: string }
        Returns: number
      }
      publish_topic_analysis_version: {
        Args: { p_version_id: string }
        Returns: undefined
      }
      set_active_diet_session: {
        Args: { target_session_id: string }
        Returns: undefined
      }
      sum_chat_usage_cost: {
        Args: { from_iso: string; to_iso: string }
        Returns: number
      }
      unpublish_bill_diet_questions: {
        Args: { p_bill_id: string }
        Returns: number
      }
      unpublish_reports_by_config_id: {
        Args: { p_config_id: string }
        Returns: undefined
      }
      update_bill_diet_question_settings: {
        Args: {
          p_bill_id: string
          p_expected_updated_at: string
          p_hard_heading_texts: string[]
          p_is_published: boolean
          p_normal_heading_texts: string[]
          p_question_id: string
        }
        Returns: boolean
      }
      upsert_bill_diet_questions: {
        Args: { p_bill_id: string; p_questions: Json }
        Returns: Json
      }
    }
    Enums: {
      article_report_category:
        | "factual_error"
        | "outdated"
        | "unclear"
        | "other"
      bill_article_kind: "standard" | "ai_generated"
      bill_proposal_type: "cabinet" | "member"
      bill_publish_status: "draft" | "published" | "coming_soon"
      bill_status_enum:
        | "introduced"
        | "in_originating_house"
        | "in_receiving_house"
        | "enacted"
        | "rejected"
        | "preparing"
      bill_video_kind: "stance_decision" | "caucus"
      chat_role_enum: "user" | "system" | "assistant"
      difficulty_level_enum: "normal" | "hard"
      house_enum: "HR" | "HC"
      interview_config_status_enum: "public" | "closed"
      interview_feedback_tag_enum:
        | "irrelevant_questions"
        | "not_aligned"
        | "misunderstood"
        | "too_many_questions"
        | "other"
      interview_mode_enum: "loop" | "bulk" | "targeted"
      interview_report_role_enum:
        | "subject_expert"
        | "work_related"
        | "daily_life_affected"
        | "general_citizen"
      interview_role_enum: "assistant" | "user"
      moderation_status_enum: "ok" | "warning" | "ng"
      stance_type_enum:
        | "for"
        | "against"
        | "neutral"
        | "conditional_for"
        | "conditional_against"
        | "considering"
        | "continued_deliberation"
        | "free_vote"
      supplementary_resolution_stance: "for" | "against"
      topic_analysis_status: "pending" | "running" | "completed" | "failed"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  graphql_public: {
    Enums: {},
  },
  public: {
    Enums: {
      article_report_category: [
        "factual_error",
        "outdated",
        "unclear",
        "other",
      ],
      bill_article_kind: ["standard", "ai_generated"],
      bill_proposal_type: ["cabinet", "member"],
      bill_publish_status: ["draft", "published", "coming_soon"],
      bill_status_enum: [
        "introduced",
        "in_originating_house",
        "in_receiving_house",
        "enacted",
        "rejected",
        "preparing",
      ],
      bill_video_kind: ["stance_decision", "caucus"],
      chat_role_enum: ["user", "system", "assistant"],
      difficulty_level_enum: ["normal", "hard"],
      house_enum: ["HR", "HC"],
      interview_config_status_enum: ["public", "closed"],
      interview_feedback_tag_enum: [
        "irrelevant_questions",
        "not_aligned",
        "misunderstood",
        "too_many_questions",
        "other",
      ],
      interview_mode_enum: ["loop", "bulk", "targeted"],
      interview_report_role_enum: [
        "subject_expert",
        "work_related",
        "daily_life_affected",
        "general_citizen",
      ],
      interview_role_enum: ["assistant", "user"],
      moderation_status_enum: ["ok", "warning", "ng"],
      stance_type_enum: [
        "for",
        "against",
        "neutral",
        "conditional_for",
        "conditional_against",
        "considering",
        "continued_deliberation",
        "free_vote",
      ],
      supplementary_resolution_stance: ["for", "against"],
      topic_analysis_status: ["pending", "running", "completed", "failed"],
    },
  },
} as const

