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
      achievements: {
        Row: {
          created_at: string
          criteria: NonNullable<Json>
          description: string
          icon: string
          id: string
          name: string
          points: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          criteria?: NonNullable<Json>
          description: string
          icon: string
          id: string
          name: string
          points?: number
        }
        Update: {
          created_at?: string
          criteria?: NonNullable<Json>
          description?: string
          icon?: string
          id?: string
          name?: string
          points?: number
        }
        Relationships: []
      }
      eco_rewards: {
        Row: {
          active: boolean
          cost: number
          created_at: string
          icon: string
          id: string
          name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          cost?: number
          created_at?: string
          icon?: string
          id?: string
          name: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          cost?: number
          created_at?: string
          icon?: string
          id?: string
          name?: string
          updated_at?: string
        }
        Relationships: []
      }
      missions: {
        Row: {
          active: boolean
          created_at: string
          criteria: NonNullable<Json>
          description: string
          icon: string
          id: string
          name: string
          period: string
          reward_points: number
          target: number
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          criteria?: NonNullable<Json>
          description: string
          icon: string
          id: string
          name: string
          period: string
          reward_points?: number
          target?: number
        }
        Update: {
          active?: boolean
          created_at?: string
          criteria?: NonNullable<Json>
          description?: string
          icon?: string
          id?: string
          name?: string
          period?: string
          reward_points?: number
          target?: number
        }
        Relationships: []
      }
      notification_preferences: {
        Row: {
          achievements_frequency: string
          achievements_scope: string
          activity_digest: string
          app_channel: boolean
          push_channel: boolean
          email_channel: boolean
          enabled: boolean
          language: string
          level_up: boolean
          mission_completed: boolean
          order_confirmed: boolean
          order_delivered: boolean
          order_preparation: boolean
          order_sent: boolean
          orders_frequency: string
          receive_end: string
          receive_start: string
          receive_window: boolean
          shop_frequency: string
          shop_gifts: boolean
          shop_news: boolean
          shop_rewards: boolean
          shop_specials: boolean
          silent: boolean
          silent_end: string
          silent_start: string
          timezone: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievements_frequency?: string
          achievements_scope?: string
          activity_digest?: string
          app_channel?: boolean
          push_channel?: boolean
          email_channel?: boolean
          enabled?: boolean
          language?: string
          level_up?: boolean
          mission_completed?: boolean
          order_confirmed?: boolean
          order_delivered?: boolean
          order_preparation?: boolean
          order_sent?: boolean
          orders_frequency?: string
          receive_end?: string
          receive_start?: string
          receive_window?: boolean
          shop_frequency?: string
          shop_gifts?: boolean
          shop_news?: boolean
          shop_rewards?: boolean
          shop_specials?: boolean
          silent?: boolean
          silent_end?: string
          silent_start?: string
          timezone?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          achievements_frequency?: string
          achievements_scope?: string
          activity_digest?: string
          app_channel?: boolean
          push_channel?: boolean
          email_channel?: boolean
          enabled?: boolean
          language?: string
          level_up?: boolean
          mission_completed?: boolean
          order_confirmed?: boolean
          order_delivered?: boolean
          order_preparation?: boolean
          order_sent?: boolean
          orders_frequency?: string
          receive_end?: string
          receive_start?: string
          receive_window?: boolean
          shop_frequency?: string
          shop_gifts?: boolean
          shop_news?: boolean
          shop_rewards?: boolean
          shop_specials?: boolean
          silent?: boolean
          silent_end?: string
          silent_start?: string
          timezone?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "producer_directory"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notification_preferences_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: true
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          category: string
          created_at: string
          critical: boolean
          deliver_at: string | null
          delivery_state: string
          digest: string
          event_key: string | null
          event_type: string
          icon: string
          id: string
          msg: string
          read: boolean
          special: boolean
          title: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          category?: string
          created_at?: string
          critical?: boolean
          deliver_at?: string | null
          delivery_state?: string
          digest?: string
          event_key?: string | null
          event_type?: string
          icon?: string
          id?: string
          msg: string
          read?: boolean
          special?: boolean
          title: string
          user_id: string
        }
        Update: {
          category?: string
          created_at?: string
          critical?: boolean
          deliver_at?: string | null
          delivery_state?: string
          digest?: string
          event_key?: string | null
          event_type?: string
          icon?: string
          id?: string
          msg?: string
          read?: boolean
          special?: boolean
          title?: string
          user_id?: string
        }
        Relationships: []
      }
      orders: {
        Row: {
          address: string
          arrived_at: string | null
          buyer_type: string
          producer_id: string
          client_id: string | null
          created_at: string
          customer_name: string
          customer_note: string | null
          delivered_at: string | null
          delivery_id: string | null
          delivery_latitude: number | null
          delivery_longitude: number | null
          fulfillment_type: string
          id: string
          is_reward: boolean
          items: NonNullable<Json>
          method: string
          on_way_at: string | null
          order_number: number
          queue_started_at: string | null
          quote_id: string | null
          ready_at: string | null
          shipping_details: Json | null
          shipping_fee: number
          status: Database["public"]["Enums"]["order_status"]
          total: number
        }
        ComputedFields: never
        Insert: {
          address: string
          arrived_at?: string | null
          buyer_type?: string
          producer_id: string
          client_id?: string | null
          created_at?: string
          customer_name?: string
          customer_note?: string | null
          delivered_at?: string | null
          delivery_id?: string | null
          delivery_latitude?: number | null
          delivery_longitude?: number | null
          fulfillment_type?: string
          id?: string
          is_reward?: boolean
          items: NonNullable<Json>
          method: string
          on_way_at?: string | null
          order_number?: number
          queue_started_at?: string | null
          quote_id?: string | null
          ready_at?: string | null
          shipping_details?: Json | null
          shipping_fee?: number
          status?: Database["public"]["Enums"]["order_status"]
          total?: number
        }
        Update: {
          address?: string
          arrived_at?: string | null
          buyer_type?: string
          producer_id?: string
          client_id?: string | null
          created_at?: string
          customer_name?: string
          customer_note?: string | null
          delivered_at?: string | null
          delivery_id?: string | null
          delivery_latitude?: number | null
          delivery_longitude?: number | null
          fulfillment_type?: string
          id?: string
          is_reward?: boolean
          items?: NonNullable<Json>
          method?: string
          on_way_at?: string | null
          order_number?: number
          queue_started_at?: string | null
          quote_id?: string | null
          ready_at?: string | null
          shipping_details?: Json | null
          shipping_fee?: number
          status?: Database["public"]["Enums"]["order_status"]
          total?: number
        }
        Relationships: []
      }
      point_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          meta: Json | null
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          meta?: Json | null
          reason: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          meta?: Json | null
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
      producer_profiles: {
        Row: {
          address: string
          city: string
          created_at: string
          description: string | null
          farm_name: string
          id: string
          latitude: number | null
          longitude: number | null
          phone: string
          photo_url: string | null
          producer_id: string
          state: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address: string
          city: string
          created_at?: string
          description?: string | null
          farm_name: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          phone: string
          photo_url?: string | null
          producer_id: string
          state: string
          updated_at?: string
        }
        Update: {
          address?: string
          city?: string
          created_at?: string
          description?: string | null
          farm_name?: string
          id?: string
          latitude?: number | null
          longitude?: number | null
          phone?: string
          photo_url?: string | null
          producer_id?: string
          state?: string
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          category: string
          created_at: string
          eco_tag: string | null
          expires_at: string | null
          icon: string
          id: string
          image_url: string | null
          is_organic: boolean
          name: string
          price: number
          producer_id: string
          stock: number
          unit: string
          wholesale_min_qty: number | null
          wholesale_price: number | null
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          eco_tag?: string | null
          expires_at?: string | null
          icon?: string
          id?: string
          image_url?: string | null
          is_organic?: boolean
          name: string
          price: number
          producer_id: string
          stock?: number
          unit?: string
          wholesale_min_qty?: number | null
          wholesale_price?: number | null
        }
        Update: {
          category?: string
          created_at?: string
          eco_tag?: string | null
          expires_at?: string | null
          icon?: string
          id?: string
          image_url?: string | null
          is_organic?: boolean
          name?: string
          price?: number
          producer_id?: string
          stock?: number
          unit?: string
          wholesale_min_qty?: number | null
          wholesale_price?: number | null
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          active_coupon: number | null
          created_at: string
          delivery_scope: string
          eco_points: number
          email: string
          id: string
          name: string
          updated_at: string
          user_type: Database["public"]["Enums"]["user_type"]
          xp: number
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          active_coupon?: number | null
          created_at?: string
          delivery_scope?: string
          eco_points?: number
          email: string
          id: string
          name: string
          updated_at?: string
          user_type?: Database["public"]["Enums"]["user_type"]
          xp?: number
        }
        Update: {
          avatar_url?: string | null
          active_coupon?: number | null
          created_at?: string
          delivery_scope?: string
          eco_points?: number
          email?: string
          id?: string
          name?: string
          updated_at?: string
          user_type?: Database["public"]["Enums"]["user_type"]
          xp?: number
        }
        Relationships: []
      }
      recurring_order_items: {
        Row: {
          created_at: string
          id: string
          product_id: string
          qty: number
          recurring_order_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          product_id: string
          qty?: number
          recurring_order_id: string
        }
        Update: {
          created_at?: string
          id?: string
          product_id?: string
          qty?: number
          recurring_order_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "recurring_order_items_recurring_order_id_fkey"
            columns: ["recurring_order_id"]
            isOneToOne: false
            referencedRelation: "recurring_orders"
            referencedColumns: ["id"]
          },
        ]
      }
      recurring_orders: {
        Row: {
          active: boolean
          created_at: string
          frequency: string
          id: string
          name: string
          next_date: string | null
          restaurant_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean
          created_at?: string
          frequency?: string
          id?: string
          name: string
          next_date?: string | null
          restaurant_id: string
          updated_at?: string
        }
        Update: {
          active?: boolean
          created_at?: string
          frequency?: string
          id?: string
          name?: string
          next_date?: string | null
          restaurant_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      restaurant_profiles: {
        Row: {
          address: string
          city: string
          cnpj: string
          created_at: string
          id: string
          phone: string
          restaurant_id: string
          state: string
          trade_name: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          address: string
          city: string
          cnpj: string
          created_at?: string
          id?: string
          phone: string
          restaurant_id: string
          state: string
          trade_name: string
          updated_at?: string
        }
        Update: {
          address?: string
          city?: string
          cnpj?: string
          created_at?: string
          id?: string
          phone?: string
          restaurant_id?: string
          state?: string
          trade_name?: string
          updated_at?: string
        }
        Relationships: []
      }
      shipping_rates: {
        Row: {
          fee: number
          id: string
          max_km: number
        }
        ComputedFields: never
        Insert: {
          fee: number
          id?: string
          max_km: number
        }
        Update: {
          fee?: number
          id?: string
          max_km?: number
        }
        Relationships: []
      }
      user_achievements: {
        Row: {
          achievement_id: string
          id: string
          unlocked_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          achievement_id: string
          id?: string
          unlocked_at?: string
          user_id: string
        }
        Update: {
          achievement_id?: string
          id?: string
          unlocked_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_achievements_achievement_id_fkey"
            columns: ["achievement_id"]
            isOneToOne: false
            referencedRelation: "achievements"
            referencedColumns: ["id"]
          },
        ]
      }
      user_impact: {
        Row: {
          co2_saved_g: number
          organic_items: number
          producers_supported: number
          total_orders: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          co2_saved_g?: number
          organic_items?: number
          producers_supported?: number
          total_orders?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          co2_saved_g?: number
          organic_items?: number
          producers_supported?: number
          total_orders?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_missions: {
        Row: {
          claimed: boolean
          created_at: string
          id: string
          mission_id: string
          period_key: string
          progress: number
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          claimed?: boolean
          created_at?: string
          id?: string
          mission_id: string
          period_key: string
          progress?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          claimed?: boolean
          created_at?: string
          id?: string
          mission_id?: string
          period_key?: string
          progress?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "user_missions_mission_id_fkey"
            columns: ["mission_id"]
            isOneToOne: false
            referencedRelation: "missions"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      xp_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          meta: Json | null
          reason: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          id?: string
          meta?: Json | null
          reason: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          meta?: Json | null
          reason?: string
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      producer_directory: {
        Row: {
          id: string | null
          name: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string | null
          name?: string | null
        }
        Update: {
          id?: string | null
          name?: string | null
        }
        Relationships: []
      }
    }
    Functions: {
      calculate_delivery_shipping: {
        Args: { _latitude: number; _longitude: number; _product_ids: string[] }
        Returns: Json
      }
      client_contacts_for_producer: {
        Args: Record<PropertyKey, never>
        Returns: {
          email: string
          id: string
          name: string
        }[]
      }
      debit_eco_points: {
        Args: { _cost: number; _user_id: string }
        Returns: number
      }
      decrement_stock: {
        Args: { _product_id: string; _qty: number }
        Returns: number
      }
      eco_store_owner_id: { Args: Record<PropertyKey, never>; Returns: string }
      emit_greenbox_notification: {
        Args: {
          _category: string
          _critical?: boolean
          _event: string
          _key: string
          _msg: string
          _special?: boolean
          _title: string
          _user: string
        }
        Returns: undefined
      }
      flush_notification_digests: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_monthly_ranking: {
        Args: { _limit?: number }
        Returns: {
          name: string
          total_points: number
          user_id: string
        }[]
      }
      get_order_queue_position: { Args: { _order_id: string }; Returns: number }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      notification_in_hours: {
        Args: { _end: string; _start: string; _time: string }
        Returns: boolean
      }
      notification_plan: {
        Args: {
          _category: string
          _critical: boolean
          _event: string
          _now: string
          _prefs: Json
          _special: boolean
        }
        Returns: Json
      }
      order_belongs_to_producer: {
        Args: { _items: Json; _uid: string }
        Returns: boolean
      }
      place_counter_order: {
        Args: { _customer_name: string; _items: Json; _method: string; _request_id: string; _note?: string }
        Returns: { id: string; order_number: number }[]
      }
      place_pickup_order: {
        Args: { _items: Json; _method: string; _note?: string }
        Returns: { id: string; order_number: number }[]
      }
      public_producer_profiles: {
        Args: { _ids: string[] }
        Returns: {
          address: string
          city: string
          description: string
          farm_name: string
          photo_url: string
          producer_id: string
          state: string
        }[]
      }
      shipping_distance_km: {
        Args: { _lat1: number; _lat2: number; _lng1: number; _lng2: number }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user" | "ecopontos"
      order_status:
        | "preparando"
        | "pronto"
        | "a_caminho"
        | "chegou"
        | "entregue"
      user_type: "cliente" | "produtor" | "entregador" | "restaurante"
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
    Enums: {
      app_role: ["admin", "moderator", "user", "ecopontos"],
      order_status: ["preparando", "pronto", "a_caminho", "chegou", "entregue"],
      user_type: ["cliente", "produtor", "entregador", "restaurante"],
    },
  },
} as const
