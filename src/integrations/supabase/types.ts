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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      accounting_periods: {
        Row: {
          closed_at: string
          closed_by: string | null
          created_at: string
          id: string
          notes: string | null
          owner_id: string
          period_end: string
          period_start: string
          store_id: string | null
        }
        Insert: {
          closed_at?: string
          closed_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          owner_id: string
          period_end: string
          period_start: string
          store_id?: string | null
        }
        Update: {
          closed_at?: string
          closed_by?: string | null
          created_at?: string
          id?: string
          notes?: string | null
          owner_id?: string
          period_end?: string
          period_start?: string
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "accounting_periods_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_spends: {
        Row: {
          amount_foreign: number
          amount_local: number
          campaign_name: string | null
          cost_rate: number
          created_at: string
          created_by: string | null
          fb_campaign_id: string | null
          id: string
          notes: string | null
          owner_id: string
          product_id: string | null
          spend_date: string
          store_id: string | null
          wallet_id: string
        }
        Insert: {
          amount_foreign: number
          amount_local: number
          campaign_name?: string | null
          cost_rate: number
          created_at?: string
          created_by?: string | null
          fb_campaign_id?: string | null
          id?: string
          notes?: string | null
          owner_id: string
          product_id?: string | null
          spend_date?: string
          store_id?: string | null
          wallet_id: string
        }
        Update: {
          amount_foreign?: number
          amount_local?: number
          campaign_name?: string | null
          cost_rate?: number
          created_at?: string
          created_by?: string | null
          fb_campaign_id?: string | null
          id?: string
          notes?: string | null
          owner_id?: string
          product_id?: string | null
          spend_date?: string
          store_id?: string | null
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_spends_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "ad_wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_wallet_topups: {
        Row: {
          amount_foreign: number
          amount_local: number
          created_at: string
          created_by: string | null
          exchange_rate: number
          id: string
          notes: string | null
          owner_id: string
          safe_id: string
          store_id: string | null
          wallet_id: string
        }
        Insert: {
          amount_foreign: number
          amount_local: number
          created_at?: string
          created_by?: string | null
          exchange_rate: number
          id?: string
          notes?: string | null
          owner_id: string
          safe_id: string
          store_id?: string | null
          wallet_id: string
        }
        Update: {
          amount_foreign?: number
          amount_local?: number
          created_at?: string
          created_by?: string | null
          exchange_rate?: number
          id?: string
          notes?: string | null
          owner_id?: string
          safe_id?: string
          store_id?: string | null
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "ad_wallet_topups_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "ad_wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      ad_wallets: {
        Row: {
          avg_cost_rate: number
          balance: number
          created_at: string
          currency: string
          id: string
          is_active: boolean
          name: string
          owner_id: string
          platform: string
          store_id: string | null
          updated_at: string
        }
        Insert: {
          avg_cost_rate?: number
          balance?: number
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          name: string
          owner_id: string
          platform?: string
          store_id?: string | null
          updated_at?: string
        }
        Update: {
          avg_cost_rate?: number
          balance?: number
          created_at?: string
          currency?: string
          id?: string
          is_active?: boolean
          name?: string
          owner_id?: string
          platform?: string
          store_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      ai_training_qa: {
        Row: {
          answer: string
          created_at: string
          enabled: boolean
          id: string
          keywords: string[]
          owner_id: string
          question: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          answer: string
          created_at?: string
          enabled?: boolean
          id?: string
          keywords?: string[]
          owner_id: string
          question: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          answer?: string
          created_at?: string
          enabled?: boolean
          id?: string
          keywords?: string[]
          owner_id?: string
          question?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      ai_training_settings: {
        Row: {
          created_at: string
          custom_instructions: string
          enabled: boolean
          owner_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          custom_instructions?: string
          enabled?: boolean
          owner_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          custom_instructions?: string
          enabled?: boolean
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      analytics_events: {
        Row: {
          created_at: string
          event_type: string
          fb_ad_id: string | null
          fb_adset_id: string | null
          fb_campaign_id: string | null
          fbclid: string | null
          id: string
          owner_id: string | null
          product_slug: string | null
          session_id: string | null
          store_id: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        Insert: {
          created_at?: string
          event_type: string
          fb_ad_id?: string | null
          fb_adset_id?: string | null
          fb_campaign_id?: string | null
          fbclid?: string | null
          id?: string
          owner_id?: string | null
          product_slug?: string | null
          session_id?: string | null
          store_id?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          created_at?: string
          event_type?: string
          fb_ad_id?: string | null
          fb_adset_id?: string | null
          fb_campaign_id?: string | null
          fbclid?: string | null
          id?: string
          owner_id?: string | null
          product_slug?: string | null
          session_id?: string | null
          store_id?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: []
      }
      app_settings: {
        Row: {
          id: string
          opening_balance_amount: number
          opening_balance_enabled: boolean
          order_fee: number
          platform_facebook_pixel_id: string | null
          shipping_endpoint: string
          subscription_currency: string
          subscription_price: number
          system_name: string
          updated_at: string
          wallet_enabled: boolean
        }
        Insert: {
          id?: string
          opening_balance_amount?: number
          opening_balance_enabled?: boolean
          order_fee?: number
          platform_facebook_pixel_id?: string | null
          shipping_endpoint?: string
          subscription_currency?: string
          subscription_price?: number
          system_name?: string
          updated_at?: string
          wallet_enabled?: boolean
        }
        Update: {
          id?: string
          opening_balance_amount?: number
          opening_balance_enabled?: boolean
          order_fee?: number
          platform_facebook_pixel_id?: string | null
          shipping_endpoint?: string
          subscription_currency?: string
          subscription_price?: number
          system_name?: string
          updated_at?: string
          wallet_enabled?: boolean
        }
        Relationships: []
      }
      cancellation_reasons: {
        Row: {
          created_at: string
          id: string
          label: string
          owner_id: string
          sort_order: number
          store_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          label: string
          owner_id: string
          sort_order?: number
          store_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          label?: string
          owner_id?: string
          sort_order?: number
          store_id?: string | null
        }
        Relationships: []
      }
      carrier_status_mappings: {
        Row: {
          category: string | null
          color: string
          created_at: string
          custom_label: string
          id: string
          owner_id: string
          sort_order: number
          status_code: string
          store_id: string | null
          updated_at: string
        }
        Insert: {
          category?: string | null
          color?: string
          created_at?: string
          custom_label: string
          id?: string
          owner_id: string
          sort_order?: number
          status_code: string
          store_id?: string | null
          updated_at?: string
        }
        Update: {
          category?: string | null
          color?: string
          created_at?: string
          custom_label?: string
          id?: string
          owner_id?: string
          sort_order?: number
          status_code?: string
          store_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      carrier_sync_jobs: {
        Row: {
          codes: Json
          errors: Json
          failed: number
          id: string
          last_error: string | null
          lease_id: string | null
          locked_until: string | null
          order_ids: string[]
          processed: number
          skipped: number
          started_at: string
          state: string
          store_id: string
          total: number
          updated: number
          updated_at: string
        }
        Insert: {
          codes?: Json
          errors?: Json
          failed?: number
          id?: string
          last_error?: string | null
          lease_id?: string | null
          locked_until?: string | null
          order_ids: string[]
          processed?: number
          skipped?: number
          started_at?: string
          state?: string
          store_id: string
          total: number
          updated?: number
          updated_at?: string
        }
        Update: {
          codes?: Json
          errors?: Json
          failed?: number
          id?: string
          last_error?: string | null
          lease_id?: string | null
          locked_until?: string | null
          order_ids?: string[]
          processed?: number
          skipped?: number
          started_at?: string
          state?: string
          store_id?: string
          total?: number
          updated?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "carrier_sync_jobs_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      checkout_requests: {
        Row: {
          created_at: string
          fingerprint: string
          request_id: string
          response: Json
        }
        Insert: {
          created_at?: string
          fingerprint: string
          request_id: string
          response: Json
        }
        Update: {
          created_at?: string
          fingerprint?: string
          request_id?: string
          response?: Json
        }
        Relationships: []
      }
      city_corrections: {
        Row: {
          area: string
          city: string
          created_at: string
          id: string
          input_text: string | null
          owner_id: string
          store_id: string | null
        }
        Insert: {
          area: string
          city: string
          created_at?: string
          id?: string
          input_text?: string | null
          owner_id: string
          store_id?: string | null
        }
        Update: {
          area?: string
          city?: string
          created_at?: string
          id?: string
          input_text?: string | null
          owner_id?: string
          store_id?: string | null
        }
        Relationships: []
      }
      cod_network_credentials: {
        Row: {
          api_token: string
          store_id: string
        }
        Insert: {
          api_token: string
          store_id: string
        }
        Update: {
          api_token?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "cod_network_credentials_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      cod_network_shipments: {
        Row: {
          attempt_id: string
          error_message: string | null
          order_id: string
          reference: string | null
          remote_id: string | null
          request_payload: Json
          requested_by: string | null
          resource_type: string
          started_at: string
          state: string
          store_id: string
          updated_at: string
        }
        Insert: {
          attempt_id?: string
          error_message?: string | null
          order_id: string
          reference?: string | null
          remote_id?: string | null
          request_payload: Json
          requested_by?: string | null
          resource_type?: string
          started_at?: string
          state: string
          store_id: string
          updated_at?: string
        }
        Update: {
          attempt_id?: string
          error_message?: string | null
          order_id?: string
          reference?: string | null
          remote_id?: string | null
          request_payload?: Json
          requested_by?: string | null
          resource_type?: string
          started_at?: string
          state?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cod_network_shipments_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cod_network_shipments_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      cod_network_sku_links: {
        Row: {
          product_id: string
          sku: string
          store_id: string
          variant_key: string
        }
        Insert: {
          product_id: string
          sku: string
          store_id: string
          variant_key: string
        }
        Update: {
          product_id?: string
          sku?: string
          store_id?: string
          variant_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "cod_network_sku_links_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "cod_network_sku_links_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      confirmation_settings: {
        Row: {
          auto_assign_enabled: boolean
          auto_cancel_after_hours: number
          max_no_answer_attempts: number
          owner_id: string
          store_id: string | null
          updated_at: string
          work_hours_end: string
          work_hours_start: string
        }
        Insert: {
          auto_assign_enabled?: boolean
          auto_cancel_after_hours?: number
          max_no_answer_attempts?: number
          owner_id: string
          store_id?: string | null
          updated_at?: string
          work_hours_end?: string
          work_hours_start?: string
        }
        Update: {
          auto_assign_enabled?: boolean
          auto_cancel_after_hours?: number
          max_no_answer_attempts?: number
          owner_id?: string
          store_id?: string | null
          updated_at?: string
          work_hours_end?: string
          work_hours_start?: string
        }
        Relationships: []
      }
      confirmation_templates: {
        Row: {
          body: string
          channel: string
          created_at: string
          id: string
          is_default: boolean
          name: string
          owner_id: string
          store_id: string | null
          updated_at: string
        }
        Insert: {
          body: string
          channel?: string
          created_at?: string
          id?: string
          is_default?: boolean
          name: string
          owner_id: string
          store_id?: string | null
          updated_at?: string
        }
        Update: {
          body?: string
          channel?: string
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
          owner_id?: string
          store_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      courier_accounts: {
        Row: {
          courier_id: string
          created_at: string
          user_id: string
          username: string
        }
        Insert: {
          courier_id: string
          created_at?: string
          user_id: string
          username: string
        }
        Update: {
          courier_id?: string
          created_at?: string
          user_id?: string
          username?: string
        }
        Relationships: [
          {
            foreignKeyName: "courier_accounts_courier_id_fkey"
            columns: ["courier_id"]
            isOneToOne: true
            referencedRelation: "couriers"
            referencedColumns: ["id"]
          },
        ]
      }
      courier_batches: {
        Row: {
          code: number
          courier_id: string
          created_at: string
          id: string
          store_id: string
        }
        Insert: {
          code?: never
          courier_id: string
          created_at?: string
          id?: string
          store_id: string
        }
        Update: {
          code?: never
          courier_id?: string
          created_at?: string
          id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "courier_batches_courier_id_fkey"
            columns: ["courier_id"]
            isOneToOne: false
            referencedRelation: "couriers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courier_batches_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      courier_orders: {
        Row: {
          assigned_at: string
          batch_id: string
          cod_amount: number
          courier_id: string
          delivery_fee: number
          order_id: string
          receipt_id: string | null
          shipping_mode: string | null
          state: string
          store_id: string
          sub_status: string
        }
        Insert: {
          assigned_at?: string
          batch_id: string
          cod_amount: number
          courier_id: string
          delivery_fee: number
          order_id: string
          receipt_id?: string | null
          shipping_mode?: string | null
          state?: string
          store_id: string
          sub_status?: string
        }
        Update: {
          assigned_at?: string
          batch_id?: string
          cod_amount?: number
          courier_id?: string
          delivery_fee?: number
          order_id?: string
          receipt_id?: string | null
          shipping_mode?: string | null
          state?: string
          store_id?: string
          sub_status?: string
        }
        Relationships: [
          {
            foreignKeyName: "courier_orders_batch_id_fkey"
            columns: ["batch_id"]
            isOneToOne: false
            referencedRelation: "courier_batches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courier_orders_courier_id_store_id_fkey"
            columns: ["courier_id", "store_id"]
            isOneToOne: false
            referencedRelation: "couriers"
            referencedColumns: ["id", "store_id"]
          },
          {
            foreignKeyName: "courier_orders_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: true
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courier_orders_receipt_id_fkey"
            columns: ["receipt_id"]
            isOneToOne: false
            referencedRelation: "courier_receipts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courier_orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      courier_receipts: {
        Row: {
          action: string
          courier_id: string
          created_at: string
          created_by: string
          fees: number
          gross: number
          id: string
          net: number
          order_count: number
          safe_id: string | null
          store_id: string
        }
        Insert: {
          action: string
          courier_id: string
          created_at?: string
          created_by: string
          fees: number
          gross: number
          id?: string
          net: number
          order_count: number
          safe_id?: string | null
          store_id: string
        }
        Update: {
          action?: string
          courier_id?: string
          created_at?: string
          created_by?: string
          fees?: number
          gross?: number
          id?: string
          net?: number
          order_count?: number
          safe_id?: string | null
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "courier_receipts_courier_id_store_id_fkey"
            columns: ["courier_id", "store_id"]
            isOneToOne: false
            referencedRelation: "couriers"
            referencedColumns: ["id", "store_id"]
          },
          {
            foreignKeyName: "courier_receipts_safe_id_fkey"
            columns: ["safe_id"]
            isOneToOne: false
            referencedRelation: "safes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "courier_receipts_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      courier_status_history: {
        Row: {
          actor_id: string
          created_at: string
          id: string
          new_status: string
          old_status: string
          order_id: string
          store_id: string
        }
        Insert: {
          actor_id: string
          created_at?: string
          id?: string
          new_status: string
          old_status: string
          order_id: string
          store_id: string
        }
        Update: {
          actor_id?: string
          created_at?: string
          id?: string
          new_status?: string
          old_status?: string
          order_id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "courier_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "courier_orders"
            referencedColumns: ["order_id"]
          },
        ]
      }
      couriers: {
        Row: {
          active: boolean
          created_at: string
          delivery_fee: number
          id: string
          name: string
          phone: string
          store_id: string
        }
        Insert: {
          active?: boolean
          created_at?: string
          delivery_fee?: number
          id?: string
          name: string
          phone?: string
          store_id: string
        }
        Update: {
          active?: boolean
          created_at?: string
          delivery_fee?: number
          id?: string
          name?: string
          phone?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "couriers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      easyorders_products: {
        Row: {
          created_at: string
          external_id: string
          id: string
          name: string | null
          owner_id: string
          raw: Json | null
          sku: string | null
          store_id: string | null
          synced_at: string
          variants: Json
        }
        Insert: {
          created_at?: string
          external_id: string
          id?: string
          name?: string | null
          owner_id: string
          raw?: Json | null
          sku?: string | null
          store_id?: string | null
          synced_at?: string
          variants?: Json
        }
        Update: {
          created_at?: string
          external_id?: string
          id?: string
          name?: string | null
          owner_id?: string
          raw?: Json | null
          sku?: string | null
          store_id?: string | null
          synced_at?: string
          variants?: Json
        }
        Relationships: []
      }
      email_send_log: {
        Row: {
          created_at: string
          error_message: string | null
          id: string
          message_id: string | null
          metadata: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Insert: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email: string
          status: string
          template_name: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          id?: string
          message_id?: string | null
          metadata?: Json | null
          recipient_email?: string
          status?: string
          template_name?: string
        }
        Relationships: []
      }
      email_send_state: {
        Row: {
          auth_email_ttl_minutes: number
          batch_size: number
          id: number
          retry_after_until: string | null
          send_delay_ms: number
          transactional_email_ttl_minutes: number
          updated_at: string
        }
        Insert: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Update: {
          auth_email_ttl_minutes?: number
          batch_size?: number
          id?: number
          retry_after_until?: string | null
          send_delay_ms?: number
          transactional_email_ttl_minutes?: number
          updated_at?: string
        }
        Relationships: []
      }
      email_unsubscribe_tokens: {
        Row: {
          created_at: string
          email: string
          id: string
          token: string
          used_at: string | null
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          token: string
          used_at?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          token?: string
          used_at?: string | null
        }
        Relationships: []
      }
      expense_types: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          store_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          store_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          store_id?: string | null
        }
        Relationships: []
      }
      expenses: {
        Row: {
          amount: number
          created_at: string
          expense_type_id: string | null
          id: string
          notes: string | null
          owner_id: string
          product_id: string | null
          safe_id: string
          store_id: string | null
        }
        Insert: {
          amount: number
          created_at?: string
          expense_type_id?: string | null
          id?: string
          notes?: string | null
          owner_id: string
          product_id?: string | null
          safe_id: string
          store_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          expense_type_id?: string | null
          id?: string
          notes?: string | null
          owner_id?: string
          product_id?: string | null
          safe_id?: string
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "expenses_expense_type_id_fkey"
            columns: ["expense_type_id"]
            isOneToOne: false
            referencedRelation: "expense_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "expenses_safe_id_fkey"
            columns: ["safe_id"]
            isOneToOne: false
            referencedRelation: "safes"
            referencedColumns: ["id"]
          },
        ]
      }
      facebook_app_config: {
        Row: {
          app_id: string | null
          app_secret: string | null
          id: string
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          app_id?: string | null
          app_secret?: string | null
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          app_id?: string | null
          app_secret?: string | null
          id?: string
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      facebook_oauth_states: {
        Row: {
          created_at: string
          owner_id: string
          store_id: string
          token: string
        }
        Insert: {
          created_at?: string
          owner_id: string
          store_id: string
          token: string
        }
        Update: {
          created_at?: string
          owner_id?: string
          store_id?: string
          token?: string
        }
        Relationships: []
      }
      fb_ads: {
        Row: {
          creative_thumbnail_url: string | null
          fb_ad_id: string
          fb_adset_id: string | null
          fb_adset_name: string | null
          fb_campaign_id: string | null
          id: string
          landing_url: string | null
          name: string | null
          owner_id: string
          status: string | null
          store_id: string
          updated_at: string
        }
        Insert: {
          creative_thumbnail_url?: string | null
          fb_ad_id: string
          fb_adset_id?: string | null
          fb_adset_name?: string | null
          fb_campaign_id?: string | null
          id?: string
          landing_url?: string | null
          name?: string | null
          owner_id: string
          status?: string | null
          store_id: string
          updated_at?: string
        }
        Update: {
          creative_thumbnail_url?: string | null
          fb_ad_id?: string
          fb_adset_id?: string | null
          fb_adset_name?: string | null
          fb_campaign_id?: string | null
          id?: string
          landing_url?: string | null
          name?: string | null
          owner_id?: string
          status?: string | null
          store_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      fb_campaigns: {
        Row: {
          created_time: string | null
          daily_budget: number | null
          fb_campaign_id: string
          id: string
          lifetime_budget: number | null
          name: string | null
          objective: string | null
          owner_id: string
          start_time: string | null
          status: string | null
          stop_time: string | null
          store_id: string
          updated_at: string
        }
        Insert: {
          created_time?: string | null
          daily_budget?: number | null
          fb_campaign_id: string
          id?: string
          lifetime_budget?: number | null
          name?: string | null
          objective?: string | null
          owner_id: string
          start_time?: string | null
          status?: string | null
          stop_time?: string | null
          store_id: string
          updated_at?: string
        }
        Update: {
          created_time?: string | null
          daily_budget?: number | null
          fb_campaign_id?: string
          id?: string
          lifetime_budget?: number | null
          name?: string | null
          objective?: string | null
          owner_id?: string
          start_time?: string | null
          status?: string | null
          stop_time?: string | null
          store_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      fb_insights_daily: {
        Row: {
          actions: Json | null
          clicks: number
          cpc: number | null
          cpm: number | null
          ctr: number | null
          date: string
          fb_ad_id: string | null
          fb_adset_id: string | null
          fb_campaign_id: string | null
          id: string
          impressions: number
          owner_id: string
          reach: number
          spend: number
          store_id: string
          updated_at: string
        }
        Insert: {
          actions?: Json | null
          clicks?: number
          cpc?: number | null
          cpm?: number | null
          ctr?: number | null
          date: string
          fb_ad_id?: string | null
          fb_adset_id?: string | null
          fb_campaign_id?: string | null
          id?: string
          impressions?: number
          owner_id: string
          reach?: number
          spend?: number
          store_id: string
          updated_at?: string
        }
        Update: {
          actions?: Json | null
          clicks?: number
          cpc?: number | null
          cpm?: number | null
          ctr?: number | null
          date?: string
          fb_ad_id?: string | null
          fb_adset_id?: string | null
          fb_campaign_id?: string | null
          id?: string
          impressions?: number
          owner_id?: string
          reach?: number
          spend?: number
          store_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      fb_sync_log: {
        Row: {
          ads_synced: number | null
          campaigns_synced: number | null
          error_message: string | null
          finished_at: string | null
          id: string
          insights_synced: number | null
          owner_id: string
          started_at: string
          status: string
          store_id: string
        }
        Insert: {
          ads_synced?: number | null
          campaigns_synced?: number | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          insights_synced?: number | null
          owner_id: string
          started_at?: string
          status?: string
          store_id: string
        }
        Update: {
          ads_synced?: number | null
          campaigns_synced?: number | null
          error_message?: string | null
          finished_at?: string | null
          id?: string
          insights_synced?: number | null
          owner_id?: string
          started_at?: string
          status?: string
          store_id?: string
        }
        Relationships: []
      }
      financial_audit_log: {
        Row: {
          action: string
          created_at: string
          id: string
          new_value: Json | null
          old_value: Json | null
          owner_id: string | null
          row_id: string | null
          table_name: string
          user_id: string | null
        }
        Insert: {
          action: string
          created_at?: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          owner_id?: string | null
          row_id?: string | null
          table_name: string
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string
          id?: string
          new_value?: Json | null
          old_value?: Json | null
          owner_id?: string | null
          row_id?: string | null
          table_name?: string
          user_id?: string | null
        }
        Relationships: []
      }
      form_field_catalog: {
        Row: {
          admin_enabled: boolean
          created_at: string
          default_placeholder: string
          default_required: boolean
          field_key: string
          field_type: string
          label: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          admin_enabled?: boolean
          created_at?: string
          default_placeholder?: string
          default_required?: boolean
          field_key: string
          field_type?: string
          label: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          admin_enabled?: boolean
          created_at?: string
          default_placeholder?: string
          default_required?: boolean
          field_key?: string
          field_type?: string
          label?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      header_settings: {
        Row: {
          created_at: string
          email: string | null
          facebook_url: string | null
          id: string
          instagram_url: string | null
          logo_image: string | null
          logo_text: string
          owner_id: string | null
          phone: string | null
          show_search: boolean
          store_id: string | null
          tagline: string | null
          tiktok_url: string | null
          updated_at: string
          whatsapp_url: string | null
        }
        Insert: {
          created_at?: string
          email?: string | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          logo_image?: string | null
          logo_text?: string
          owner_id?: string | null
          phone?: string | null
          show_search?: boolean
          store_id?: string | null
          tagline?: string | null
          tiktok_url?: string | null
          updated_at?: string
          whatsapp_url?: string | null
        }
        Update: {
          created_at?: string
          email?: string | null
          facebook_url?: string | null
          id?: string
          instagram_url?: string | null
          logo_image?: string | null
          logo_text?: string
          owner_id?: string | null
          phone?: string | null
          show_search?: boolean
          store_id?: string | null
          tagline?: string | null
          tiktok_url?: string | null
          updated_at?: string
          whatsapp_url?: string | null
        }
        Relationships: []
      }
      hidden_default_carrier_codes: {
        Row: {
          created_at: string
          id: string
          owner_id: string
          status_code: string
          store_id: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          owner_id: string
          status_code: string
          store_id?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          owner_id?: string
          status_code?: string
          store_id?: string | null
        }
        Relationships: []
      }
      hidden_default_cities: {
        Row: {
          area: string
          city: string
          created_at: string
          id: string
          owner_id: string
          store_id: string | null
        }
        Insert: {
          area: string
          city: string
          created_at?: string
          id?: string
          owner_id: string
          store_id?: string | null
        }
        Update: {
          area?: string
          city?: string
          created_at?: string
          id?: string
          owner_id?: string
          store_id?: string | null
        }
        Relationships: []
      }
      home_page_sections: {
        Row: {
          config: Json
          created_at: string
          id: string
          is_visible: boolean
          owner_id: string
          position: number
          puck_data: Json | null
          section_type: string
          store_id: string
          updated_at: string
        }
        Insert: {
          config?: Json
          created_at?: string
          id?: string
          is_visible?: boolean
          owner_id: string
          position?: number
          puck_data?: Json | null
          section_type: string
          store_id: string
          updated_at?: string
        }
        Update: {
          config?: Json
          created_at?: string
          id?: string
          is_visible?: boolean
          owner_id?: string
          position?: number
          puck_data?: Json | null
          section_type?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "home_page_sections_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      landing_page_templates: {
        Row: {
          created_at: string
          id: string
          is_default: boolean
          name: string
          owner_id: string
          puck_data: Json | null
          store_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_default?: boolean
          name: string
          owner_id: string
          puck_data?: Json | null
          store_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
          owner_id?: string
          puck_data?: Json | null
          store_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      landing_pages: {
        Row: {
          created_at: string
          currency_code: string | null
          description: string | null
          faqs: Json
          id: string
          images: string[]
          is_visible: boolean
          order_form_on_top: boolean
          order_form_preset_id: string | null
          original_price: number | null
          owner_id: string
          price: number | null
          product_id: string
          puck_data: Json | null
          show_quantity: boolean
          size_chart: Json
          slug: string
          store_id: string | null
          subtitle: string | null
          template_id: string | null
          title: string
          updated_at: string
          upsell_enabled: boolean
          upsell_offers: Json
          upsell_title: string | null
        }
        Insert: {
          created_at?: string
          currency_code?: string | null
          description?: string | null
          faqs?: Json
          id?: string
          images?: string[]
          is_visible?: boolean
          order_form_on_top?: boolean
          order_form_preset_id?: string | null
          original_price?: number | null
          owner_id: string
          price?: number | null
          product_id: string
          puck_data?: Json | null
          show_quantity?: boolean
          size_chart?: Json
          slug: string
          store_id?: string | null
          subtitle?: string | null
          template_id?: string | null
          title?: string
          updated_at?: string
          upsell_enabled?: boolean
          upsell_offers?: Json
          upsell_title?: string | null
        }
        Update: {
          created_at?: string
          currency_code?: string | null
          description?: string | null
          faqs?: Json
          id?: string
          images?: string[]
          is_visible?: boolean
          order_form_on_top?: boolean
          order_form_preset_id?: string | null
          original_price?: number | null
          owner_id?: string
          price?: number | null
          product_id?: string
          puck_data?: Json | null
          show_quantity?: boolean
          size_chart?: Json
          slug?: string
          store_id?: string | null
          subtitle?: string | null
          template_id?: string | null
          title?: string
          updated_at?: string
          upsell_enabled?: boolean
          upsell_offers?: Json
          upsell_title?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "landing_pages_order_form_preset_id_fkey"
            columns: ["order_form_preset_id"]
            isOneToOne: false
            referencedRelation: "order_form_presets"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "landing_pages_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      missed_orders: {
        Row: {
          address: string | null
          city: string | null
          created_at: string
          customer_name: string | null
          estimated_price: number | null
          form_data: Json | null
          governorate: string | null
          id: string
          landing_slug: string | null
          owner_id: string
          phone: string | null
          product_id: string | null
          product_name: string | null
          quantity: number
          reason: string
          store_id: string
        }
        Insert: {
          address?: string | null
          city?: string | null
          created_at?: string
          customer_name?: string | null
          estimated_price?: number | null
          form_data?: Json | null
          governorate?: string | null
          id?: string
          landing_slug?: string | null
          owner_id: string
          phone?: string | null
          product_id?: string | null
          product_name?: string | null
          quantity?: number
          reason?: string
          store_id: string
        }
        Update: {
          address?: string | null
          city?: string | null
          created_at?: string
          customer_name?: string | null
          estimated_price?: number | null
          form_data?: Json | null
          governorate?: string | null
          id?: string
          landing_slug?: string | null
          owner_id?: string
          phone?: string | null
          product_id?: string | null
          product_name?: string | null
          quantity?: number
          reason?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "missed_orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "missed_orders_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_actions: {
        Row: {
          action_type: string
          config: Json
          id: string
          offer_id: string
          on_event: string
          sort_order: number
        }
        Insert: {
          action_type: string
          config?: Json
          id?: string
          offer_id: string
          on_event: string
          sort_order?: number
        }
        Update: {
          action_type?: string
          config?: Json
          id?: string
          offer_id?: string
          on_event?: string
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "offer_actions_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_analytics_events: {
        Row: {
          campaign: string | null
          city: string | null
          created_at: string
          device: string | null
          event_type: string
          id: string
          landing_slug: string | null
          meta: Json
          offer_id: string
          revenue: number | null
          store_id: string
        }
        Insert: {
          campaign?: string | null
          city?: string | null
          created_at?: string
          device?: string | null
          event_type: string
          id?: string
          landing_slug?: string | null
          meta?: Json
          offer_id: string
          revenue?: number | null
          store_id: string
        }
        Update: {
          campaign?: string | null
          city?: string | null
          created_at?: string
          device?: string | null
          event_type?: string
          id?: string
          landing_slug?: string | null
          meta?: Json
          offer_id?: string
          revenue?: number | null
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_analytics_events_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_analytics_events_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_flows: {
        Row: {
          created_at: string
          graph: Json
          id: string
          is_active: boolean
          name: string
          owner_id: string
          store_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          graph?: Json
          id?: string
          is_active?: boolean
          name: string
          owner_id: string
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          graph?: Json
          id?: string
          is_active?: boolean
          name?: string
          owner_id?: string
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offer_flows_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_products: {
        Row: {
          allow_multi_select: boolean
          allow_variants: boolean
          category_id: string | null
          collection_key: string | null
          created_at: string
          id: string
          is_default: boolean
          meta: Json
          offer_id: string
          product_id: string | null
          sort_order: number
        }
        Insert: {
          allow_multi_select?: boolean
          allow_variants?: boolean
          category_id?: string | null
          collection_key?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          meta?: Json
          offer_id: string
          product_id?: string | null
          sort_order?: number
        }
        Update: {
          allow_multi_select?: boolean
          allow_variants?: boolean
          category_id?: string | null
          collection_key?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          meta?: Json
          offer_id?: string
          product_id?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "offer_products_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_products_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_rule_groups: {
        Row: {
          id: string
          logic: string
          offer_id: string
          parent_group_id: string | null
          sort_order: number
        }
        Insert: {
          id?: string
          logic?: string
          offer_id: string
          parent_group_id?: string | null
          sort_order?: number
        }
        Update: {
          id?: string
          logic?: string
          offer_id?: string
          parent_group_id?: string | null
          sort_order?: number
        }
        Relationships: [
          {
            foreignKeyName: "offer_rule_groups_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_rule_groups_parent_group_id_fkey"
            columns: ["parent_group_id"]
            isOneToOne: false
            referencedRelation: "offer_rule_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_rules: {
        Row: {
          field: string
          group_id: string | null
          id: string
          offer_id: string
          operator: string
          sort_order: number
          value: Json
        }
        Insert: {
          field: string
          group_id?: string | null
          id?: string
          offer_id: string
          operator?: string
          sort_order?: number
          value?: Json
        }
        Update: {
          field?: string
          group_id?: string | null
          id?: string
          offer_id?: string
          operator?: string
          sort_order?: number
          value?: Json
        }
        Relationships: [
          {
            foreignKeyName: "offer_rules_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "offer_rule_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "offer_rules_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: false
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      offer_stats: {
        Row: {
          accepts: number
          clicks: number
          offer_id: string
          rejects: number
          revenue: number
          updated_at: string
          views: number
        }
        Insert: {
          accepts?: number
          clicks?: number
          offer_id: string
          rejects?: number
          revenue?: number
          updated_at?: string
          views?: number
        }
        Update: {
          accepts?: number
          clicks?: number
          offer_id?: string
          rejects?: number
          revenue?: number
          updated_at?: string
          views?: number
        }
        Relationships: [
          {
            foreignKeyName: "offer_stats_offer_id_fkey"
            columns: ["offer_id"]
            isOneToOne: true
            referencedRelation: "offers"
            referencedColumns: ["id"]
          },
        ]
      }
      offers: {
        Row: {
          created_at: string
          design: Json
          frequency: Json
          id: string
          name: string
          offer_type: string
          owner_id: string
          pricing: Json
          priority: number
          schedule: Json
          status: string
          store_id: string
          template_key: string | null
          trigger_config: Json
          updated_at: string
        }
        Insert: {
          created_at?: string
          design?: Json
          frequency?: Json
          id?: string
          name: string
          offer_type: string
          owner_id: string
          pricing?: Json
          priority?: number
          schedule?: Json
          status?: string
          store_id: string
          template_key?: string | null
          trigger_config?: Json
          updated_at?: string
        }
        Update: {
          created_at?: string
          design?: Json
          frequency?: Json
          id?: string
          name?: string
          offer_type?: string
          owner_id?: string
          pricing?: Json
          priority?: number
          schedule?: Json
          status?: string
          store_id?: string
          template_key?: string | null
          trigger_config?: Json
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "offers_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      order_confirmation_attempts: {
        Row: {
          created_at: string
          created_by: string | null
          id: string
          notes: string | null
          order_id: string
          owner_id: string
          result: string
          store_id: string | null
        }
        Insert: {
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          order_id: string
          owner_id: string
          result: string
          store_id?: string | null
        }
        Update: {
          created_at?: string
          created_by?: string | null
          id?: string
          notes?: string | null
          order_id?: string
          owner_id?: string
          result?: string
          store_id?: string | null
        }
        Relationships: []
      }
      order_form_fields: {
        Row: {
          created_at: string
          enabled: boolean
          field_key: string
          field_type: string
          id: string
          label: string
          owner_id: string | null
          placeholder: string
          required: boolean
          sort_order: number
          store_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          enabled?: boolean
          field_key: string
          field_type?: string
          id?: string
          label: string
          owner_id?: string | null
          placeholder?: string
          required?: boolean
          sort_order?: number
          store_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          enabled?: boolean
          field_key?: string
          field_type?: string
          id?: string
          label?: string
          owner_id?: string | null
          placeholder?: string
          required?: boolean
          sort_order?: number
          store_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      order_form_presets: {
        Row: {
          button_text: string
          confirmation_enabled: boolean
          confirmation_message: string
          created_at: string
          fields: Json
          id: string
          name: string
          owner_id: string
          store_id: string
          success_message: string
          updated_at: string
        }
        Insert: {
          button_text?: string
          confirmation_enabled?: boolean
          confirmation_message?: string
          created_at?: string
          fields?: Json
          id?: string
          name: string
          owner_id: string
          store_id: string
          success_message?: string
          updated_at?: string
        }
        Update: {
          button_text?: string
          confirmation_enabled?: boolean
          confirmation_message?: string
          created_at?: string
          fields?: Json
          id?: string
          name?: string
          owner_id?: string
          store_id?: string
          success_message?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_form_presets_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      order_items: {
        Row: {
          created_at: string
          easyorders_product_id: string | null
          easyorders_variant_id: string | null
          id: string
          order_id: string
          owner_id: string
          price: number
          product_id: string | null
          product_name: string
          purchase_price_snapshot: number | null
          quantity: number
          selected_color: string | null
          selected_product_code: string | null
          selected_size: string | null
          store_id: string | null
          warehouse_code: string | null
        }
        Insert: {
          created_at?: string
          easyorders_product_id?: string | null
          easyorders_variant_id?: string | null
          id?: string
          order_id: string
          owner_id: string
          price?: number
          product_id?: string | null
          product_name: string
          purchase_price_snapshot?: number | null
          quantity?: number
          selected_color?: string | null
          selected_product_code?: string | null
          selected_size?: string | null
          store_id?: string | null
          warehouse_code?: string | null
        }
        Update: {
          created_at?: string
          easyorders_product_id?: string | null
          easyorders_variant_id?: string | null
          id?: string
          order_id?: string
          owner_id?: string
          price?: number
          product_id?: string | null
          product_name?: string
          purchase_price_snapshot?: number | null
          quantity?: number
          selected_color?: string | null
          selected_product_code?: string | null
          selected_size?: string | null
          store_id?: string | null
          warehouse_code?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "order_items_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      order_status_history: {
        Row: {
          changed_at: string
          field_name: string
          from_value: string | null
          id: string
          order_id: string
          owner_id: string
          source: string
          store_id: string | null
          to_value: string
        }
        Insert: {
          changed_at?: string
          field_name: string
          from_value?: string | null
          id?: string
          order_id: string
          owner_id: string
          source?: string
          store_id?: string | null
          to_value: string
        }
        Update: {
          changed_at?: string
          field_name?: string
          from_value?: string | null
          id?: string
          order_id?: string
          owner_id?: string
          source?: string
          store_id?: string | null
          to_value?: string
        }
        Relationships: [
          {
            foreignKeyName: "order_status_history_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "order_status_history_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      orders: {
        Row: {
          address: string
          assigned_to: string | null
          cancellation_reason: string | null
          carrier_cancellation_reason_id: string | null
          carrier_notes: string | null
          carrier_status: string | null
          carrier_status_raw: Json | null
          carrier_status_updated_at: string | null
          city: string
          client_ip: string | null
          cod_amount_collected: number | null
          cod_collected: boolean | null
          confirmation_attempts: number
          confirmation_notes: string | null
          confirmation_status: string
          confirmed_at: string | null
          confirmed_by: string | null
          country_code: string | null
          country_review_required: boolean
          created_at: string
          currency_code: string | null
          customer_name: string
          fb_ad_id: string | null
          fb_adset_id: string | null
          fb_campaign_id: string | null
          fbclid: string | null
          governorate: string | null
          id: string
          insufficient_stock: boolean
          is_deleted: boolean
          landing_slug: string | null
          last_attempt_at: string | null
          last_confirm_prompt_at: string | null
          link_error: string | null
          locked_insufficient_balance: boolean
          matched_area_id: number | null
          matched_area_name: string | null
          matched_zone_id: number | null
          matched_zone_name: string | null
          needs_manual_review: boolean
          order_code: string | null
          owner_id: string
          phone: string
          postponed_until: string | null
          prep_status: string
          price: number
          product_id: string | null
          product_name: string
          quantity: number
          selected_color: string | null
          selected_product_code: string | null
          selected_size: string | null
          settlement_received: boolean
          settlement_received_at: string | null
          shipped_to_company: boolean
          shipping_error: string | null
          shipping_fee: number
          shipping_id: string | null
          shipping_included: boolean
          shipping_provider: string | null
          shipping_reference: string | null
          status: string
          store_id: string | null
          updated_at: string
          upsell_offers: Json
          user_agent: string | null
          utm_campaign: string | null
          utm_content: string | null
          utm_medium: string | null
          utm_source: string | null
          utm_term: string | null
        }
        Insert: {
          address: string
          assigned_to?: string | null
          cancellation_reason?: string | null
          carrier_cancellation_reason_id?: string | null
          carrier_notes?: string | null
          carrier_status?: string | null
          carrier_status_raw?: Json | null
          carrier_status_updated_at?: string | null
          city: string
          client_ip?: string | null
          cod_amount_collected?: number | null
          cod_collected?: boolean | null
          confirmation_attempts?: number
          confirmation_notes?: string | null
          confirmation_status?: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          country_code?: string | null
          country_review_required?: boolean
          created_at?: string
          currency_code?: string | null
          customer_name: string
          fb_ad_id?: string | null
          fb_adset_id?: string | null
          fb_campaign_id?: string | null
          fbclid?: string | null
          governorate?: string | null
          id?: string
          insufficient_stock?: boolean
          is_deleted?: boolean
          landing_slug?: string | null
          last_attempt_at?: string | null
          last_confirm_prompt_at?: string | null
          link_error?: string | null
          locked_insufficient_balance?: boolean
          matched_area_id?: number | null
          matched_area_name?: string | null
          matched_zone_id?: number | null
          matched_zone_name?: string | null
          needs_manual_review?: boolean
          order_code?: string | null
          owner_id: string
          phone: string
          postponed_until?: string | null
          prep_status?: string
          price: number
          product_id?: string | null
          product_name: string
          quantity?: number
          selected_color?: string | null
          selected_product_code?: string | null
          selected_size?: string | null
          settlement_received?: boolean
          settlement_received_at?: string | null
          shipped_to_company?: boolean
          shipping_error?: string | null
          shipping_fee?: number
          shipping_id?: string | null
          shipping_included?: boolean
          shipping_provider?: string | null
          shipping_reference?: string | null
          status?: string
          store_id?: string | null
          updated_at?: string
          upsell_offers?: Json
          user_agent?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Update: {
          address?: string
          assigned_to?: string | null
          cancellation_reason?: string | null
          carrier_cancellation_reason_id?: string | null
          carrier_notes?: string | null
          carrier_status?: string | null
          carrier_status_raw?: Json | null
          carrier_status_updated_at?: string | null
          city?: string
          client_ip?: string | null
          cod_amount_collected?: number | null
          cod_collected?: boolean | null
          confirmation_attempts?: number
          confirmation_notes?: string | null
          confirmation_status?: string
          confirmed_at?: string | null
          confirmed_by?: string | null
          country_code?: string | null
          country_review_required?: boolean
          created_at?: string
          currency_code?: string | null
          customer_name?: string
          fb_ad_id?: string | null
          fb_adset_id?: string | null
          fb_campaign_id?: string | null
          fbclid?: string | null
          governorate?: string | null
          id?: string
          insufficient_stock?: boolean
          is_deleted?: boolean
          landing_slug?: string | null
          last_attempt_at?: string | null
          last_confirm_prompt_at?: string | null
          link_error?: string | null
          locked_insufficient_balance?: boolean
          matched_area_id?: number | null
          matched_area_name?: string | null
          matched_zone_id?: number | null
          matched_zone_name?: string | null
          needs_manual_review?: boolean
          order_code?: string | null
          owner_id?: string
          phone?: string
          postponed_until?: string | null
          prep_status?: string
          price?: number
          product_id?: string | null
          product_name?: string
          quantity?: number
          selected_color?: string | null
          selected_product_code?: string | null
          selected_size?: string | null
          settlement_received?: boolean
          settlement_received_at?: string | null
          shipped_to_company?: boolean
          shipping_error?: string | null
          shipping_fee?: number
          shipping_id?: string | null
          shipping_included?: boolean
          shipping_provider?: string | null
          shipping_reference?: string | null
          status?: string
          store_id?: string | null
          updated_at?: string
          upsell_offers?: Json
          user_agent?: string | null
          utm_campaign?: string | null
          utm_content?: string | null
          utm_medium?: string | null
          utm_source?: string | null
          utm_term?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "orders_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
        ]
      }
      pending_order_fees: {
        Row: {
          created_at: string
          fee: number
          id: string
          order_id: string
          owner_id: string
          reason: string | null
          resolved: boolean
          resolved_at: string | null
        }
        Insert: {
          created_at?: string
          fee: number
          id?: string
          order_id: string
          owner_id: string
          reason?: string | null
          resolved?: boolean
          resolved_at?: string | null
        }
        Update: {
          created_at?: string
          fee?: number
          id?: string
          order_id?: string
          owner_id?: string
          reason?: string | null
          resolved?: boolean
          resolved_at?: string | null
        }
        Relationships: []
      }
      permission_group_items: {
        Row: {
          group_id: string
          permission_key: string
        }
        Insert: {
          group_id: string
          permission_key: string
        }
        Update: {
          group_id?: string
          permission_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "permission_group_items_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "permission_groups"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "permission_group_items_permission_key_fkey"
            columns: ["permission_key"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["key"]
          },
        ]
      }
      permission_groups: {
        Row: {
          created_at: string
          description: string | null
          id: string
          name: string
        }
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          name: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      permissions: {
        Row: {
          category: string
          created_at: string
          key: string
          label: string
        }
        Insert: {
          category: string
          created_at?: string
          key: string
          label: string
        }
        Update: {
          category?: string
          created_at?: string
          key?: string
          label?: string
        }
        Relationships: []
      }
      pixel_settings: {
        Row: {
          created_at: string
          facebook_enabled: boolean | null
          facebook_pixel_id: string | null
          google_analytics_id: string | null
          google_enabled: boolean | null
          id: string
          owner_id: string
          snapchat_enabled: boolean | null
          snapchat_pixel_id: string | null
          store_id: string | null
          tiktok_enabled: boolean | null
          tiktok_pixel_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          facebook_enabled?: boolean | null
          facebook_pixel_id?: string | null
          google_analytics_id?: string | null
          google_enabled?: boolean | null
          id?: string
          owner_id: string
          snapchat_enabled?: boolean | null
          snapchat_pixel_id?: string | null
          store_id?: string | null
          tiktok_enabled?: boolean | null
          tiktok_pixel_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          facebook_enabled?: boolean | null
          facebook_pixel_id?: string | null
          google_analytics_id?: string | null
          google_enabled?: boolean | null
          id?: string
          owner_id?: string
          snapchat_enabled?: boolean | null
          snapchat_pixel_id?: string | null
          store_id?: string | null
          tiktok_enabled?: boolean | null
          tiktok_pixel_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      platform_registration_events: {
        Row: {
          claimed_at: string | null
          event_id: string
          user_id: string
        }
        Insert: {
          claimed_at?: string | null
          event_id?: string
          user_id: string
        }
        Update: {
          claimed_at?: string | null
          event_id?: string
          user_id?: string
        }
        Relationships: []
      }
      platform_signup_page: {
        Row: {
          draft: Json | null
          id: boolean
          published: Json | null
          published_at: string | null
          revision: number
          updated_at: string
          updated_by: string | null
        }
        Insert: {
          draft?: Json | null
          id?: boolean
          published?: Json | null
          published_at?: string | null
          revision?: number
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          draft?: Json | null
          id?: boolean
          published?: Json | null
          published_at?: string | null
          revision?: number
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      prep_list_orders: {
        Row: {
          created_at: string
          id: string
          list_id: string
          order_id: string
          owner_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          list_id: string
          order_id: string
          owner_id: string
        }
        Update: {
          created_at?: string
          id?: string
          list_id?: string
          order_id?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prep_list_orders_list_id_fkey"
            columns: ["list_id"]
            isOneToOne: false
            referencedRelation: "prep_lists"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "prep_list_orders_order_id_fkey"
            columns: ["order_id"]
            isOneToOne: false
            referencedRelation: "orders"
            referencedColumns: ["id"]
          },
        ]
      }
      prep_lists: {
        Row: {
          confirmed_at: string | null
          created_at: string
          created_by: string | null
          id: string
          name: string
          owner_id: string
          status: string
          store_id: string | null
          updated_at: string
        }
        Insert: {
          confirmed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          name: string
          owner_id: string
          status?: string
          store_id?: string | null
          updated_at?: string
        }
        Update: {
          confirmed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          name?: string
          owner_id?: string
          status?: string
          store_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      product_categories: {
        Row: {
          created_at: string
          id: string
          name: string
          owner_id: string
          sort_order: number
          store_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          name: string
          owner_id: string
          sort_order?: number
          store_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          name?: string
          owner_id?: string
          sort_order?: number
          store_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      products: {
        Row: {
          category_id: string | null
          color_images: Json
          colors: string[] | null
          created_at: string
          deleted_at: string | null
          description: string | null
          easyorders_product_id: string | null
          id: string
          images: string[] | null
          is_visible: boolean
          name: string
          order_form_on_top: boolean
          original_price: number | null
          owner_id: string
          price: number
          product_codes: string[] | null
          purchase_price: number
          reviews: Json
          size_chart_url: string | null
          sizes: string[] | null
          slug: string
          stock: number
          store_id: string | null
          updated_at: string
          upsell_enabled: boolean
          upsell_offers: Json
          upsell_title: string
          variant_easyorders_ids: Json
          variant_skus: Json
          variant_stock: Json
          variant_warehouse_codes: Json
          warehouse_linked: boolean
        }
        Insert: {
          category_id?: string | null
          color_images?: Json
          colors?: string[] | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          easyorders_product_id?: string | null
          id?: string
          images?: string[] | null
          is_visible?: boolean
          name: string
          order_form_on_top?: boolean
          original_price?: number | null
          owner_id: string
          price: number
          product_codes?: string[] | null
          purchase_price?: number
          reviews?: Json
          size_chart_url?: string | null
          sizes?: string[] | null
          slug: string
          stock?: number
          store_id?: string | null
          updated_at?: string
          upsell_enabled?: boolean
          upsell_offers?: Json
          upsell_title?: string
          variant_easyorders_ids?: Json
          variant_skus?: Json
          variant_stock?: Json
          variant_warehouse_codes?: Json
          warehouse_linked?: boolean
        }
        Update: {
          category_id?: string | null
          color_images?: Json
          colors?: string[] | null
          created_at?: string
          deleted_at?: string | null
          description?: string | null
          easyorders_product_id?: string | null
          id?: string
          images?: string[] | null
          is_visible?: boolean
          name?: string
          order_form_on_top?: boolean
          original_price?: number | null
          owner_id?: string
          price?: number
          product_codes?: string[] | null
          purchase_price?: number
          reviews?: Json
          size_chart_url?: string | null
          sizes?: string[] | null
          slug?: string
          stock?: number
          store_id?: string | null
          updated_at?: string
          upsell_enabled?: boolean
          upsell_offers?: Json
          upsell_title?: string
          variant_easyorders_ids?: Json
          variant_skus?: Json
          variant_stock?: Json
          variant_warehouse_codes?: Json
          warehouse_linked?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "products_category_id_fkey"
            columns: ["category_id"]
            isOneToOne: false
            referencedRelation: "product_categories"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          easyorders_api_key: string | null
          easyorders_enabled: boolean
          full_name: string | null
          id: string
          is_active: boolean
          plan_id: string | null
          strict_stock_enabled: boolean
          subscription_ends_at: string | null
          subscription_starts_at: string
          updated_at: string
          user_id: string
          username: string
          webhook_token: string | null
        }
        Insert: {
          created_at?: string
          easyorders_api_key?: string | null
          easyorders_enabled?: boolean
          full_name?: string | null
          id?: string
          is_active?: boolean
          plan_id?: string | null
          strict_stock_enabled?: boolean
          subscription_ends_at?: string | null
          subscription_starts_at?: string
          updated_at?: string
          user_id: string
          username: string
          webhook_token?: string | null
        }
        Update: {
          created_at?: string
          easyorders_api_key?: string | null
          easyorders_enabled?: boolean
          full_name?: string | null
          id?: string
          is_active?: boolean
          plan_id?: string | null
          strict_stock_enabled?: boolean
          subscription_ends_at?: string | null
          subscription_starts_at?: string
          updated_at?: string
          user_id?: string
          username?: string
          webhook_token?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profiles_plan_id_fkey"
            columns: ["plan_id"]
            isOneToOne: false
            referencedRelation: "subscription_plans"
            referencedColumns: ["id"]
          },
        ]
      }
      purchases: {
        Row: {
          amount: number
          created_at: string
          id: string
          notes: string | null
          owner_id: string
          product_id: string | null
          safe_id: string
          store_id: string | null
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          notes?: string | null
          owner_id: string
          product_id?: string | null
          safe_id: string
          store_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          notes?: string | null
          owner_id?: string
          product_id?: string | null
          safe_id?: string
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "purchases_safe_id_fkey"
            columns: ["safe_id"]
            isOneToOne: false
            referencedRelation: "safes"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {
          auth: string
          created_at: string
          endpoint: string
          id: string
          p256dh: string
          store_id: string | null
          updated_at: string
          user_agent: string | null
          user_id: string
        }
        Insert: {
          auth: string
          created_at?: string
          endpoint: string
          id?: string
          p256dh: string
          store_id?: string | null
          updated_at?: string
          user_agent?: string | null
          user_id: string
        }
        Update: {
          auth?: string
          created_at?: string
          endpoint?: string
          id?: string
          p256dh?: string
          store_id?: string | null
          updated_at?: string
          user_agent?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "push_subscriptions_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      recharge_cards: {
        Row: {
          batch_id: string | null
          batch_label: string | null
          code: string
          created_at: string
          id: string
          used: boolean
          used_at: string | null
          used_by: string | null
          value: number
        }
        Insert: {
          batch_id?: string | null
          batch_label?: string | null
          code: string
          created_at?: string
          id?: string
          used?: boolean
          used_at?: string | null
          used_by?: string | null
          value: number
        }
        Update: {
          batch_id?: string | null
          batch_label?: string | null
          code?: string
          created_at?: string
          id?: string
          used?: boolean
          used_at?: string | null
          used_by?: string | null
          value?: number
        }
        Relationships: []
      }
      return_shipments: {
        Row: {
          area_name: string | null
          collected_fees: number
          created_at: string
          delivered_amount: number
          delivered_or_returned_date: string | null
          external_shipment_id: number | null
          id: string
          order_id: string | null
          owner_id: string
          paid_amount: number
          pieces_count: number
          raw: Json | null
          recipient_name: string | null
          recipient_phone: string | null
          ref_number: string | null
          return_id: string
          shipment_code: string
          shipment_date: string | null
          status_code: string | null
          status_name: string | null
          store_id: string | null
          weight: number
          zone_name: string | null
        }
        Insert: {
          area_name?: string | null
          collected_fees?: number
          created_at?: string
          delivered_amount?: number
          delivered_or_returned_date?: string | null
          external_shipment_id?: number | null
          id?: string
          order_id?: string | null
          owner_id: string
          paid_amount?: number
          pieces_count?: number
          raw?: Json | null
          recipient_name?: string | null
          recipient_phone?: string | null
          ref_number?: string | null
          return_id: string
          shipment_code: string
          shipment_date?: string | null
          status_code?: string | null
          status_name?: string | null
          store_id?: string | null
          weight?: number
          zone_name?: string | null
        }
        Update: {
          area_name?: string | null
          collected_fees?: number
          created_at?: string
          delivered_amount?: number
          delivered_or_returned_date?: string | null
          external_shipment_id?: number | null
          id?: string
          order_id?: string | null
          owner_id?: string
          paid_amount?: number
          pieces_count?: number
          raw?: Json | null
          recipient_name?: string | null
          recipient_phone?: string | null
          ref_number?: string | null
          return_id?: string
          shipment_code?: string
          shipment_date?: string | null
          status_code?: string | null
          status_name?: string | null
          store_id?: string | null
          weight?: number
          zone_name?: string | null
        }
        Relationships: []
      }
      returns: {
        Row: {
          approved: boolean
          code: string
          created_at: string
          customer_name: string | null
          delivered_amount: number
          due_fees: number
          external_id: number
          id: string
          notes: string | null
          owner_id: string
          payment_amount: number
          pieces_count: number
          raw: Json | null
          received: boolean
          received_at: string | null
          return_date: string | null
          safe_name: string | null
          shipment_count: number
          shipments_synced_at: string | null
          store_id: string | null
          transaction_type: string | null
          updated_at: string
        }
        Insert: {
          approved?: boolean
          code: string
          created_at?: string
          customer_name?: string | null
          delivered_amount?: number
          due_fees?: number
          external_id: number
          id?: string
          notes?: string | null
          owner_id: string
          payment_amount?: number
          pieces_count?: number
          raw?: Json | null
          received?: boolean
          received_at?: string | null
          return_date?: string | null
          safe_name?: string | null
          shipment_count?: number
          shipments_synced_at?: string | null
          store_id?: string | null
          transaction_type?: string | null
          updated_at?: string
        }
        Update: {
          approved?: boolean
          code?: string
          created_at?: string
          customer_name?: string | null
          delivered_amount?: number
          due_fees?: number
          external_id?: number
          id?: string
          notes?: string | null
          owner_id?: string
          payment_amount?: number
          pieces_count?: number
          raw?: Json | null
          received?: boolean
          received_at?: string | null
          return_date?: string | null
          safe_name?: string | null
          shipment_count?: number
          shipments_synced_at?: string | null
          store_id?: string | null
          transaction_type?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      safe_movements: {
        Row: {
          amount: number
          created_at: string
          id: string
          movement_type: string
          notes: string | null
          owner_id: string
          reference_id: string | null
          safe_id: string
          store_id: string | null
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          movement_type: string
          notes?: string | null
          owner_id: string
          reference_id?: string | null
          safe_id: string
          store_id?: string | null
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          movement_type?: string
          notes?: string | null
          owner_id?: string
          reference_id?: string | null
          safe_id?: string
          store_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "safe_movements_safe_id_fkey"
            columns: ["safe_id"]
            isOneToOne: false
            referencedRelation: "safes"
            referencedColumns: ["id"]
          },
        ]
      }
      safes: {
        Row: {
          allow_negative_balance: boolean
          balance: number
          created_at: string
          id: string
          name: string
          notes: string | null
          owner_id: string
          store_id: string | null
          updated_at: string
        }
        Insert: {
          allow_negative_balance?: boolean
          balance?: number
          created_at?: string
          id?: string
          name: string
          notes?: string | null
          owner_id: string
          store_id?: string | null
          updated_at?: string
        }
        Update: {
          allow_negative_balance?: boolean
          balance?: number
          created_at?: string
          id?: string
          name?: string
          notes?: string | null
          owner_id?: string
          store_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      settlement_shipments: {
        Row: {
          area_name: string | null
          collected_fees: number
          created_at: string
          delivered_amount: number
          delivered_or_returned_date: string | null
          external_shipment_id: number | null
          id: string
          order_id: string | null
          owner_id: string
          paid_amount: number
          pieces_count: number
          raw: Json | null
          recipient_name: string | null
          recipient_phone: string | null
          ref_number: string | null
          settlement_id: string
          shipment_code: string
          shipment_date: string | null
          status_code: string | null
          status_name: string | null
          store_id: string | null
          weight: number
          zone_name: string | null
        }
        Insert: {
          area_name?: string | null
          collected_fees?: number
          created_at?: string
          delivered_amount?: number
          delivered_or_returned_date?: string | null
          external_shipment_id?: number | null
          id?: string
          order_id?: string | null
          owner_id: string
          paid_amount?: number
          pieces_count?: number
          raw?: Json | null
          recipient_name?: string | null
          recipient_phone?: string | null
          ref_number?: string | null
          settlement_id: string
          shipment_code: string
          shipment_date?: string | null
          status_code?: string | null
          status_name?: string | null
          store_id?: string | null
          weight?: number
          zone_name?: string | null
        }
        Update: {
          area_name?: string | null
          collected_fees?: number
          created_at?: string
          delivered_amount?: number
          delivered_or_returned_date?: string | null
          external_shipment_id?: number | null
          id?: string
          order_id?: string | null
          owner_id?: string
          paid_amount?: number
          pieces_count?: number
          raw?: Json | null
          recipient_name?: string | null
          recipient_phone?: string | null
          ref_number?: string | null
          settlement_id?: string
          shipment_code?: string
          shipment_date?: string | null
          status_code?: string | null
          status_name?: string | null
          store_id?: string | null
          weight?: number
          zone_name?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "settlement_shipments_settlement_id_fkey"
            columns: ["settlement_id"]
            isOneToOne: false
            referencedRelation: "settlements"
            referencedColumns: ["id"]
          },
        ]
      }
      settlements: {
        Row: {
          approved: boolean
          code: string
          created_at: string
          customer_name: string | null
          delivered_amount: number
          deposit_ref_id: string | null
          due_fees: number
          external_id: number
          id: string
          notes: string | null
          owner_id: string
          payment_amount: number
          pieces_count: number
          raw: Json | null
          received: boolean
          received_at: string | null
          reversal_ref_id: string | null
          safe_id: string | null
          safe_name: string | null
          settlement_date: string | null
          shipment_count: number
          shipments_synced_at: string | null
          store_id: string | null
          transaction_type: string | null
          updated_at: string
        }
        Insert: {
          approved?: boolean
          code: string
          created_at?: string
          customer_name?: string | null
          delivered_amount?: number
          deposit_ref_id?: string | null
          due_fees?: number
          external_id: number
          id?: string
          notes?: string | null
          owner_id: string
          payment_amount?: number
          pieces_count?: number
          raw?: Json | null
          received?: boolean
          received_at?: string | null
          reversal_ref_id?: string | null
          safe_id?: string | null
          safe_name?: string | null
          settlement_date?: string | null
          shipment_count?: number
          shipments_synced_at?: string | null
          store_id?: string | null
          transaction_type?: string | null
          updated_at?: string
        }
        Update: {
          approved?: boolean
          code?: string
          created_at?: string
          customer_name?: string | null
          delivered_amount?: number
          deposit_ref_id?: string | null
          due_fees?: number
          external_id?: number
          id?: string
          notes?: string | null
          owner_id?: string
          payment_amount?: number
          pieces_count?: number
          raw?: Json | null
          received?: boolean
          received_at?: string | null
          reversal_ref_id?: string | null
          safe_id?: string | null
          safe_name?: string | null
          settlement_date?: string | null
          shipment_count?: number
          shipments_synced_at?: string | null
          store_id?: string | null
          transaction_type?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "settlements_safe_id_fkey"
            columns: ["safe_id"]
            isOneToOne: false
            referencedRelation: "safes"
            referencedColumns: ["id"]
          },
        ]
      }
      shipping_error_aliases: {
        Row: {
          created_at: string
          id: string
          match_type: string
          pattern: string
          short_label: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          match_type?: string
          pattern: string
          short_label: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          match_type?: string
          pattern?: string
          short_label?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      shipping_price_lists: {
        Row: {
          cities: string
          created_at: string
          duration: string | null
          id: string
          price: number
          region: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          cities: string
          created_at?: string
          duration?: string | null
          id?: string
          price?: number
          region: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          cities?: string
          created_at?: string
          duration?: string | null
          id?: string
          price?: number
          region?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      shipping_settings: {
        Row: {
          auto_mark_delivered: boolean
          created_at: string
          email: string
          enabled: boolean
          endpoint: string
          id: string
          owner_id: string
          password: string
          store_id: string | null
          updated_at: string
        }
        Insert: {
          auto_mark_delivered?: boolean
          created_at?: string
          email?: string
          enabled?: boolean
          endpoint?: string
          id?: string
          owner_id: string
          password?: string
          store_id?: string | null
          updated_at?: string
        }
        Update: {
          auto_mark_delivered?: boolean
          created_at?: string
          email?: string
          enabled?: boolean
          endpoint?: string
          id?: string
          owner_id?: string
          password?: string
          store_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      shipping_warehouse_products: {
        Row: {
          code: string | null
          created_at: string
          external_id: number
          id: string
          name: string | null
          owner_id: string
          stock: number
          store_id: string | null
          synced_at: string
        }
        Insert: {
          code?: string | null
          created_at?: string
          external_id: number
          id?: string
          name?: string | null
          owner_id: string
          stock?: number
          store_id?: string | null
          synced_at?: string
        }
        Update: {
          code?: string | null
          created_at?: string
          external_id?: number
          id?: string
          name?: string | null
          owner_id?: string
          stock?: number
          store_id?: string | null
          synced_at?: string
        }
        Relationships: []
      }
      shipping_zones: {
        Row: {
          created_at: string
          display_name: string | null
          external_id: number
          id: string
          kind: string
          name: string
          owner_id: string | null
          parent_external_id: number | null
          store_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          external_id: number
          id?: string
          kind?: string
          name: string
          owner_id?: string | null
          parent_external_id?: number | null
          store_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          external_id?: number
          id?: string
          kind?: string
          name?: string
          owner_id?: string | null
          parent_external_id?: number | null
          store_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      sticker_settings: {
        Row: {
          created_at: string
          fields: Json
          font_size: number
          footer_text: string
          header_text: string
          id: string
          owner_id: string
          page_height_mm: number
          page_width_mm: number
          show_barcode: boolean
          show_logo: boolean
          store_id: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          fields?: Json
          font_size?: number
          footer_text?: string
          header_text?: string
          id?: string
          owner_id: string
          page_height_mm?: number
          page_width_mm?: number
          show_barcode?: boolean
          show_logo?: boolean
          store_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          fields?: Json
          font_size?: number
          footer_text?: string
          header_text?: string
          id?: string
          owner_id?: string
          page_height_mm?: number
          page_width_mm?: number
          show_barcode?: boolean
          show_logo?: boolean
          store_id?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      stock_movements: {
        Row: {
          created_at: string
          id: string
          notes: string | null
          order_id: string | null
          owner_id: string
          product_id: string | null
          product_name: string | null
          qty: number
          reason: string
          return_id: string | null
          store_id: string | null
          unit_price: number | null
          variant_key: string | null
          warehouse_code: string | null
        }
        Insert: {
          created_at?: string
          id?: string
          notes?: string | null
          order_id?: string | null
          owner_id: string
          product_id?: string | null
          product_name?: string | null
          qty: number
          reason: string
          return_id?: string | null
          store_id?: string | null
          unit_price?: number | null
          variant_key?: string | null
          warehouse_code?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          notes?: string | null
          order_id?: string | null
          owner_id?: string
          product_id?: string | null
          product_name?: string | null
          qty?: number
          reason?: string
          return_id?: string | null
          store_id?: string | null
          unit_price?: number | null
          variant_key?: string | null
          warehouse_code?: string | null
        }
        Relationships: []
      }
      store_cod_network_settings: {
        Row: {
          country_code: string
          currency_code: string
          enabled: boolean
          store_id: string
          updated_at: string
        }
        Insert: {
          country_code?: string
          currency_code?: string
          enabled?: boolean
          store_id: string
          updated_at?: string
        }
        Update: {
          country_code?: string
          currency_code?: string
          enabled?: boolean
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_cod_network_settings_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: true
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_delivery_prices: {
        Row: {
          city_name: string
          created_at: string
          id: string
          owner_id: string
          price: number
          sort_order: number
          store_id: string
          updated_at: string
        }
        Insert: {
          city_name: string
          created_at?: string
          id?: string
          owner_id: string
          price?: number
          sort_order?: number
          store_id: string
          updated_at?: string
        }
        Update: {
          city_name?: string
          created_at?: string
          id?: string
          owner_id?: string
          price?: number
          sort_order?: number
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_delivery_prices_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_facebook_connections: {
        Row: {
          access_token: string
          ad_account_id: string | null
          ad_account_name: string | null
          connected_at: string
          fb_user_id: string | null
          fb_user_name: string | null
          id: string
          owner_id: string
          scopes: string | null
          store_id: string
          token_expires_at: string | null
          updated_at: string
        }
        Insert: {
          access_token: string
          ad_account_id?: string | null
          ad_account_name?: string | null
          connected_at?: string
          fb_user_id?: string | null
          fb_user_name?: string | null
          id?: string
          owner_id: string
          scopes?: string | null
          store_id: string
          token_expires_at?: string | null
          updated_at?: string
        }
        Update: {
          access_token?: string
          ad_account_id?: string | null
          ad_account_name?: string | null
          connected_at?: string
          fb_user_id?: string | null
          fb_user_name?: string | null
          id?: string
          owner_id?: string
          scopes?: string | null
          store_id?: string
          token_expires_at?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      store_member_permissions: {
        Row: {
          member_id: string
          permission_key: string
        }
        Insert: {
          member_id: string
          permission_key: string
        }
        Update: {
          member_id?: string
          permission_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_member_permissions_member_id_fkey"
            columns: ["member_id"]
            isOneToOne: false
            referencedRelation: "store_members"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "store_member_permissions_permission_key_fkey"
            columns: ["permission_key"]
            isOneToOne: false
            referencedRelation: "permissions"
            referencedColumns: ["key"]
          },
        ]
      }
      store_member_stores: {
        Row: {
          created_at: string
          id: string
          member_id: string
          store_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          member_id: string
          store_id: string
        }
        Update: {
          created_at?: string
          id?: string
          member_id?: string
          store_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_member_stores_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_members: {
        Row: {
          created_at: string
          display_name: string | null
          group_id: string | null
          id: string
          member_user_id: string
          owner_id: string
        }
        Insert: {
          created_at?: string
          display_name?: string | null
          group_id?: string | null
          id?: string
          member_user_id: string
          owner_id: string
        }
        Update: {
          created_at?: string
          display_name?: string | null
          group_id?: string | null
          id?: string
          member_user_id?: string
          owner_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_members_group_id_fkey"
            columns: ["group_id"]
            isOneToOne: false
            referencedRelation: "permission_groups"
            referencedColumns: ["id"]
          },
        ]
      }
      store_order_counters: {
        Row: {
          last_value: number
          store_id: string
        }
        Insert: {
          last_value?: number
          store_id: string
        }
        Update: {
          last_value?: number
          store_id?: string
        }
        Relationships: []
      }
      store_page_layouts: {
        Row: {
          created_at: string
          id: string
          is_published: boolean
          owner_id: string
          page_key: string
          puck_data: Json
          store_id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          is_published?: boolean
          owner_id: string
          page_key?: string
          puck_data?: Json
          store_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          is_published?: boolean
          owner_id?: string
          page_key?: string
          puck_data?: Json
          store_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "store_page_layouts_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      store_settings: {
        Row: {
          button_text: string
          confirmation_enabled: boolean
          confirmation_message: string
          created_at: string
          currency_code: string
          currency_name: string
          currency_symbol: string
          id: string
          owner_id: string | null
          store_id: string | null
          success_message: string
          theme_config: Json
          theme_custom_css: string | null
          theme_package_id: string | null
          theme_tokens: Json
          updated_at: string
        }
        Insert: {
          button_text?: string
          confirmation_enabled?: boolean
          confirmation_message?: string
          created_at?: string
          currency_code?: string
          currency_name?: string
          currency_symbol?: string
          id?: string
          owner_id?: string | null
          store_id?: string | null
          success_message?: string
          theme_config?: Json
          theme_custom_css?: string | null
          theme_package_id?: string | null
          theme_tokens?: Json
          updated_at?: string
        }
        Update: {
          button_text?: string
          confirmation_enabled?: boolean
          confirmation_message?: string
          created_at?: string
          currency_code?: string
          currency_name?: string
          currency_symbol?: string
          id?: string
          owner_id?: string | null
          store_id?: string | null
          success_message?: string
          theme_config?: Json
          theme_custom_css?: string | null
          theme_package_id?: string | null
          theme_tokens?: Json
          updated_at?: string
        }
        Relationships: []
      }
      store_sku_counters: {
        Row: {
          last_value: number
          store_id: string
        }
        Insert: {
          last_value?: number
          store_id: string
        }
        Update: {
          last_value?: number
          store_id?: string
        }
        Relationships: []
      }
      store_themes: {
        Row: {
          created_at: string
          custom_css: string | null
          custom_html: string | null
          description: string | null
          id: string
          is_template: boolean
          name: string
          owner_id: string
          puck_data: Json
          store_id: string | null
          thumbnail_url: string | null
          updated_at: string
        }
        Insert: {
          created_at?: string
          custom_css?: string | null
          custom_html?: string | null
          description?: string | null
          id?: string
          is_template?: boolean
          name: string
          owner_id: string
          puck_data?: Json
          store_id?: string | null
          thumbnail_url?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          custom_css?: string | null
          custom_html?: string | null
          description?: string | null
          id?: string
          is_template?: boolean
          name?: string
          owner_id?: string
          puck_data?: Json
          store_id?: string | null
          thumbnail_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      stores: {
        Row: {
          carrier_last_sync_at: string | null
          created_at: string
          id: string
          is_default: boolean
          name: string
          operating_countries: string[]
          owner_id: string
          push_enabled: boolean
          slug: string
          updated_at: string
        }
        Insert: {
          carrier_last_sync_at?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
          operating_countries?: string[]
          owner_id: string
          push_enabled?: boolean
          slug: string
          updated_at?: string
        }
        Update: {
          carrier_last_sync_at?: string | null
          created_at?: string
          id?: string
          is_default?: boolean
          name?: string
          operating_countries?: string[]
          owner_id?: string
          push_enabled?: boolean
          slug?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscription_plans: {
        Row: {
          created_at: string
          currency: string
          description: string | null
          features: Json
          id: string
          is_public: boolean
          max_orders_month: number
          max_products: number
          max_staff: number
          max_stores: number
          name: string
          price_monthly: number
          slug: string
          sort_order: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          currency?: string
          description?: string | null
          features?: Json
          id?: string
          is_public?: boolean
          max_orders_month?: number
          max_products?: number
          max_staff?: number
          max_stores?: number
          name: string
          price_monthly?: number
          slug: string
          sort_order?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          currency?: string
          description?: string | null
          features?: Json
          id?: string
          is_public?: boolean
          max_orders_month?: number
          max_products?: number
          max_staff?: number
          max_stores?: number
          name?: string
          price_monthly?: number
          slug?: string
          sort_order?: number
          updated_at?: string
        }
        Relationships: []
      }
      suppressed_emails: {
        Row: {
          created_at: string
          email: string
          id: string
          metadata: Json | null
          reason: string
        }
        Insert: {
          created_at?: string
          email: string
          id?: string
          metadata?: Json | null
          reason: string
        }
        Update: {
          created_at?: string
          email?: string
          id?: string
          metadata?: Json | null
          reason?: string
        }
        Relationships: []
      }
      thank_you_settings: {
        Row: {
          contact_message: string
          created_at: string
          id: string
          owner_id: string
          shipping_message: string
          show_contact_info: boolean
          show_order_details: boolean
          store_id: string | null
          subtitle: string
          title: string
          updated_at: string
        }
        Insert: {
          contact_message?: string
          created_at?: string
          id?: string
          owner_id: string
          shipping_message?: string
          show_contact_info?: boolean
          show_order_details?: boolean
          store_id?: string | null
          subtitle?: string
          title?: string
          updated_at?: string
        }
        Update: {
          contact_message?: string
          created_at?: string
          id?: string
          owner_id?: string
          shipping_message?: string
          show_contact_info?: boolean
          show_order_details?: boolean
          store_id?: string | null
          subtitle?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      turbo_product_exports: {
        Row: {
          account_key: string
          attempt_id: string
          code: string
          error_message: string | null
          payload: Json
          product_id: string
          remote_id: number | null
          started_at: string
          state: string
          store_id: string
          updated_at: string
          variant_key: string
        }
        Insert: {
          account_key: string
          attempt_id?: string
          code: string
          error_message?: string | null
          payload: Json
          product_id: string
          remote_id?: number | null
          started_at?: string
          state: string
          store_id: string
          updated_at?: string
          variant_key: string
        }
        Update: {
          account_key?: string
          attempt_id?: string
          code?: string
          error_message?: string | null
          payload?: Json
          product_id?: string
          remote_id?: number | null
          started_at?: string
          state?: string
          store_id?: string
          updated_at?: string
          variant_key?: string
        }
        Relationships: [
          {
            foreignKeyName: "turbo_product_exports_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "turbo_product_exports_store_id_fkey"
            columns: ["store_id"]
            isOneToOne: false
            referencedRelation: "stores"
            referencedColumns: ["id"]
          },
        ]
      }
      tutorial_videos: {
        Row: {
          created_at: string
          description: string
          id: string
          storage_path: string | null
          title: string
          video_url: string | null
        }
        Insert: {
          created_at?: string
          description?: string
          id?: string
          storage_path?: string | null
          title: string
          video_url?: string | null
        }
        Update: {
          created_at?: string
          description?: string
          id?: string
          storage_path?: string | null
          title?: string
          video_url?: string | null
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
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
      wallet_transactions: {
        Row: {
          amount: number
          created_at: string
          id: string
          notes: string | null
          reference_id: string | null
          type: string
          user_id: string
          wallet_id: string
        }
        Insert: {
          amount: number
          created_at?: string
          id?: string
          notes?: string | null
          reference_id?: string | null
          type: string
          user_id: string
          wallet_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          id?: string
          notes?: string | null
          reference_id?: string | null
          type?: string
          user_id?: string
          wallet_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallet_transactions_wallet_id_fkey"
            columns: ["wallet_id"]
            isOneToOne: false
            referencedRelation: "wallets"
            referencedColumns: ["id"]
          },
        ]
      }
      wallets: {
        Row: {
          balance: number
          created_at: string
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          balance?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          balance?: number
          created_at?: string
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      whatsapp_conversations: {
        Row: {
          created_at: string
          customer_name: string | null
          id: string
          last_message_at: string
          last_message_preview: string | null
          order_id: string | null
          owner_id: string
          phone: string
          unread_count: number
          updated_at: string
        }
        Insert: {
          created_at?: string
          customer_name?: string | null
          id?: string
          last_message_at?: string
          last_message_preview?: string | null
          order_id?: string | null
          owner_id: string
          phone: string
          unread_count?: number
          updated_at?: string
        }
        Update: {
          created_at?: string
          customer_name?: string | null
          id?: string
          last_message_at?: string
          last_message_preview?: string | null
          order_id?: string | null
          owner_id?: string
          phone?: string
          unread_count?: number
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_messages: {
        Row: {
          content: string | null
          conversation_id: string
          created_at: string
          direction: string
          error: string | null
          green_message_id: string | null
          id: string
          media_filename: string | null
          media_mime: string | null
          media_url: string | null
          message_type: string
          order_id: string | null
          owner_id: string
          raw: Json | null
          status: string
        }
        Insert: {
          content?: string | null
          conversation_id: string
          created_at?: string
          direction: string
          error?: string | null
          green_message_id?: string | null
          id?: string
          media_filename?: string | null
          media_mime?: string | null
          media_url?: string | null
          message_type?: string
          order_id?: string | null
          owner_id: string
          raw?: Json | null
          status?: string
        }
        Update: {
          content?: string | null
          conversation_id?: string
          created_at?: string
          direction?: string
          error?: string | null
          green_message_id?: string | null
          id?: string
          media_filename?: string | null
          media_mime?: string | null
          media_url?: string | null
          message_type?: string
          order_id?: string | null
          owner_id?: string
          raw?: Json | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_settings: {
        Row: {
          ai_auto_reply_enabled: boolean
          auto_confirm_enabled: boolean
          confirm_template: string
          created_at: string
          enabled: boolean
          id: string
          mazbot_api_key: string
          mazbot_base_url: string
          mazbot_email: string
          mazbot_jwt_expires_at: string | null
          mazbot_jwt_token: string | null
          mazbot_last_polled_at: string | null
          mazbot_password: string
          mazbot_template_id: string
          mazbot_template_vars: string | null
          mazbot_use_template: boolean
          owner_id: string
          provider: string
          reminder_max: number
          reminder_minutes: number
          store_id: string | null
          updated_at: string
          wati_access_token: string
          wati_api_endpoint: string
          wati_broadcast_name: string
          wati_template_name: string
          wati_use_template: boolean
          welcome_template: string
          whatchimp_api_key: string
          whatchimp_api_url: string
          whatchimp_conversation_endpoint: string
          whatchimp_phone_number_id: string
          whatchimp_send_endpoint: string
          whatchimp_template_buttons: string | null
          whatchimp_template_endpoint: string
          whatchimp_template_id: string | null
          whatchimp_template_language: string
          whatchimp_template_name: string
          whatchimp_use_template: boolean
        }
        Insert: {
          ai_auto_reply_enabled?: boolean
          auto_confirm_enabled?: boolean
          confirm_template?: string
          created_at?: string
          enabled?: boolean
          id?: string
          mazbot_api_key?: string
          mazbot_base_url?: string
          mazbot_email?: string
          mazbot_jwt_expires_at?: string | null
          mazbot_jwt_token?: string | null
          mazbot_last_polled_at?: string | null
          mazbot_password?: string
          mazbot_template_id?: string
          mazbot_template_vars?: string | null
          mazbot_use_template?: boolean
          owner_id: string
          provider?: string
          reminder_max?: number
          reminder_minutes?: number
          store_id?: string | null
          updated_at?: string
          wati_access_token?: string
          wati_api_endpoint?: string
          wati_broadcast_name?: string
          wati_template_name?: string
          wati_use_template?: boolean
          welcome_template?: string
          whatchimp_api_key?: string
          whatchimp_api_url?: string
          whatchimp_conversation_endpoint?: string
          whatchimp_phone_number_id?: string
          whatchimp_send_endpoint?: string
          whatchimp_template_buttons?: string | null
          whatchimp_template_endpoint?: string
          whatchimp_template_id?: string | null
          whatchimp_template_language?: string
          whatchimp_template_name?: string
          whatchimp_use_template?: boolean
        }
        Update: {
          ai_auto_reply_enabled?: boolean
          auto_confirm_enabled?: boolean
          confirm_template?: string
          created_at?: string
          enabled?: boolean
          id?: string
          mazbot_api_key?: string
          mazbot_base_url?: string
          mazbot_email?: string
          mazbot_jwt_expires_at?: string | null
          mazbot_jwt_token?: string | null
          mazbot_last_polled_at?: string | null
          mazbot_password?: string
          mazbot_template_id?: string
          mazbot_template_vars?: string | null
          mazbot_use_template?: boolean
          owner_id?: string
          provider?: string
          reminder_max?: number
          reminder_minutes?: number
          store_id?: string | null
          updated_at?: string
          wati_access_token?: string
          wati_api_endpoint?: string
          wati_broadcast_name?: string
          wati_template_name?: string
          wati_use_template?: boolean
          welcome_template?: string
          whatchimp_api_key?: string
          whatchimp_api_url?: string
          whatchimp_conversation_endpoint?: string
          whatchimp_phone_number_id?: string
          whatchimp_send_endpoint?: string
          whatchimp_template_buttons?: string | null
          whatchimp_template_endpoint?: string
          whatchimp_template_id?: string | null
          whatchimp_template_language?: string
          whatchimp_template_name?: string
          whatchimp_use_template?: boolean
        }
        Relationships: []
      }
      whatsapp_shares: {
        Row: {
          created_at: string
          id: string
          owner_email: string | null
          owner_id: string
          recipient_active: boolean
          shared_with_email: string | null
          shared_with_user_id: string
          status: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          id?: string
          owner_email?: string | null
          owner_id: string
          recipient_active?: boolean
          shared_with_email?: string | null
          shared_with_user_id: string
          status?: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          owner_email?: string | null
          owner_id?: string
          recipient_active?: boolean
          shared_with_email?: string | null
          shared_with_user_id?: string
          status?: string
          updated_at?: string
        }
        Relationships: []
      }
      whatsapp_token_stores: {
        Row: {
          created_at: string
          id: string
          store_id: string
          token_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          store_id: string
          token_id: string
        }
        Update: {
          created_at?: string
          id?: string
          store_id?: string
          token_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "whatsapp_token_stores_token_id_fkey"
            columns: ["token_id"]
            isOneToOne: false
            referencedRelation: "whatsapp_webhook_tokens"
            referencedColumns: ["id"]
          },
        ]
      }
      whatsapp_webhook_tokens: {
        Row: {
          created_at: string
          id: string
          label: string | null
          last_used_at: string | null
          owner_id: string
          provider: string
          token: string
        }
        Insert: {
          created_at?: string
          id?: string
          label?: string | null
          last_used_at?: string | null
          owner_id: string
          provider?: string
          token: string
        }
        Update: {
          created_at?: string
          id?: string
          label?: string | null
          last_used_at?: string | null
          owner_id?: string
          provider?: string
          token?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      _carrier_label_alias: { Args: { _label: string }; Returns: string }
      _merged_carrier_mappings: {
        Args: { _owner_id: string; _store_id: string }
        Returns: {
          category: string
          custom_label: string
          status_code: string
        }[]
      }
      _order_carrier_category: {
        Args: {
          _carrier_status: string
          _carrier_status_raw: Json
          _order_status: string
          _owner_id: string
          _store_id: string
        }
        Returns: string
      }
      _order_carrier_display_label: {
        Args: {
          _carrier_status: string
          _carrier_status_raw: Json
          _code_label: string
          _status_code: string
        }
        Returns: string
      }
      _order_extract_carrier_code: {
        Args: { _carrier_status: string; _carrier_status_raw: Json }
        Returns: string
      }
      accept_country_orders: {
        Args: { _order_ids: string[]; _store_id: string }
        Returns: number
      }
      admin_owner_counts: {
        Args: never
        Returns: {
          deleted_order_count: number
          order_count: number
          owner_id: string
          product_count: number
        }[]
      }
      admin_user_directory: {
        Args: {
          _email_status?: string
          _kind?: string
          _link?: string
          _page?: number
          _page_size?: number
          _search?: string
          _sort?: string
          _status?: string
        }
        Returns: Json
      }
      assign_courier_orders: {
        Args: { _courier_id: string; _order_ids: string[] }
        Returns: number
      }
      assign_courier_orders_with_shipping: {
        Args: {
          _courier_id: string
          _order_ids: string[]
          _shipping_mode: string
        }
        Returns: number
      }
      cash_flow_report: {
        Args: { _from: string; _store_id: string; _to: string }
        Returns: {
          count_movements: number
          movement_type: string
          total: number
        }[]
      }
      claim_carrier_sync_batch: {
        Args: { _job_id: string; _store_id: string }
        Returns: Json
      }
      claim_cod_network_dispatch: {
        Args: {
          _actor_id: string
          _expected_config_updated_at: string
          _expected_updated_at: string
          _order_id: string
          _payload: Json
          _resource_type: string
          _store_id: string
        }
        Returns: Json
      }
      claim_cod_network_order: {
        Args: {
          _actor_id: string
          _expected_config_updated_at: string
          _expected_updated_at: string
          _order_id: string
          _payload: Json
          _store_id: string
        }
        Returns: Json
      }
      claim_platform_registration_event: { Args: never; Returns: string }
      claim_turbo_product_export: {
        Args: {
          _account_key: string
          _code: string
          _payload: Json
          _product_id: string
          _revision: Json
          _store_id: string
          _variant_key: string
        }
        Returns: Json
      }
      commit_checkout_offer: {
        Args: {
          _fingerprint: string
          _items: Json
          _offer_id: string
          _order_id: string
          _parent_request_id: string
          _request_id: string
          _waives_shipping: boolean
        }
        Returns: Json
      }
      commit_public_checkout: {
        Args: {
          _fingerprint: string
          _items: Json
          _order: Json
          _request_id: string
          _response: Json
        }
        Returns: Json
      }
      count_missed_orders_for_store: {
        Args: { _store_id: string }
        Returns: number
      }
      delete_email: {
        Args: { message_id: number; queue_name: string }
        Returns: boolean
      }
      enqueue_email: {
        Args: { payload: Json; queue_name: string }
        Returns: number
      }
      finish_carrier_sync_batch: {
        Args: {
          _codes: Json
          _errors: Json
          _failed: number
          _job_id: string
          _lease_id: string
          _skipped?: number
          _store_id: string
          _updated: number
        }
        Returns: Json
      }
      finish_cod_network_order: {
        Args: {
          _attempt_id: string
          _error?: string
          _order_id: string
          _reference?: string
          _remote_id?: string
          _state: string
        }
        Returns: boolean
      }
      finish_turbo_product_export: {
        Args: {
          _attempt_id: string
          _error?: string
          _product_id: string
          _remote?: Json
          _state: string
          _variant_key: string
        }
        Returns: boolean
      }
      generate_order_code: { Args: never; Returns: string }
      generate_order_code_for_store: {
        Args: { _store_id: string }
        Returns: string
      }
      generate_recharge_cards: {
        Args: { _count: number; _label?: string; _value: number }
        Returns: Json
      }
      get_courier_portal_orders: {
        Args: { _limit?: number; _offset?: number; _sub_status?: string }
        Returns: {
          address: string
          assigned_at: string
          batch_code: number
          city: string
          cod_amount: number
          customer_name: string
          order_code: string
          order_id: string
          phone: string
          product_name: string
          quantity: number
          state: string
          sub_status: string
        }[]
      }
      get_easyorders_enabled: { Args: never; Returns: boolean }
      get_effective_owner_id: { Args: { _uid: string }; Returns: string }
      get_merchant_plan: {
        Args: { _owner_id: string }
        Returns: {
          created_at: string
          currency: string
          description: string | null
          features: Json
          id: string
          is_public: boolean
          max_orders_month: number
          max_products: number
          max_staff: number
          max_stores: number
          name: string
          price_monthly: number
          slug: string
          sort_order: number
          updated_at: string
        }
        SetofOptions: {
          from: "*"
          to: "subscription_plans"
          isOneToOne: true
          isSetofReturn: false
        }
      }
      get_offer_stats_summary: {
        Args: { _store_id: string }
        Returns: {
          acceptance_rate: number
          accepts: number
          clicks: number
          offer_id: string
          rejects: number
          revenue: number
          views: number
        }[]
      }
      get_owner_product_costs: {
        Args: { _product_ids?: string[] }
        Returns: {
          id: string
          purchase_price: number
        }[]
      }
      get_owner_profile_safe: {
        Args: { _owner_id: string }
        Returns: {
          full_name: string
          id: string
          is_active: boolean
          subscription_ends_at: string
          subscription_starts_at: string
          user_id: string
          username: string
        }[]
      }
      get_owner_stock_policy: {
        Args: { _owner_id: string }
        Returns: {
          strict_stock_enabled: boolean
        }[]
      }
      get_pixel_settings_public: {
        Args: { _owner_id: string; _store_id?: string }
        Returns: {
          facebook_enabled: boolean
          facebook_pixel_id: string
          google_analytics_id: string
          google_enabled: boolean
          snapchat_enabled: boolean
          snapchat_pixel_id: string
          tiktok_enabled: boolean
          tiktok_pixel_id: string
        }[]
      }
      get_platform_signup_page: { Args: never; Returns: Json }
      get_public_active_offers: { Args: { _store_id: string }; Returns: Json }
      get_public_delivery_prices: {
        Args: { _store_id: string }
        Returns: {
          city_name: string
          price: number
          sort_order: number
        }[]
      }
      get_public_order_form_config: {
        Args: { _owner_id: string; _preset_id?: string; _store_id?: string }
        Returns: {
          button_text: string
          confirmation_enabled: boolean
          confirmation_message: string
          field_id: string
          field_key: string
          field_type: string
          label: string
          placeholder: string
          preset_id: string
          preset_name: string
          required: boolean
          success_message: string
        }[]
      }
      get_public_order_form_fields: {
        Args: { _owner_id: string; _store_id?: string }
        Returns: {
          field_key: string
          field_type: string
          id: string
          label: string
          placeholder: string
          required: boolean
        }[]
      }
      get_public_profile_by_username: {
        Args: { _username: string }
        Returns: {
          is_active: boolean
          user_id: string
        }[]
      }
      get_store_analytics: {
        Args: { _days?: number; _product_slug?: string; _store_id: string }
        Returns: Json
      }
      has_permission: { Args: { _key: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      has_store_access: { Args: { _store_id: string }; Returns: boolean }
      has_store_or_legacy: {
        Args: { _owner_id: string; _store_id: string }
        Returns: boolean
      }
      is_member_of: { Args: { _owner_id: string }; Returns: boolean }
      is_subscription_active: { Args: { _user_id: string }; Returns: boolean }
      list_carrier_mappings_for_store: {
        Args: { _owner_id?: string; _store_id: string }
        Returns: {
          category: string
          color: string
          custom_label: string
          sort_order: number
          status_code: string
        }[]
      }
      list_missed_orders_for_store: {
        Args: { _limit?: number; _offset?: number; _store_id: string }
        Returns: {
          address: string
          city: string
          created_at: string
          customer_name: string
          estimated_price: number
          governorate: string
          id: string
          landing_slug: string
          owner_id: string
          phone: string
          product_id: string
          product_name: string
          quantity: number
          reason: string
          store_id: string
        }[]
      }
      log_missed_order: {
        Args: {
          _address?: string
          _city?: string
          _customer_name?: string
          _estimated_price?: number
          _form_data?: Json
          _governorate?: string
          _landing_slug?: string
          _owner_id?: string
          _phone?: string
          _product_id: string
          _product_name?: string
          _quantity?: number
          _store_id?: string
        }
        Returns: string
      }
      merchant_usage: { Args: { _owner_id: string }; Returns: Json }
      move_to_dlq: {
        Args: {
          dlq_name: string
          message_id: number
          payload: Json
          source_queue: string
        }
        Returns: number
      }
      next_skus_for_store: {
        Args: { _count: number; _store_id: string }
        Returns: string[]
      }
      normalize_traffic_source: {
        Args: { _fbclid?: string; _source: string }
        Returns: string
      }
      offer_belongs_to_accessible_store: {
        Args: { _offer_id: string }
        Returns: boolean
      }
      offer_writable: { Args: { _offer_id: string }; Returns: boolean }
      order_status_dwell_report: {
        Args: { _from: string; _store_id: string; _to: string }
        Returns: {
          avg_hours: number
          max_hours: number
          to_status: string
          transition_count: number
        }[]
      }
      orders_confirmation_counts: {
        Args: { _store_id: string }
        Returns: {
          cnt: number
          confirmation_status: string
        }[]
      }
      orders_delivery_stats_summary: {
        Args: { _owner_id?: string; _product_name?: string; _store_id: string }
        Returns: Json
      }
      orders_page_counts: { Args: { _store_id: string }; Returns: Json }
      orders_shipped_carrier_counts:
        | {
            Args: { _store_id: string }
            Returns: {
              cnt: number
              label: string
            }[]
          }
        | {
            Args: { _owner_id?: string; _store_id: string }
            Returns: {
              cnt: number
              label: string
            }[]
          }
      orders_shipped_filtered_page: {
        Args: {
          _filter: string
          _limit?: number
          _offset?: number
          _product_name?: string
          _search?: string
          _store_id: string
        }
        Returns: Json
      }
      orders_status_counts: {
        Args: { _store_id: string }
        Returns: {
          cnt: number
          status: string
        }[]
      }
      plan_limit_exceeded: {
        Args: {
          _current: number
          _limit: number
          _metric: string
          _owner_id: string
        }
        Returns: boolean
      }
      process_courier_orders: {
        Args: {
          _action: string
          _courier_id: string
          _order_ids: string[]
          _safe_id?: string
        }
        Returns: Json
      }
      profit_loss_report: {
        Args: { _from: string; _store_id: string; _to: string }
        Returns: Json
      }
      read_email_batch: {
        Args: { batch_size: number; queue_name: string; vt: number }
        Returns: {
          message: Json
          msg_id: number
          read_ct: number
        }[]
      }
      record_checkout_stock: {
        Args: { _is_offer: boolean; _item_ids: string[]; _order_id: string }
        Returns: undefined
      }
      redeem_card: { Args: { _code: string }; Returns: Json }
      release_mazbot_lock: { Args: never; Returns: boolean }
      reserve_legacy_shipping_order: {
        Args: { _order_id: string }
        Returns: boolean
      }
      resolve_merchant_owner: { Args: { _uid: string }; Returns: string }
      rls_store_select: { Args: { _store_id: string }; Returns: boolean }
      rls_store_write: {
        Args: { _owner_id: string; _store_id: string }
        Returns: boolean
      }
      save_cod_network_settings: {
        Args: {
          _api_token?: string
          _country_code: string
          _currency_code: string
          _enabled: boolean
          _store_id: string
        }
        Returns: undefined
      }
      save_platform_signup_page: {
        Args: { _content: Json; _expected_revision: number; _publish: boolean }
        Returns: number
      }
      save_store_order_countries: {
        Args: { _countries: string[]; _store_id: string }
        Returns: number
      }
      seed_store_defaults: {
        Args: { _owner_id: string; _store_id: string }
        Returns: undefined
      }
      set_cod_network_lead_attempt: {
        Args: { _attempt_id: string; _order_id: string; _payload: Json }
        Returns: boolean
      }
      settle_orders_into_safe: {
        Args: {
          _amount: number
          _notes?: string
          _order_ids: string[]
          _safe_id: string
        }
        Returns: Json
      }
      start_carrier_sync: { Args: { _store_id: string }; Returns: Json }
      store_used_skus: { Args: { _store_id: string }; Returns: string[] }
      try_mazbot_lock: { Args: never; Returns: boolean }
      update_courier_sub_status: {
        Args: { _order_ids: string[]; _sub_status: string }
        Returns: number
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
