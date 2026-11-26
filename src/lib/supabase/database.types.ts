export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          username: string;
          display_name: string | null;
          bio: string | null;
          avatar_url: string | null;
          banner_url: string | null;
          tagline: string | null;
          social_links: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          username: string;
          display_name?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          banner_url?: string | null;
          tagline?: string | null;
          social_links?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          username?: string;
          display_name?: string | null;
          bio?: string | null;
          avatar_url?: string | null;
          banner_url?: string | null;
          tagline?: string | null;
          social_links?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      folders: {
        Row: {
          id: string;
          user_id: string;
          name: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      drafts: {
        Row: {
          id: string;
          user_id: string;
          title: string;
          content: string;
          content_type: 'poem' | 'story' | 'quote' | 'note';
          folder_id: string | null;
          word_count: number;
          status: 'draft' | 'archived';
          formatting?: Json | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title?: string;
          content?: string;
          content_type?: 'poem' | 'story' | 'quote' | 'note';
          folder_id?: string | null;
          word_count?: number;
          status?: 'draft' | 'archived';
          formatting?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          title?: string;
          content?: string;
          content_type?: 'poem' | 'story' | 'quote' | 'note';
          folder_id?: string | null;
          word_count?: number;
          status?: 'draft' | 'archived';
          formatting?: Json | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      draft_versions: {
        Row: {
          id: string;
          draft_id: string;
          content: string;
          title: string | null;
          saved_at: string;
        };
        Insert: {
          id?: string;
          draft_id: string;
          content: string;
          title?: string | null;
          saved_at?: string;
        };
        Update: {
          id?: string;
          draft_id?: string;
          content?: string;
          title?: string | null;
          saved_at?: string;
        };
        Relationships: [];
      };
      published_works: {
        Row: {
          id: string;
          user_id: string;
          slug: string;
          title: string;
          content: string;
          content_type: 'poem' | 'story' | 'quote';
          theme: Json | null;
          ambient_audio: string | null;
          visibility: 'public' | 'unlisted' | 'private';
          draft_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          slug: string;
          title: string;
          content: string;
          content_type?: 'poem' | 'story' | 'quote';
          theme?: Json | null;
          ambient_audio?: string | null;
          visibility?: 'public' | 'unlisted' | 'private';
          draft_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          slug?: string;
          title?: string;
          content?: string;
          content_type?: 'poem' | 'story' | 'quote';
          theme?: Json | null;
          ambient_audio?: string | null;
          visibility?: 'public' | 'unlisted' | 'private';
          draft_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      collections: {
        Row: {
          id: string;
          owner_id: string;
          title: string;
          description: string | null;
          cover_url: string | null;
          visibility: 'public' | 'private';
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          title: string;
          description?: string | null;
          cover_url?: string | null;
          visibility?: 'public' | 'private';
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          title?: string;
          description?: string | null;
          cover_url?: string | null;
          visibility?: 'public' | 'private';
          created_at?: string;
        };
        Relationships: [];
      };
      collection_items: {
        Row: {
          id: string;
          collection_id: string;
          work_id: string;
          contributor_id: string | null;
          order_index: number;
          added_at: string;
        };
        Insert: {
          id?: string;
          collection_id: string;
          work_id: string;
          contributor_id?: string | null;
          order_index?: number;
          added_at?: string;
        };
        Update: {
          id?: string;
          collection_id?: string;
          work_id?: string;
          contributor_id?: string | null;
          order_index?: number;
          added_at?: string;
        };
        Relationships: [];
      };
      carousel_designs: {
        Row: {
          id: string;
          user_id: string;
          draft_id: string | null;
          slides: Json;
          settings: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          draft_id?: string | null;
          slides: Json;
          settings: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          draft_id?: string | null;
          slides?: Json;
          settings?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      inspiration_saves: {
        Row: {
          id: string;
          user_id: string;
          category: string;
          title: string | null;
          content: Json;
          source_input: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          category: string;
          title?: string | null;
          content: Json;
          source_input?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          category?: string;
          title?: string | null;
          content?: Json;
          source_input?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      templates: {
        Row: {
          id: string;
          creator_id: string | null;
          name: string;
          description: string | null;
          category: string;
          preview_url: string | null;
          config: Json;
          is_public: boolean;
          likes_count: number;
          uses_count: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          creator_id?: string | null;
          name: string;
          description?: string | null;
          category: string;
          preview_url?: string | null;
          config: Json;
          is_public?: boolean;
          likes_count?: number;
          uses_count?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          creator_id?: string | null;
          name?: string;
          description?: string | null;
          category?: string;
          preview_url?: string | null;
          config?: Json;
          is_public?: boolean;
          likes_count?: number;
          uses_count?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      template_likes: {
        Row: {
          id: string;
          user_id: string;
          template_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          template_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          template_id?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      page_views: {
        Row: {
          id: string;
          work_id: string;
          viewer_id: string | null;
          user_agent: string | null;
          referrer: string | null;
          viewed_at: string;
        };
        Insert: {
          id?: string;
          work_id: string;
          viewer_id?: string | null;
          user_agent?: string | null;
          referrer?: string | null;
          viewed_at?: string;
        };
        Update: {
          id?: string;
          work_id?: string;
          viewer_id?: string | null;
          user_agent?: string | null;
          referrer?: string | null;
          viewed_at?: string;
        };
        Relationships: [];
      };
      line_highlights: {
        Row: {
          id: string;
          work_id: string;
          viewer_id: string | null;
          line_text: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          work_id: string;
          viewer_id?: string | null;
          line_text: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          work_id?: string;
          viewer_id?: string | null;
          line_text?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      quote_shares: {
        Row: {
          id: string;
          work_id: string;
          viewer_id: string | null;
          quote_text: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          work_id: string;
          viewer_id?: string | null;
          quote_text: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          work_id?: string;
          viewer_id?: string | null;
          quote_text?: string;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}

export type ProfileRow = Database['public']['Tables']['profiles']['Row'];
export type FolderRow = Database['public']['Tables']['folders']['Row'];
export type DraftRow = Database['public']['Tables']['drafts']['Row'];
export type DraftVersionRow = Database['public']['Tables']['draft_versions']['Row'];
export type PublishedWorkRow = Database['public']['Tables']['published_works']['Row'];
export type CarouselDesignRow = Database['public']['Tables']['carousel_designs']['Row'];
export type InspirationSaveRow = Database['public']['Tables']['inspiration_saves']['Row'];
export type PageViewRow = Database['public']['Tables']['page_views']['Row'];
export type LineHighlightRow = Database['public']['Tables']['line_highlights']['Row'];
export type QuoteShareRow = Database['public']['Tables']['quote_shares']['Row'];
export type TemplateRow = Database['public']['Tables']['templates']['Row'];
export type CollectionRow = Database['public']['Tables']['collections']['Row'];
export type CollectionItemRow = Database['public']['Tables']['collection_items']['Row'];
