// Mirrors the output of:
//   supabase gen types typescript --local > src/types/database.ts
// for supabase/migrations/20261207000001_init.sql.
// Regenerate with the command above once a Supabase project is linked; do not edit by hand afterwards.

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  public: {
    Tables: {
      colors: {
        Row: {
          hex: string
          name_vi: string
          slug: string
          sort: number
        }
        Insert: {
          hex: string
          name_vi: string
          slug: string
          sort?: number
        }
        Update: {
          hex?: string
          name_vi?: string
          slug?: string
          sort?: number
        }
        Relationships: []
      }
      images: {
        Row: {
          blurhash: string | null
          code: string
          colors: string[]
          created_at: string
          created_by: string | null
          deleted_at: string | null
          file_size: number | null
          id: string
          medium_path: string
          mime: string | null
          note: string | null
          ocr_confidence: number | null
          ocr_status: string
          ocr_text: string | null
          orientation: string | null
          palette_hex: string[]
          phash: string | null
          posted_at: string
          px_height: number | null
          px_width: number | null
          search_text: string | null
          size_area: number | null
          size_h_cm: number | null
          size_raw: string | null
          size_w_cm: number | null
          stone_type: string | null
          storage_path: string
          tags: string[]
          thumb_path: string
          title: string | null
          updated_at: string
        }
        Insert: {
          blurhash?: string | null
          code: string
          colors?: string[]
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          file_size?: number | null
          id?: string
          medium_path: string
          mime?: string | null
          note?: string | null
          ocr_confidence?: number | null
          ocr_status?: string
          ocr_text?: string | null
          palette_hex?: string[]
          phash?: string | null
          posted_at?: string
          px_height?: number | null
          px_width?: number | null
          size_h_cm?: number | null
          size_raw?: string | null
          size_w_cm?: number | null
          stone_type?: string | null
          storage_path: string
          tags?: string[]
          thumb_path: string
          title?: string | null
          updated_at?: string
        }
        Update: {
          blurhash?: string | null
          code?: string
          colors?: string[]
          created_at?: string
          created_by?: string | null
          deleted_at?: string | null
          file_size?: number | null
          id?: string
          medium_path?: string
          mime?: string | null
          note?: string | null
          ocr_confidence?: number | null
          ocr_status?: string
          ocr_text?: string | null
          palette_hex?: string[]
          phash?: string | null
          posted_at?: string
          px_height?: number | null
          px_width?: number | null
          size_h_cm?: number | null
          size_raw?: string | null
          size_w_cm?: number | null
          stone_type?: string | null
          storage_path?: string
          tags?: string[]
          thumb_path?: string
          title?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "images_stone_type_fkey"
            columns: ["stone_type"]
            isOneToOne: false
            referencedRelation: "stone_types"
            referencedColumns: ["slug"]
          },
        ]
      }
      profiles: {
        Row: {
          full_name: string | null
          id: string
          role: string
        }
        Insert: {
          full_name?: string | null
          id: string
          role?: string
        }
        Update: {
          full_name?: string | null
          id?: string
          role?: string
        }
        Relationships: []
      }
      shares: {
        Row: {
          allow_download: boolean
          created_at: string
          created_by: string | null
          expires_at: string | null
          id: string
          image_ids: string[]
          title: string | null
          token: string
          view_count: number
        }
        Insert: {
          allow_download?: boolean
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          image_ids: string[]
          title?: string | null
          token: string
          view_count?: number
        }
        Update: {
          allow_download?: boolean
          created_at?: string
          created_by?: string | null
          expires_at?: string | null
          id?: string
          image_ids?: string[]
          title?: string | null
          token?: string
          view_count?: number
        }
        Relationships: []
      }
      stone_types: {
        Row: {
          name_vi: string
          slug: string
        }
        Insert: {
          name_vi: string
          slug: string
        }
        Update: {
          name_vi?: string
          slug?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      current_app_role: { Args: never; Returns: string }
      f_unaccent: { Args: { "": string }; Returns: string }
      is_admin: { Args: never; Returns: boolean }
      is_staff_or_admin: { Args: never; Returns: boolean }
      record_share_view: { Args: { p_id: string }; Returns: undefined }
      image_size_presets: {
        Args: { p_limit?: number }
        Returns: { count: number; h: number; w: number }[]
      }
      image_tags: { Args: never; Returns: { count: number; tag: string }[] }
      next_image_code: { Args: { prefix?: string }; Returns: string }
      soft_delete_image: { Args: { p_id: string }; Returns: boolean }
      similar_images: {
        Args: { p_id: string; p_limit?: number }
        Returns: Database["public"]["Tables"]["images"]["Row"][]
        SetofOptions: { from: "*"; to: "images"; isOneToOne: false; isSetofReturn: true }
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type PublicSchema = Database["public"]

export type Tables<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Row"]
export type TablesInsert<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Insert"]
export type TablesUpdate<T extends keyof PublicSchema["Tables"]> =
  PublicSchema["Tables"][T]["Update"]
