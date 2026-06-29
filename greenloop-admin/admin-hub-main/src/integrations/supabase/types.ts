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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      analytics_daily: {
        Row: {
          co2_saved: number | null
          created_at: string | null
          date: string
          id: string
          landfill_reduction: number | null
          total_pickups: number | null
          total_weight: number | null
        }
        Insert: {
          co2_saved?: number | null
          created_at?: string | null
          date: string
          id?: string
          landfill_reduction?: number | null
          total_pickups?: number | null
          total_weight?: number | null
        }
        Update: {
          co2_saved?: number | null
          created_at?: string | null
          date?: string
          id?: string
          landfill_reduction?: number | null
          total_pickups?: number | null
          total_weight?: number | null
        }
        Relationships: []
      }
      delivery_partners: {
        Row: {
          created_at: string | null
          id: string
          is_active: boolean | null
          license_number: string | null
          name: string
          phone: string
          rating: number | null
          status: Database["public"]["Enums"]["partner_status"] | null
          total_pickups: number | null
          updated_at: string | null
          user_id: string | null
          vehicle_type: string | null
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          license_number?: string | null
          name: string
          phone: string
          rating?: number | null
          status?: Database["public"]["Enums"]["partner_status"] | null
          total_pickups?: number | null
          updated_at?: string | null
          user_id?: string | null
          vehicle_type?: string | null
        }
        Update: {
          created_at?: string | null
          id?: string
          is_active?: boolean | null
          license_number?: string | null
          name?: string
          phone?: string
          rating?: number | null
          status?: Database["public"]["Enums"]["partner_status"] | null
          total_pickups?: number | null
          updated_at?: string | null
          user_id?: string | null
          vehicle_type?: string | null
        }
        Relationships: []
      }
      notifications: {
        Row: {
          created_at: string | null
          id: string
          is_read: boolean | null
          message: string
          title: string
          type: string | null
          user_id: string
        }
        Insert: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message: string
          title: string
          type?: string | null
          user_id: string
        }
        Update: {
          created_at?: string | null
          id?: string
          is_read?: boolean | null
          message?: string
          title?: string
          type?: string | null
          user_id?: string
        }
        Relationships: []
      }
      pickups: {
        Row: {
          actual_weight: number | null
          address: string
          ai_estimated_price: number | null
          created_at: string | null
          delivered_at: string | null
          delivery_partner_id: string | null
          estimated_weight: number
          final_price: number | null
          id: string
          latitude: number | null
          longitude: number | null
          notes: string | null
          picked_at: string | null
          recycling_company_id: string | null
          scheduled_date: string | null
          scheduled_time: string | null
          status: Database["public"]["Enums"]["pickup_status"] | null
          updated_at: string | null
          user_id: string
          waste_type: Database["public"]["Enums"]["waste_type"]
        }
        Insert: {
          actual_weight?: number | null
          address: string
          ai_estimated_price?: number | null
          created_at?: string | null
          delivered_at?: string | null
          delivery_partner_id?: string | null
          estimated_weight: number
          final_price?: number | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          picked_at?: string | null
          recycling_company_id?: string | null
          scheduled_date?: string | null
          scheduled_time?: string | null
          status?: Database["public"]["Enums"]["pickup_status"] | null
          updated_at?: string | null
          user_id: string
          waste_type: Database["public"]["Enums"]["waste_type"]
        }
        Update: {
          actual_weight?: number | null
          address?: string
          ai_estimated_price?: number | null
          created_at?: string | null
          delivered_at?: string | null
          delivery_partner_id?: string | null
          estimated_weight?: number
          final_price?: number | null
          id?: string
          latitude?: number | null
          longitude?: number | null
          notes?: string | null
          picked_at?: string | null
          recycling_company_id?: string | null
          scheduled_date?: string | null
          scheduled_time?: string | null
          status?: Database["public"]["Enums"]["pickup_status"] | null
          updated_at?: string | null
          user_id?: string
          waste_type?: Database["public"]["Enums"]["waste_type"]
        }
        Relationships: [
          {
            foreignKeyName: "pickups_delivery_partner_id_fkey"
            columns: ["delivery_partner_id"]
            isOneToOne: false
            referencedRelation: "delivery_partners"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "pickups_recycling_company_id_fkey"
            columns: ["recycling_company_id"]
            isOneToOne: false
            referencedRelation: "recycling_companies"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          address: string | null
          avatar_url: string | null
          created_at: string | null
          full_name: string | null
          id: string
          phone: string | null
          rewards_points: number | null
          updated_at: string | null
          user_id: string
        }
        Insert: {
          address?: string | null
          avatar_url?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          rewards_points?: number | null
          updated_at?: string | null
          user_id: string
        }
        Update: {
          address?: string | null
          avatar_url?: string | null
          created_at?: string | null
          full_name?: string | null
          id?: string
          phone?: string | null
          rewards_points?: number | null
          updated_at?: string | null
          user_id?: string
        }
        Relationships: []
      }
      recycling_companies: {
        Row: {
          capacity: number
          contact_email: string | null
          contact_phone: string | null
          created_at: string | null
          current_load: number | null
          id: string
          is_active: boolean | null
          location: string
          name: string
          updated_at: string | null
          waste_types: Database["public"]["Enums"]["waste_type"][]
        }
        Insert: {
          capacity: number
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          current_load?: number | null
          id?: string
          is_active?: boolean | null
          location: string
          name: string
          updated_at?: string | null
          waste_types: Database["public"]["Enums"]["waste_type"][]
        }
        Update: {
          capacity?: number
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string | null
          current_load?: number | null
          id?: string
          is_active?: boolean | null
          location?: string
          name?: string
          updated_at?: string | null
          waste_types?: Database["public"]["Enums"]["waste_type"][]
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["user_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["user_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      partner_status: "available" | "busy" | "offline"
      pickup_status:
        | "pending"
        | "assigned"
        | "picked"
        | "delivered"
        | "cancelled"
      user_role: "user" | "admin" | "delivery_partner"
      waste_type:
        | "plastic"
        | "paper"
        | "metal"
        | "glass"
        | "organic"
        | "e_waste"
        | "textile"
        | "mixed"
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
  public: {
    Enums: {
      partner_status: ["available", "busy", "offline"],
      pickup_status: [
        "pending",
        "assigned",
        "picked",
        "delivered",
        "cancelled",
      ],
      user_role: ["user", "admin", "delivery_partner"],
      waste_type: [
        "plastic",
        "paper",
        "metal",
        "glass",
        "organic",
        "e_waste",
        "textile",
        "mixed",
      ],
    },
  },
} as const
