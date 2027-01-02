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
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      customer_credentials: {
        Row: {
          created_at: string
          customer_id: string
          password_hash: string
          password_salt: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          password_hash: string
          password_salt: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          password_hash?: string
          password_salt?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_credentials_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: true
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_measurements: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          created_at: string
          customer_id: string
          id: string
          measured_at: string
          measured_by: string
          model_id: string
          model_version: number
          notes: string | null
          revision_of: string | null
          status: string
          unit: string
          updated_at: string
          values: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          customer_id: string
          id?: string
          measured_at?: string
          measured_by?: string
          model_id: string
          model_version?: number
          notes?: string | null
          revision_of?: string | null
          status?: string
          unit?: string
          updated_at?: string
          values?: NonNullable<Json>
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          created_at?: string
          customer_id?: string
          id?: string
          measured_at?: string
          measured_by?: string
          model_id?: string
          model_version?: number
          notes?: string | null
          revision_of?: string | null
          status?: string
          unit?: string
          updated_at?: string
          values?: NonNullable<Json>
        }
        Relationships: [
          {
            foreignKeyName: "customer_measurements_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_measurements_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "garment_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "customer_measurements_revision_of_fkey"
            columns: ["revision_of"]
            isOneToOne: false
            referencedRelation: "customer_measurements"
            referencedColumns: ["id"]
          },
        ]
      }
      customer_sessions: {
        Row: {
          created_at: string
          customer_id: string
          expires_at: string
          id: string
          token_hash: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          expires_at: string
          id?: string
          token_hash: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          expires_at?: string
          id?: string
          token_hash?: string
        }
        Relationships: [
          {
            foreignKeyName: "customer_sessions_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      customers: {
        Row: {
          address_note: string | null
          auth_user_id: string | null
          created_at: string
          created_by: string | null
          full_name: string
          id: string
          panchayath_id: string | null
          phone: string
          updated_at: string
          ward_number: number | null
        }
        ComputedFields: never
        Insert: {
          address_note?: string | null
          auth_user_id?: string | null
          created_at?: string
          created_by?: string | null
          full_name: string
          id?: string
          panchayath_id?: string | null
          phone: string
          updated_at?: string
          ward_number?: number | null
        }
        Update: {
          address_note?: string | null
          auth_user_id?: string | null
          created_at?: string
          created_by?: string | null
          full_name?: string
          id?: string
          panchayath_id?: string | null
          phone?: string
          updated_at?: string
          ward_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "customers_panchayath_id_fkey"
            columns: ["panchayath_id"]
            isOneToOne: false
            referencedRelation: "panchayaths"
            referencedColumns: ["id"]
          },
        ]
      }
      cutting_forecasts: {
        Row: {
          created_at: string
          created_by: string
          customer_measurement_id: string
          cutting_plan_snapshot: NonNullable<Json>
          fabric_mode: string
          id: string
          layout_snapshot: NonNullable<Json>
          material_length: number
          material_width: number
          model_id: string
          model_version: number
          unit: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string
          customer_measurement_id: string
          cutting_plan_snapshot: NonNullable<Json>
          fabric_mode: string
          id?: string
          layout_snapshot: NonNullable<Json>
          material_length: number
          material_width: number
          model_id: string
          model_version?: number
          unit?: string
        }
        Update: {
          created_at?: string
          created_by?: string
          customer_measurement_id?: string
          cutting_plan_snapshot?: NonNullable<Json>
          fabric_mode?: string
          id?: string
          layout_snapshot?: NonNullable<Json>
          material_length?: number
          material_width?: number
          model_id?: string
          model_version?: number
          unit?: string
        }
        Relationships: [
          {
            foreignKeyName: "cutting_forecasts_customer_measurement_id_fkey"
            columns: ["customer_measurement_id"]
            isOneToOne: false
            referencedRelation: "customer_measurements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cutting_forecasts_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "garment_models"
            referencedColumns: ["id"]
          },
        ]
      }
      design_options: {
        Row: {
          category_id: string | null
          created_at: string
          created_by: string | null
          id: string
          image_url: string
          is_active: boolean
          name_en: string
          name_ml: string
          section: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          name_en: string
          name_ml: string
          section: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          name_en?: string
          name_ml?: string
          section?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "design_options_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "garment_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      garment_categories: {
        Row: {
          code_prefix: string
          created_at: string
          id: string
          is_active: boolean
          name_en: string
          name_ml: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          code_prefix: string
          created_at?: string
          id: string
          is_active?: boolean
          name_en: string
          name_ml: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          code_prefix?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name_en?: string
          name_ml?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      garment_cutting_settings: {
        Row: {
          armhole_adjustment: number
          created_at: string
          default_hem_allowance: number
          default_seam_allowance: number
          ease_config: NonNullable<Json>
          ease_unit: string
          fabric_stretch: string
          fabric_type: string
          fit_type: string
          front_back_distribution: NonNullable<Json>
          lining_config: NonNullable<Json>
          model_id: string
          model_version: number
          shoulder_adjustment: number
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          armhole_adjustment?: number
          created_at?: string
          default_hem_allowance?: number
          default_seam_allowance?: number
          ease_config?: NonNullable<Json>
          ease_unit?: string
          fabric_stretch?: string
          fabric_type?: string
          fit_type?: string
          front_back_distribution?: NonNullable<Json>
          lining_config?: NonNullable<Json>
          model_id: string
          model_version?: number
          shoulder_adjustment?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          armhole_adjustment?: number
          created_at?: string
          default_hem_allowance?: number
          default_seam_allowance?: number
          ease_config?: NonNullable<Json>
          ease_unit?: string
          fabric_stretch?: string
          fabric_type?: string
          fit_type?: string
          front_back_distribution?: NonNullable<Json>
          lining_config?: NonNullable<Json>
          model_id?: string
          model_version?: number
          shoulder_adjustment?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "garment_cutting_settings_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "garment_models"
            referencedColumns: ["id"]
          },
        ]
      }
      garment_drafting_rules: {
        Row: {
          created_at: string
          created_by: string | null
          derived_refs: string[]
          description_en: string
          description_ml: string
          formula_expression: string
          id: string
          is_enabled: boolean
          measurement_refs: string[]
          model_id: string
          model_version: number
          name_en: string
          name_ml: string
          piece_id: string
          rule_key: string
          sort_order: number
          target_dimension: string
          unit: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          derived_refs?: string[]
          description_en?: string
          description_ml?: string
          formula_expression: string
          id?: string
          is_enabled?: boolean
          measurement_refs?: string[]
          model_id: string
          model_version?: number
          name_en: string
          name_ml: string
          piece_id: string
          rule_key: string
          sort_order?: number
          target_dimension: string
          unit?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          derived_refs?: string[]
          description_en?: string
          description_ml?: string
          formula_expression?: string
          id?: string
          is_enabled?: boolean
          measurement_refs?: string[]
          model_id?: string
          model_version?: number
          name_en?: string
          name_ml?: string
          piece_id?: string
          rule_key?: string
          sort_order?: number
          target_dimension?: string
          unit?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "garment_drafting_rules_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "garment_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "garment_drafting_rules_piece_id_fkey"
            columns: ["piece_id"]
            isOneToOne: false
            referencedRelation: "garment_pattern_pieces"
            referencedColumns: ["id"]
          },
        ]
      }
      garment_models: {
        Row: {
          category: string
          code: string
          created_at: string
          created_by: string | null
          data: NonNullable<Json>
          id: string
          name: string
          published_version: number
          status: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category: string
          code: string
          created_at?: string
          created_by?: string | null
          data: NonNullable<Json>
          id: string
          name: string
          published_version?: number
          status?: string
          updated_at?: string
        }
        Update: {
          category?: string
          code?: string
          created_at?: string
          created_by?: string | null
          data?: NonNullable<Json>
          id?: string
          name?: string
          published_version?: number
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      garment_pattern_pieces: {
        Row: {
          allowance_unit: string
          code: string
          created_at: string
          created_by: string | null
          cut_quantity: number
          diagram_config: NonNullable<Json>
          drafting_rule_ref: string | null
          fabric_layer: string
          fold_requirement: string
          grainline: string
          hem_allowance: number
          id: string
          model_id: string
          model_version: number
          name_en: string
          name_ml: string
          notes: string
          piece_type: string
          seam_allowance: number
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          allowance_unit?: string
          code: string
          created_at?: string
          created_by?: string | null
          cut_quantity?: number
          diagram_config?: NonNullable<Json>
          drafting_rule_ref?: string | null
          fabric_layer?: string
          fold_requirement?: string
          grainline?: string
          hem_allowance?: number
          id?: string
          model_id: string
          model_version?: number
          name_en: string
          name_ml: string
          notes?: string
          piece_type: string
          seam_allowance?: number
          sort_order?: number
          updated_at?: string
        }
        Update: {
          allowance_unit?: string
          code?: string
          created_at?: string
          created_by?: string | null
          cut_quantity?: number
          diagram_config?: NonNullable<Json>
          drafting_rule_ref?: string | null
          fabric_layer?: string
          fold_requirement?: string
          grainline?: string
          hem_allowance?: number
          id?: string
          model_id?: string
          model_version?: number
          name_en?: string
          name_ml?: string
          notes?: string
          piece_type?: string
          seam_allowance?: number
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "garment_pattern_pieces_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "garment_models"
            referencedColumns: ["id"]
          },
        ]
      }
      garment_subcategories: {
        Row: {
          category_id: string
          created_at: string
          id: string
          is_active: boolean
          name_en: string
          name_ml: string
          sort_order: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          id?: string
          is_active?: boolean
          name_en: string
          name_ml: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          id?: string
          is_active?: boolean
          name_en?: string
          name_ml?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "garment_subcategories_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "garment_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      home_posters: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          image_url: string
          is_active: boolean
          link_url: string | null
          sort_order: number
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          image_url: string
          is_active?: boolean
          link_url?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          image_url?: string
          is_active?: boolean
          link_url?: string | null
          sort_order?: number
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      measurement_templates: {
        Row: {
          category_id: string
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          is_default: boolean
          name_en: string
          name_ml: string
          points: NonNullable<Json>
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          name_en: string
          name_ml: string
          points?: NonNullable<Json>
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          is_default?: boolean
          name_en?: string
          name_ml?: string
          points?: NonNullable<Json>
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "measurement_templates_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "garment_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          id: string
          line_total: number
          measurement_id: string | null
          model_id: string | null
          model_version: number | null
          order_id: string
          product_id: string | null
          product_image_snapshot: string | null
          product_name_snapshot: string
          quantity: number
          stitching_price_snapshot: number
          stitching_required: boolean
          unit_price_snapshot: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          line_total: number
          measurement_id?: string | null
          model_id?: string | null
          model_version?: number | null
          order_id: string
          product_id?: string | null
          product_image_snapshot?: string | null
          product_name_snapshot: string
          quantity: number
          stitching_price_snapshot?: number
          stitching_required?: boolean
          unit_price_snapshot: number
        }
        Update: {
          created_at?: string
          id?: string
          line_total?: number
          measurement_id?: string | null
          model_id?: string | null
          model_version?: number | null
          order_id?: string
          product_id?: string | null
          product_image_snapshot?: string | null
          product_name_snapshot?: string
          quantity?: number
          stitching_price_snapshot?: number
          stitching_required?: boolean
          unit_price_snapshot?: number
        }
        Relationships: [
          {
            foreignKeyName: "order_items_measurement_id_fkey"
            columns: ["measurement_id"]
            isOneToOne: false
            referencedRelation: "customer_measurements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "garment_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          created_at: string
          customer_id: string
          delivery_address: string
          delivery_name: string
          delivery_panchayath_id: string | null
          delivery_phone: string
          delivery_ward_number: number | null
          id: string
          idempotency_key: string | null
          notes: string | null
          order_number: string
          payment_method: string
          payment_status: string
          status: string
          stitching_total: number
          subtotal: number
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          customer_id: string
          delivery_address?: string
          delivery_name: string
          delivery_panchayath_id?: string | null
          delivery_phone: string
          delivery_ward_number?: number | null
          id?: string
          idempotency_key?: string | null
          notes?: string | null
          order_number?: string
          payment_method?: string
          payment_status?: string
          status?: string
          stitching_total?: number
          subtotal: number
          total_amount: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_id?: string
          delivery_address?: string
          delivery_name?: string
          delivery_panchayath_id?: string | null
          delivery_phone?: string
          delivery_ward_number?: number | null
          id?: string
          idempotency_key?: string | null
          notes?: string | null
          order_number?: string
          payment_method?: string
          payment_status?: string
          status?: string
          stitching_total?: number
          subtotal?: number
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "orders_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "orders_delivery_panchayath_id_fkey"
            columns: ["delivery_panchayath_id"]
            isOneToOne: false
            referencedRelation: "panchayaths"
            referencedColumns: ["id"]
          },
        ]
      }
      panchayaths: {
        Row: {
          created_at: string
          created_by: string | null
          district: string
          id: string
          name: string
          state: string
          updated_at: string
          ward_count: number
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          district?: string
          id?: string
          name: string
          state?: string
          updated_at?: string
          ward_count: number
        }
        Update: {
          created_at?: string
          created_by?: string | null
          district?: string
          id?: string
          name?: string
          state?: string
          updated_at?: string
          ward_count?: number
        }
        Relationships: []
      }
      products: {
        Row: {
          category_id: string | null
          created_at: string
          created_by: string | null
          description: string
          description_ml: string
          display_order: number
          id: string
          images: NonNullable<Json>
          is_active: boolean
          is_featured: boolean
          name: string
          name_ml: string
          price: number
          sale_price: number | null
          sku: string | null
          slug: string
          stitching_eligible: boolean
          stitching_price: number
          stock_quantity: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          description_ml?: string
          display_order?: number
          id?: string
          images?: NonNullable<Json>
          is_active?: boolean
          is_featured?: boolean
          name: string
          name_ml?: string
          price: number
          sale_price?: number | null
          sku?: string | null
          slug: string
          stitching_eligible?: boolean
          stitching_price?: number
          stock_quantity?: number
          updated_at?: string
        }
        Update: {
          category_id?: string | null
          created_at?: string
          created_by?: string | null
          description?: string
          description_ml?: string
          display_order?: number
          id?: string
          images?: NonNullable<Json>
          is_active?: boolean
          is_featured?: boolean
          name?: string
          name_ml?: string
          price?: number
          sale_price?: number | null
          sku?: string | null
          slug?: string
          stitching_eligible?: boolean
          stitching_price?: number
          stock_quantity?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "garment_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          created_by: string | null
          email: string
          full_name: string
          id: string
          panchayath_id: string | null
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          created_by?: string | null
          email?: string
          full_name?: string
          id: string
          panchayath_id?: string | null
          phone?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          created_by?: string | null
          email?: string
          full_name?: string
          id?: string
          panchayath_id?: string | null
          phone?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_panchayath_id_fkey"
            columns: ["panchayath_id"]
            isOneToOne: false
            referencedRelation: "panchayaths"
            referencedColumns: ["id"]
          },
        ]
      }
      staff_notifications: {
        Row: {
          body_en: string
          body_ml: string
          booking_id: string | null
          created_at: string
          id: string
          metadata: NonNullable<Json>
          read_at: string | null
          recipient_user_id: string
          title_en: string
          title_ml: string
          type: string
        }
        ComputedFields: never
        Insert: {
          body_en: string
          body_ml: string
          booking_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          read_at?: string | null
          recipient_user_id: string
          title_en: string
          title_ml: string
          type: string
        }
        Update: {
          body_en?: string
          body_ml?: string
          booking_id?: string | null
          created_at?: string
          id?: string
          metadata?: NonNullable<Json>
          read_at?: string | null
          recipient_user_id?: string
          title_en?: string
          title_ml?: string
          type?: string
        }
        Relationships: [
          {
            foreignKeyName: "staff_notifications_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "stitching_bookings"
            referencedColumns: ["id"]
          },
        ]
      }
      stitching_booking_status_history: {
        Row: {
          booking_id: string
          changed_by_customer_id: string | null
          changed_by_staff_id: string | null
          created_at: string
          from_status: string | null
          id: string
          note: string | null
          to_status: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          changed_by_customer_id?: string | null
          changed_by_staff_id?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          note?: string | null
          to_status: string
        }
        Update: {
          booking_id?: string
          changed_by_customer_id?: string | null
          changed_by_staff_id?: string | null
          created_at?: string
          from_status?: string | null
          id?: string
          note?: string | null
          to_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "stitching_booking_status_history_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: false
            referencedRelation: "stitching_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stitching_booking_status_history_changed_by_customer_id_fkey"
            columns: ["changed_by_customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
        ]
      }
      stitching_bookings: {
        Row: {
          additional_charges: number
          assigned_measurement_expert_id: string | null
          assigned_tailor_id: string | null
          booking_number: string
          booking_type: string
          collection_charge: number
          collection_method: string | null
          collection_point_id: string | null
          collection_point_snapshot: Json | null
          created_at: string
          customer_approval_note: string | null
          customer_approved_at: string | null
          customer_id: string
          customer_notes: string | null
          cutting_diagram_config: Json | null
          cutting_verified_at: string | null
          cutting_verified_by: string | null
          cutting_verified_note: string | null
          fabric_details: string | null
          fabric_notes: string | null
          fabric_source: string
          id: string
          idempotency_key: string | null
          measurement_expert_accepted_at: string | null
          measurement_id: string | null
          model_id: string | null
          model_version: number | null
          order_id: string | null
          order_item_id: string | null
          panchayath_id: string | null
          pickup_address_snapshot: Json | null
          pricing_id: string | null
          pricing_snapshot: Json | null
          quantity: number
          requirements: string | null
          status: string
          stitching_price: number
          tailor_assigned_at: string | null
          tailor_assigned_by: string | null
          total_amount: number
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_charges?: number
          assigned_measurement_expert_id?: string | null
          assigned_tailor_id?: string | null
          booking_number?: string
          booking_type: string
          collection_charge?: number
          collection_method?: string | null
          collection_point_id?: string | null
          collection_point_snapshot?: Json | null
          created_at?: string
          customer_approval_note?: string | null
          customer_approved_at?: string | null
          customer_id: string
          customer_notes?: string | null
          cutting_diagram_config?: Json | null
          cutting_verified_at?: string | null
          cutting_verified_by?: string | null
          cutting_verified_note?: string | null
          fabric_details?: string | null
          fabric_notes?: string | null
          fabric_source?: string
          id?: string
          idempotency_key?: string | null
          measurement_expert_accepted_at?: string | null
          measurement_id?: string | null
          model_id?: string | null
          model_version?: number | null
          order_id?: string | null
          order_item_id?: string | null
          panchayath_id?: string | null
          pickup_address_snapshot?: Json | null
          pricing_id?: string | null
          pricing_snapshot?: Json | null
          quantity?: number
          requirements?: string | null
          status?: string
          stitching_price?: number
          tailor_assigned_at?: string | null
          tailor_assigned_by?: string | null
          total_amount?: number
          updated_at?: string
        }
        Update: {
          additional_charges?: number
          assigned_measurement_expert_id?: string | null
          assigned_tailor_id?: string | null
          booking_number?: string
          booking_type?: string
          collection_charge?: number
          collection_method?: string | null
          collection_point_id?: string | null
          collection_point_snapshot?: Json | null
          created_at?: string
          customer_approval_note?: string | null
          customer_approved_at?: string | null
          customer_id?: string
          customer_notes?: string | null
          cutting_diagram_config?: Json | null
          cutting_verified_at?: string | null
          cutting_verified_by?: string | null
          cutting_verified_note?: string | null
          fabric_details?: string | null
          fabric_notes?: string | null
          fabric_source?: string
          id?: string
          idempotency_key?: string | null
          measurement_expert_accepted_at?: string | null
          measurement_id?: string | null
          model_id?: string | null
          model_version?: number | null
          order_id?: string | null
          order_item_id?: string | null
          panchayath_id?: string | null
          pickup_address_snapshot?: Json | null
          pricing_id?: string | null
          pricing_snapshot?: Json | null
          quantity?: number
          requirements?: string | null
          status?: string
          stitching_price?: number
          tailor_assigned_at?: string | null
          tailor_assigned_by?: string | null
          total_amount?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stitching_bookings_assigned_measurement_expert_id_fkey"
            columns: ["assigned_measurement_expert_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stitching_bookings_assigned_tailor_id_fkey"
            columns: ["assigned_tailor_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stitching_bookings_collection_point_id_fkey"
            columns: ["collection_point_id"]
            isOneToOne: false
            referencedRelation: "thaiko_collection_points"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stitching_bookings_customer_id_fkey"
            columns: ["customer_id"]
            isOneToOne: false
            referencedRelation: "customers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stitching_bookings_cutting_verified_by_fkey"
            columns: ["cutting_verified_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stitching_bookings_measurement_id_fkey"
            columns: ["measurement_id"]
            isOneToOne: false
            referencedRelation: "customer_measurements"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stitching_bookings_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "garment_models"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stitching_bookings_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stitching_bookings_order_item_id_fkey"
            columns: ["order_item_id"]
            isOneToOne: false
            referencedRelation: "order_items"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stitching_bookings_panchayath_id_fkey"
            columns: ["panchayath_id"]
            isOneToOne: false
            referencedRelation: "panchayaths"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stitching_bookings_pricing_id_fkey"
            columns: ["pricing_id"]
            isOneToOne: false
            referencedRelation: "thaiko_stitching_pricing"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stitching_bookings_tailor_assigned_by_fkey"
            columns: ["tailor_assigned_by"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      stitching_fabric_receipts: {
        Row: {
          booking_id: string
          collection_point_id: string | null
          color_notes: string | null
          condition_notes: string | null
          created_at: string
          fabric_condition: string
          id: string
          measured_length_m: number | null
          received_at: string
          received_by: string | null
          received_via: string
        }
        ComputedFields: never
        Insert: {
          booking_id: string
          collection_point_id?: string | null
          color_notes?: string | null
          condition_notes?: string | null
          created_at?: string
          fabric_condition: string
          id?: string
          measured_length_m?: number | null
          received_at?: string
          received_by?: string | null
          received_via: string
        }
        Update: {
          booking_id?: string
          collection_point_id?: string | null
          color_notes?: string | null
          condition_notes?: string | null
          created_at?: string
          fabric_condition?: string
          id?: string
          measured_length_m?: number | null
          received_at?: string
          received_by?: string | null
          received_via?: string
        }
        Relationships: [
          {
            foreignKeyName: "stitching_fabric_receipts_booking_id_fkey"
            columns: ["booking_id"]
            isOneToOne: true
            referencedRelation: "stitching_bookings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "stitching_fabric_receipts_collection_point_id_fkey"
            columns: ["collection_point_id"]
            isOneToOne: false
            referencedRelation: "thaiko_collection_points"
            referencedColumns: ["id"]
          },
        ]
      }
      stitching_instructions: {
        Row: {
          category_id: string
          created_at: string
          created_by: string | null
          estimated_minutes: number | null
          id: string
          instructions: string
          is_active: boolean
          sort_order: number
          stage: string
          title_en: string
          title_ml: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_id: string
          created_at?: string
          created_by?: string | null
          estimated_minutes?: number | null
          id?: string
          instructions?: string
          is_active?: boolean
          sort_order?: number
          stage?: string
          title_en: string
          title_ml: string
          updated_at?: string
        }
        Update: {
          category_id?: string
          created_at?: string
          created_by?: string | null
          estimated_minutes?: number | null
          id?: string
          instructions?: string
          is_active?: boolean
          sort_order?: number
          stage?: string
          title_en?: string
          title_ml?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "stitching_instructions_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "garment_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      thaiko_collection_points: {
        Row: {
          address: string
          contact_phone: string | null
          created_at: string
          created_by: string | null
          id: string
          is_active: boolean
          name_en: string
          name_ml: string
          opening_hours: string | null
          panchayath_id: string | null
          sort_order: number
          updated_at: string
          ward_number: number | null
        }
        ComputedFields: never
        Insert: {
          address: string
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name_en: string
          name_ml: string
          opening_hours?: string | null
          panchayath_id?: string | null
          sort_order?: number
          updated_at?: string
          ward_number?: number | null
        }
        Update: {
          address?: string
          contact_phone?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          is_active?: boolean
          name_en?: string
          name_ml?: string
          opening_hours?: string | null
          panchayath_id?: string | null
          sort_order?: number
          updated_at?: string
          ward_number?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "thaiko_collection_points_panchayath_id_fkey"
            columns: ["panchayath_id"]
            isOneToOne: false
            referencedRelation: "panchayaths"
            referencedColumns: ["id"]
          },
        ]
      }
      thaiko_stitching_pricing: {
        Row: {
          additional_charge: number
          base_stitching_price: number | null
          category_id: string | null
          collection_charge: number | null
          collection_method: string | null
          created_at: string
          created_by: string | null
          effective_from: string
          effective_to: string | null
          id: string
          is_active: boolean
          label_en: string | null
          label_ml: string | null
          model_id: string | null
          notes: string | null
          pricing_type: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          additional_charge?: number
          base_stitching_price?: number | null
          category_id?: string | null
          collection_charge?: number | null
          collection_method?: string | null
          created_at?: string
          created_by?: string | null
          effective_from?: string
          effective_to?: string | null
          id?: string
          is_active?: boolean
          label_en?: string | null
          label_ml?: string | null
          model_id?: string | null
          notes?: string | null
          pricing_type: string
          updated_at?: string
        }
        Update: {
          additional_charge?: number
          base_stitching_price?: number | null
          category_id?: string | null
          collection_charge?: number | null
          collection_method?: string | null
          created_at?: string
          created_by?: string | null
          effective_from?: string
          effective_to?: string | null
          id?: string
          is_active?: boolean
          label_en?: string | null
          label_ml?: string | null
          model_id?: string | null
          notes?: string | null
          pricing_type?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "thaiko_stitching_pricing_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "garment_categories"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "thaiko_stitching_pricing_model_id_fkey"
            columns: ["model_id"]
            isOneToOne: false
            referencedRelation: "garment_models"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      accept_available_stitching_booking: {
        Args: { p_booking_id: string }
        Returns: Json
      }
      create_customer_order: {
        Args: {
          _delivery_address: string
          _delivery_name: string
          _delivery_panchayath_id: string
          _delivery_phone: string
          _delivery_ward_number: number
          _items: Json
          _notes?: string
          _payment_method?: string
        }
        Returns: string
      }
      create_simple_stitching_request: {
        Args: {
          _collection_method: string
          _collection_point_id?: string
          _customer_id: string
          _idempotency_key?: string
          _panchayath_id: string
          _pickup_address?: Json
        }
        Returns: string
      }
      create_stitching_booking: {
        Args: {
          _collection_method: string
          _collection_point_id: string
          _customer_id: string
          _customer_notes: string
          _fabric_details: string
          _idempotency_key: string
          _measurement_id: string
          _model_id: string
          _model_version: number
          _pickup_address: Json
          _quantity: number
          _requirements: string
        }
        Returns: string
      }
      current_customer_id: { Args: Record<PropertyKey, never>; Returns: string }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin_user: { Args: { _user_id: string }; Returns: boolean }
      is_assigned_expert_for_customer: {
        Args: { p_customer_id: string; p_expert_id: string }
        Returns: boolean
      }
      notify_panchayath_experts_of_booking: {
        Args: { p_booking_id: string }
        Returns: number
      }
      place_customer_order: {
        Args: {
          _customer_id: string
          _delivery_address: string
          _delivery_name: string
          _delivery_panchayath_id: string
          _delivery_phone: string
          _delivery_ward_number: number
          _idempotency_key?: string
          _items: Json
          _notes?: string
        }
        Returns: string
      }
      staff_panchayath_id: { Args: { _user_id: string }; Returns: string }
    }
    Enums: {
      app_role:
        | "super_admin"
        | "admin"
        | "fashion_designer"
        | "measurement_expert"
        | "tailor"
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
      app_role: [
        "super_admin",
        "admin",
        "fashion_designer",
        "measurement_expert",
        "tailor",
      ],
    },
  },
} as const
