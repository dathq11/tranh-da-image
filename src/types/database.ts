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
      colors: {
        Row: {
          hex: string
          name_vi: string
          slug: string
          sort: number
        }
        ComputedFields: never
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
        ComputedFields: never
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
          orientation?: never
          palette_hex?: string[]
          phash?: string | null
          posted_at?: string
          px_height?: number | null
          px_width?: number | null
          search_text?: never
          size_area?: never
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
          orientation?: never
          palette_hex?: string[]
          phash?: string | null
          posted_at?: string
          px_height?: number | null
          px_width?: number | null
          search_text?: never
          size_area?: never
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
        ComputedFields: never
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
        ComputedFields: never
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
        ComputedFields: never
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
      current_app_role: { Args: Record<PropertyKey, never>; Returns: string }
      f_unaccent: { Args: { "": string }; Returns: string }
      image_object_readable: { Args: { p_name: string }; Returns: boolean }
      image_object_writable: { Args: { p_name: string }; Returns: boolean }
      image_size_presets: {
        Args: { p_limit?: number }
        Returns: {
          count: number
          h: number
          w: number
        }[]
      }
      image_tags: {
        Args: Record<PropertyKey, never>
        Returns: {
          count: number
          tag: string
        }[]
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_staff_or_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      next_image_code: { Args: { prefix?: string }; Returns: string }
      record_share_view: { Args: { p_id: string }; Returns: undefined }
      similar_images: {
        Args: { p_id: string; p_limit?: number }
        Returns: {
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
        }[]
        SetofOptions: {
          from: "*"
          to: "images"
          isOneToOne: false
          isSetofReturn: true
        }
      }
      soft_delete_image: { Args: { p_id: string }; Returns: boolean }
    }
    Enums: {
      [_ in never]: never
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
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
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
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
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
