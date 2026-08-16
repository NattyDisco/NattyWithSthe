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
      announcements: {
        Row: {
          company_id: string
          content: string
          created_at: string
          id: string
          priority: string
          title: string
          user_id: string
        }
        Insert: {
          company_id: string
          content: string
          created_at?: string
          id?: string
          priority?: string
          title: string
          user_id: string
        }
        Update: {
          company_id?: string
          content?: string
          created_at?: string
          id?: string
          priority?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_announcements_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          branch_id: string | null
          check_in: string | null
          check_out: string | null
          company_id: string
          created_at: string
          date: string
          employee_id: string
          hours_worked: number | null
          id: string
          notes: string | null
          status: string
          user_id: string | null
        }
        Insert: {
          branch_id?: string | null
          check_in?: string | null
          check_out?: string | null
          company_id: string
          created_at?: string
          date: string
          employee_id: string
          hours_worked?: number | null
          id?: string
          notes?: string | null
          status?: string
          user_id?: string | null
        }
        Update: {
          branch_id?: string | null
          check_in?: string | null
          check_out?: string | null
          company_id?: string
          created_at?: string
          date?: string
          employee_id?: string
          hours_worked?: number | null
          id?: string
          notes?: string | null
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_attendance_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          company_id: string
          created_at: string
          entity: string
          entity_id: string | null
          id: string
          metadata: Json | null
          user_email: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          company_id: string
          created_at?: string
          entity: string
          entity_id?: string | null
          id?: string
          metadata?: Json | null
          user_email?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          company_id?: string
          created_at?: string
          entity?: string
          entity_id?: string | null
          id?: string
          metadata?: Json | null
          user_email?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_audit_logs_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      branches: {
        Row: {
          active: boolean
          address: string | null
          company_id: string
          created_at: string
          id: string
          name: string
          phone: string | null
        }
        Insert: {
          active?: boolean
          address?: string | null
          company_id: string
          created_at?: string
          id?: string
          name: string
          phone?: string | null
        }
        Update: {
          active?: boolean
          address?: string | null
          company_id?: string
          created_at?: string
          id?: string
          name?: string
          phone?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_branches_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      companies: {
        Row: {
          business_type: string | null
          city: string
          company_name: string
          country: string
          created_at: string
          currency: string
          currency_symbol: string
          email: string | null
          employee_count: number | null
          id: string
          industry: string | null
          license_status: string
          logo_url: string | null
          max_employees: number | null
          phone: string | null
          physical_address: string | null
          postal_address: string | null
          registration_number: string | null
          status: string
          storage_limit_mb: number | null
          subscription_expiry_date: string | null
          subscription_plan: string
          subscription_start_date: string | null
          subscription_status: string
          tax_number: string | null
          timezone: string
          trading_name: string | null
          updated_at: string
          website: string | null
        }
        Insert: {
          business_type?: string | null
          city?: string
          company_name: string
          country?: string
          created_at?: string
          currency?: string
          currency_symbol?: string
          email?: string | null
          employee_count?: number | null
          id?: string
          industry?: string | null
          license_status?: string
          logo_url?: string | null
          max_employees?: number | null
          phone?: string | null
          physical_address?: string | null
          postal_address?: string | null
          registration_number?: string | null
          status?: string
          storage_limit_mb?: number | null
          subscription_expiry_date?: string | null
          subscription_plan?: string
          subscription_start_date?: string | null
          subscription_status?: string
          tax_number?: string | null
          timezone?: string
          trading_name?: string | null
          updated_at?: string
          website?: string | null
        }
        Update: {
          business_type?: string | null
          city?: string
          company_name?: string
          country?: string
          created_at?: string
          currency?: string
          currency_symbol?: string
          email?: string | null
          employee_count?: number | null
          id?: string
          industry?: string | null
          license_status?: string
          logo_url?: string | null
          max_employees?: number | null
          phone?: string | null
          physical_address?: string | null
          postal_address?: string | null
          registration_number?: string | null
          status?: string
          storage_limit_mb?: number | null
          subscription_expiry_date?: string | null
          subscription_plan?: string
          subscription_start_date?: string | null
          subscription_status?: string
          tax_number?: string | null
          timezone?: string
          trading_name?: string | null
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      documents: {
        Row: {
          company_id: string
          created_at: string
          expiry_date: string
          file_url: string | null
          id: string
          name: string
          notes: string | null
          registered_date: string
          type: string
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          expiry_date: string
          file_url?: string | null
          id?: string
          name: string
          notes?: string | null
          registered_date: string
          type: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          expiry_date?: string
          file_url?: string | null
          id?: string
          name?: string
          notes?: string | null
          registered_date?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_documents_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      employees: {
        Row: {
          branch_id: string | null
          company_id: string
          created_at: string
          department: string
          email: string | null
          employee_id: string | null
          id: string
          join_date: string
          name: string
          phone: string
          photo_url: string | null
          position: string
          salary: number
          status: string
          user_id: string | null
        }
        Insert: {
          branch_id?: string | null
          company_id: string
          created_at?: string
          department: string
          email?: string | null
          employee_id?: string | null
          id?: string
          join_date: string
          name: string
          phone: string
          photo_url?: string | null
          position: string
          salary?: number
          status?: string
          user_id?: string | null
        }
        Update: {
          branch_id?: string | null
          company_id?: string
          created_at?: string
          department?: string
          email?: string | null
          employee_id?: string | null
          id?: string
          join_date?: string
          name?: string
          phone?: string
          photo_url?: string | null
          position?: string
          salary?: number
          status?: string
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "employees_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_employees_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_requests: {
        Row: {
          company_id: string
          created_at: string
          employee_id: string
          employee_name: string
          end_date: string
          id: string
          reason: string | null
          start_date: string
          status: string
          type: string
          user_id: string | null
          working_days: number | null
          calendar_days: number | null
          department: string | null
          reviewed_by: string | null
          reviewed_at: string | null
          comment: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          employee_id: string
          employee_name: string
          end_date: string
          id?: string
          reason?: string | null
          start_date: string
          status?: string
          type: string
          user_id?: string | null
          working_days?: number | null
          calendar_days?: number | null
          department?: string | null
          reviewed_by?: string | null
          reviewed_at?: string | null
          comment?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          employee_id?: string
          employee_name?: string
          end_date?: string
          id?: string
          reason?: string | null
          start_date?: string
          status?: string
          type?: string
          user_id?: string | null
          working_days?: number | null
          calendar_days?: number | null
          department?: string | null
          reviewed_by?: string | null
          reviewed_at?: string | null
          comment?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_leave_requests_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "leave_requests_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
      products: {
        Row: {
          branch_id: string | null
          category: string
          company_id: string
          created_at: string
          expiry_date: string | null
          id: string
          manufacturing_date: string | null
          name: string
          price: number
          sku: string
          stock: number
          user_id: string
        }
        Insert: {
          branch_id?: string | null
          category?: string
          company_id: string
          created_at?: string
          expiry_date?: string | null
          id?: string
          manufacturing_date?: string | null
          name: string
          price?: number
          sku?: string
          stock?: number
          user_id: string
        }
        Update: {
          branch_id?: string | null
          category?: string
          company_id?: string
          created_at?: string
          expiry_date?: string | null
          id?: string
          manufacturing_date?: string | null
          name?: string
          price?: number
          sku?: string
          stock?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_products_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "products_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_url: string | null
          company_id: string
          created_at: string
          display_name: string | null
          email: string | null
          id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          avatar_url?: string | null
          company_id: string
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          company_id?: string
          created_at?: string
          display_name?: string | null
          email?: string | null
          id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_profiles_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      sale_items: {
        Row: {
          company_id: string
          discount: number
          id: string
          product_id: string | null
          product_name: string
          quantity: number
          sale_id: string
          total: number
          unit_price: number
        }
        Insert: {
          company_id: string
          discount?: number
          id?: string
          product_id?: string | null
          product_name: string
          quantity?: number
          sale_id: string
          total?: number
          unit_price?: number
        }
        Update: {
          company_id?: string
          discount?: number
          id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          sale_id?: string
          total?: number
          unit_price?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_sale_items_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_product_id_fkey"
            columns: ["product_id"]
            isOneToOne: false
            referencedRelation: "products"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sale_items_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
        ]
      }
      sales: {
        Row: {
          branch_id: string | null
          company_id: string
          created_at: string
          discount_total: number
          id: string
          notes: string | null
          payment_method: string
          points_earned: number
          sale_date: string
          sale_number: string
          subtotal: number
          tax: number
          total: number
          user_id: string
          vip_customer_id: string | null
        }
        Insert: {
          branch_id?: string | null
          company_id: string
          created_at?: string
          discount_total?: number
          id?: string
          notes?: string | null
          payment_method?: string
          points_earned?: number
          sale_date?: string
          sale_number?: string
          subtotal?: number
          tax?: number
          total?: number
          user_id: string
          vip_customer_id?: string | null
        }
        Update: {
          branch_id?: string | null
          company_id?: string
          created_at?: string
          discount_total?: number
          id?: string
          notes?: string | null
          payment_method?: string
          points_earned?: number
          sale_date?: string
          sale_number?: string
          subtotal?: number
          tax?: number
          total?: number
          user_id?: string
          vip_customer_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_sales_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_branch_id_fkey"
            columns: ["branch_id"]
            isOneToOne: false
            referencedRelation: "branches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "sales_vip_customer_id_fkey"
            columns: ["vip_customer_id"]
            isOneToOne: false
            referencedRelation: "vip_customers"
            referencedColumns: ["id"]
          },
        ]
      }
      tasks: {
        Row: {
          assigned_to: string | null
          category: string
          company_id: string
          completed: boolean
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          priority: string
          title: string
          user_id: string
        }
        Insert: {
          assigned_to?: string | null
          category?: string
          company_id: string
          completed?: boolean
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          title: string
          user_id: string
        }
        Update: {
          assigned_to?: string | null
          category?: string
          company_id?: string
          completed?: boolean
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          priority?: string
          title?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_tasks_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_requests: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          assigned_role: string | null
          company_id: string
          created_at: string
          description: string | null
          due_date: string | null
          id: string
          metadata: Json | null
          priority: string
          request_type: string
          requested_by_employee_id: string | null
          requested_by_name: string | null
          status: string
          target_department: string | null
          template_id: string | null
          title: string
          updated_at: string
          user_id: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          assigned_role?: string | null
          company_id: string
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          metadata?: Json | null
          priority?: string
          request_type?: string
          requested_by_employee_id?: string | null
          requested_by_name?: string | null
          status?: string
          target_department?: string | null
          template_id?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          assigned_role?: string | null
          company_id?: string
          created_at?: string
          description?: string | null
          due_date?: string | null
          id?: string
          metadata?: Json | null
          priority?: string
          request_type?: string
          requested_by_employee_id?: string | null
          requested_by_name?: string | null
          status?: string
          target_department?: string | null
          template_id?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_workflow_requests_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "workflow_requests_template_id_fkey"
            columns: ["template_id"]
            isOneToOne: false
            referencedRelation: "workflow_templates"
            referencedColumns: ["id"]
          },
        ]
      }
      workflow_templates: {
        Row: {
          approver_role: string
          company_id: string
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          name: string
          request_category: string
          sla_days: number
          updated_at: string
          user_id: string
        }
        Insert: {
          approver_role?: string
          company_id: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name: string
          request_category?: string
          sla_days?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          approver_role?: string
          company_id?: string
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          name?: string
          request_category?: string
          sla_days?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_workflow_templates_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_types: {
        Row: {
          approval_levels: number
          carry_forward_enabled: boolean
          carry_forward_expiry_months: number
          carry_forward_max_days: number
          code: string
          color: string
          company_id: string
          created_at: string
          description: string | null
          display_order: number
          icon: string
          status: string
          is_paid: boolean
          is_statutory: boolean
          max_consecutive_days: number | null
          metadata: Json | null
          min_notice_days: number
          name: string
          requires_approval: boolean
          requires_document: boolean
          updated_at: string
        }
        Insert: {
          approval_levels?: number
          carry_forward_enabled?: boolean
          carry_forward_expiry_months?: number
          carry_forward_max_days?: number
          code: string
          color?: string
          company_id?: string
          created_at?: string
          description?: string | null
          display_order?: number
          icon?: string
          status?: string
          is_paid?: boolean
          is_statutory?: boolean
          max_consecutive_days?: number | null
          metadata?: Json | null
          min_notice_days?: number
          name: string
          requires_approval?: boolean
          requires_document?: boolean
          updated_at?: string
        }
        Update: {
          approval_levels?: number
          carry_forward_enabled?: boolean
          carry_forward_expiry_months?: number
          carry_forward_max_days?: number
          code?: string
          color?: string
          company_id?: string
          created_at?: string
          description?: string | null
          display_order?: number
          icon?: string
          status?: string
          is_paid?: boolean
          is_statutory?: boolean
          max_consecutive_days?: number | null
          metadata?: Json | null
          min_notice_days?: number
          name?: string
          requires_approval?: boolean
          requires_document?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_leave_types_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_policies: {
        Row: {
          accrual_amount: number
          accrual_cap: number | null
          accrual_frequency: string
          accrual_method: string
          carry_forward_enabled: boolean
          carry_forward_expiry_months: number
          carry_forward_max_days: number
          certificate_after_days: number
          company_id: string
          country: string
          created_at: string
          effective_from: string
          effective_to: string | null
          employee_category: string
          entitlement_days: number
          entitlement_unit: string
          expiry_after_months: number | null
          id: string
          is_active: boolean
          leave_type_id: string
          max_consecutive_days: number | null
          metadata: Json | null
          min_notice_days: number
          min_service_months: number
          paid_percentage: number
          probation_period_months: number
          region: string | null
          requires_medical_certificate: boolean
          updated_at: string
        }
        Insert: {
          accrual_amount?: number
          accrual_cap?: number | null
          accrual_frequency?: string
          accrual_method?: string
          carry_forward_enabled?: boolean
          carry_forward_expiry_months?: number
          carry_forward_max_days?: number
          certificate_after_days?: number
          company_id: string
          country?: string
          created_at?: string
          effective_from?: string
          effective_to?: string | null
          employee_category?: string
          entitlement_days?: number
          entitlement_unit?: string
          expiry_after_months?: number | null
          id?: string
          is_active?: boolean
          leave_type_id: string
          max_consecutive_days?: number | null
          metadata?: Json | null
          min_notice_days?: number
          min_service_months?: number
          paid_percentage?: number
          probation_period_months?: number
          region?: string | null
          requires_medical_certificate?: boolean
          updated_at?: string
        }
        Update: {
          accrual_amount?: number
          accrual_cap?: number | null
          accrual_frequency?: string
          accrual_method?: string
          carry_forward_enabled?: boolean
          carry_forward_expiry_months?: number
          carry_forward_max_days?: number
          certificate_after_days?: number
          company_id?: string
          country?: string
          created_at?: string
          effective_from?: string
          effective_to?: string | null
          employee_category?: string
          entitlement_days?: number
          entitlement_unit?: string
          expiry_after_months?: number | null
          id?: string
          is_active?: boolean
          leave_type_id?: string
          max_consecutive_days?: number | null
          metadata?: Json | null
          min_notice_days?: number
          min_service_months?: number
          paid_percentage?: number
          probation_period_months?: number
          region?: string | null
          requires_medical_certificate?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_leave_policies_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_leave_policies_leave_type"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
        ]
      }
      employee_leave_balances: {
        Row: {
          accrued_days: number | null
          adjusted_days: number
          carried_forward_days: number
          company_id: string
          created_at: string
          current_balance: number
          employee_id: string
          entitlement_days: number
          expiry_date: string | null
          is_active: boolean
          leave_type_id: string
          metadata: Json | null
          next_accrual_date: string | null
          policy_id: string | null
          reset_date: string | null
          updated_at: string
          used_days: number
        }
        Insert: {
          accrued_days?: number | null
          adjusted_days?: number
          carried_forward_days?: number
          company_id: string
          created_at?: string
          current_balance?: number
          employee_id: string
          entitlement_days?: number
          expiry_date?: string | null
          is_active?: boolean
          leave_type_id: string
          metadata?: Json | null
          next_accrual_date?: string | null
          policy_id?: string | null
          reset_date?: string | null
          updated_at?: string
          used_days?: number
        }
        Update: {
          accrued_days?: number | null
          adjusted_days?: number
          carried_forward_days?: number
          company_id?: string
          created_at?: string
          current_balance?: number
          employee_id?: string
          entitlement_days?: number
          expiry_date?: string | null
          is_active?: boolean
          leave_type_id?: string
          metadata?: Json | null
          next_accrual_date?: string | null
          policy_id?: string | null
          reset_date?: string | null
          updated_at?: string
          used_days?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_employee_leave_balances_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_employee_leave_balances_employee"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_employee_leave_balances_leave_type"
            columns: ["leave_type_id"]
            isOneToOne: false
            referencedRelation: "leave_types"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_employee_leave_balances_policy"
            columns: ["policy_id"]
            isOneToOne: false
            referencedRelation: "leave_policies"
            referencedColumns: ["id"]
          },
        ]
      }
      public_holidays: {
        Row: {
          company_id: string
          country: string
          created_at: string
          holiday_date: string
          description: string | null
          holiday_name: string
          holiday_type: string
          id: string
          is_active: boolean
          is_recurring: boolean
          is_working_day: boolean
          region: string | null
          updated_at: string
          year: number
        }
        Insert: {
          company_id: string
          country?: string
          created_at?: string
          holiday_date: string
          description?: string | null
          holiday_name: string
          holiday_type?: string
          id?: string
          is_active?: boolean
          is_recurring?: boolean
          is_working_day?: boolean
          region?: string | null
          updated_at?: string
          year?: number
        }
        Update: {
          company_id?: string
          country?: string
          created_at?: string
          holiday_date?: string
          description?: string | null
          holiday_name?: string
          holiday_type?: string
          id?: string
          is_active?: boolean
          is_recurring?: boolean
          is_working_day?: boolean
          region?: string | null
          updated_at?: string
          year?: number
        }
        Relationships: [
          {
            foreignKeyName: "fk_public_holidays_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_approvals: {
        Row: {
          action: string
          approved_at: string | null
          approver_id: string | null
          approver_name: string
          approver_role: string
          company_id: string
          comments: string | null
          created_at: string
          id: string
          leave_request_id: string
          level: number
          updated_at: string
        }
        Insert: {
          action?: string
          approved_at?: string | null
          approver_id?: string | null
          approver_name?: string
          approver_role?: string
          company_id: string
          comments?: string | null
          created_at?: string
          id?: string
          leave_request_id: string
          level?: number
          updated_at?: string
        }
        Update: {
          action?: string
          approved_at?: string | null
          approver_id?: string | null
          approver_name?: string
          approver_role?: string
          company_id?: string
          comments?: string | null
          created_at?: string
          id?: string
          leave_request_id?: string
          level?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_leave_approvals_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_leave_approvals_request"
            columns: ["leave_request_id"]
            isOneToOne: false
            referencedRelation: "leave_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_documents: {
        Row: {
          company_id: string
          created_at: string
          document_type: string
          file_name: string
          file_size: number | null
          file_url: string
          id: string
          is_verified: boolean
          leave_request_id: string
          mime_type: string | null
          notes: string | null
          updated_at: string
          verified_at: string | null
          verified_by: string | null
        }
        Insert: {
          company_id: string
          created_at?: string
          document_type: string
          file_name: string
          file_size?: number | null
          file_url: string
          id?: string
          is_verified?: boolean
          leave_request_id: string
          mime_type?: string | null
          notes?: string | null
          updated_at?: string
          verified_by?: string | null
        }
        Update: {
          company_id?: string
          created_at?: string
          document_type?: string
          file_name?: string
          file_size?: number | null
          file_url?: string
          id?: string
          is_verified?: boolean
          leave_request_id?: string
          mime_type?: string | null
          notes?: string | null
          updated_at?: string
          verified_at?: string | null
          verified_by?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_leave_documents_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fk_leave_documents_request"
            columns: ["leave_request_id"]
            isOneToOne: false
            referencedRelation: "leave_requests"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_settings: {
        Row: {
          allow_employee_cancel: boolean
          auto_approve_threshold_days: number
          balance_check_required: boolean
          cancel_before_start_days: number
          carry_forward_enabled: boolean
          carry_forward_max_months: number
          company_id: string
          country: string
          created_at: string
          email_from_address: string | null
          email_from_name: string | null
          is_active: boolean
          leave_year_start_day: number
          leave_year_start_month: number
          metadata: Json | null
          negative_balance_allowed: boolean
          probation_period_months: number
          require_hr_approval: boolean
          require_manager_approval: boolean
          send_email_notifications: boolean
          timezone: string
          updated_at: string
          weekend_days: number[]
          working_days_per_week: number
        }
        Insert: {
          allow_employee_cancel?: boolean
          auto_approve_threshold_days?: number
          balance_check_required?: boolean
          cancel_before_start_days?: number
          carry_forward_enabled?: boolean
          carry_forward_max_months?: number
          company_id: string
          country?: string
          created_at?: string
          email_from_address?: string | null
          email_from_name?: string | null
          is_active?: boolean
          leave_year_start_day?: number
          leave_year_start_month?: number
          metadata?: Json | null
          negative_balance_allowed?: boolean
          probation_period_months?: number
          require_hr_approval?: boolean
          require_manager_approval?: boolean
          send_email_notifications?: boolean
          timezone?: string
          updated_at?: string
          working_days_per_week?: number
          weekend_days?: number[]
        }
        Update: {
          allow_employee_cancel?: boolean
          auto_approve_threshold_days?: number
          balance_check_required?: boolean
          cancel_before_start_days?: number
          carry_forward_enabled?: boolean
          carry_forward_max_months?: number
          company_id?: string
          country?: string
          created_at?: string
          email_from_address?: string | null
          email_from_name?: string | null
          is_active?: boolean
          leave_year_start_day?: number
          leave_year_start_month?: number
          metadata?: Json | null
          negative_balance_allowed?: boolean
          probation_period_months?: number
          require_hr_approval?: boolean
          require_manager_approval?: boolean
          send_email_notifications?: boolean
          timezone?: string
          updated_at?: string
          working_days_per_week?: number
          weekend_days?: number[]
        }
        Relationships: [
          {
            foreignKeyName: "fk_leave_settings_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      leave_audit_logs: {
        Row: {
          action: string
          company_id: string
          created_at: string
          employee_id: string | null
          id: string
          ip_address: string | null
          leave_request_id: string | null
          new_value: Json | null
          old_value: Json | null
          user_agent: string | null
          user_id: string | null
        }
        Insert: {
          action: string
          company_id: string
          created_at?: string
          employee_id?: string | null
          id?: string
          ip_address?: string | null
          leave_request_id?: string | null
          new_value?: Json | null
          old_value?: Json | null
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          company_id?: string
          created_at?: string
          employee_id?: string | null
          id?: string
          ip_address?: string | null
          leave_request_id?: string | null
          new_value?: Json | null
          old_value?: Json | null
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_leave_audit_logs_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          channel: string
          company_id: string
          created_at: string
          data: Json | null
          id: string
          is_read: boolean
          message: string
          read_at: string | null
          sent_at: string
          title: string
          type: string
          user_id: string
        }
        Insert: {
          channel?: string
          company_id: string
          created_at?: string
          data?: Json | null
          id?: string
          is_read?: boolean
          message: string
          read_at?: string | null
          sent_at?: string
          title: string
          type: string
          user_id: string
        }
        Update: {
          channel?: string
          company_id?: string
          created_at?: string
          data?: Json | null
          id?: string
          is_read?: boolean
          message?: string
          read_at?: string | null
          sent_at?: string
          title?: string
          type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_notifications_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      notification_preferences: {
        Row: {
          balance_expiring: boolean
          company_id: string
          created_at: string
          email_enabled: boolean
          id: string
          in_app_enabled: boolean
          leave_approved: boolean
          leave_cancelled: boolean
          leave_rejected: boolean
          leave_submitted: boolean
          policy_updated: boolean
          sms_enabled: boolean
          updated_at: string
          user_id: string
          whatsapp_enabled: boolean
        }
        Insert: {
          balance_expiring?: boolean
          company_id: string
          created_at?: string
          email_enabled?: boolean
          id?: string
          in_app_enabled?: boolean
          leave_approved?: boolean
          leave_cancelled?: boolean
          leave_rejected?: boolean
          leave_submitted?: boolean
          policy_updated?: boolean
          sms_enabled?: boolean
          updated_at?: string
          user_id: string
          whatsapp_enabled?: boolean
        }
        Update: {
          balance_expiring?: boolean
          company_id?: string
          created_at?: string
          email_enabled?: boolean
          id?: string
          in_app_enabled?: boolean
          leave_approved?: boolean
          leave_cancelled?: boolean
          leave_rejected?: boolean
          leave_submitted?: boolean
          policy_updated?: boolean
          sms_enabled?: boolean
          updated_at?: string
          user_id?: string
          whatsapp_enabled?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "fk_notification_preferences_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          company_id: string
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_user_roles_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      vip_customers: {
        Row: {
          company_id: string
          created_at: string
          email: string | null
          id: string
          name: string
          notes: string | null
          phone: string
          points: number
          total_spent: number
          updated_at: string
          user_id: string
        }
        Insert: {
          company_id: string
          created_at?: string
          email?: string | null
          id?: string
          name: string
          notes?: string | null
          phone: string
          points?: number
          total_spent?: number
          updated_at?: string
          user_id: string
        }
        Update: {
          company_id?: string
          created_at?: string
          email?: string | null
          id?: string
          name?: string
          notes?: string | null
          phone?: string
          points?: number
          total_spent?: number
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_vip_customers_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
        ]
      }
      vip_transactions: {
        Row: {
          amount: number
          company_id: string
          created_at: string
          id: string
          points_change: number
          sale_id: string | null
          type: string
          user_id: string
          vip_customer_id: string
        }
        Insert: {
          amount?: number
          company_id: string
          created_at?: string
          id?: string
          points_change: number
          sale_id?: string | null
          type?: string
          user_id: string
          vip_customer_id: string
        }
        Update: {
          amount?: number
          company_id?: string
          created_at?: string
          id?: string
          points_change?: number
          sale_id?: string | null
          type?: string
          user_id?: string
          vip_customer_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fk_vip_transactions_company"
            columns: ["company_id"]
            isOneToOne: false
            referencedRelation: "companies"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vip_transactions_sale_id_fkey"
            columns: ["sale_id"]
            isOneToOne: false
            referencedRelation: "sales"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "vip_transactions_vip_customer_id_fkey"
            columns: ["vip_customer_id"]
            isOneToOne: false
            referencedRelation: "vip_customers"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      attendance_summary: {
        Row: {
          days_absent: number | null
          days_half_day: number | null
          days_holiday: number | null
          days_leave: number | null
          days_present: number | null
          employee_id: string | null
          employee_name: string | null
          first_record: string | null
          last_record: string | null
          total_records: number | null
          user_id: string | null
        }
        Relationships: [
          {
            foreignKeyName: "attendance_employee_id_fkey"
            columns: ["employee_id"]
            isOneToOne: false
            referencedRelation: "employees"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      get_attendance_report: {
        Args: {
          p_employee_id: string
          p_end_date: string
          p_start_date: string
          p_user_id: string
        }
        Returns: {
          days_absent: number
          days_half_day: number
          days_holiday: number
          days_leave: number
          days_present: number
          total_records: number
        }[]
      }
      get_current_company_id: { Args: never; Returns: string }
      get_expiring_documents: {
        Args: { days_ahead?: number }
        Returns: {
          expiry_date: string
          id: string
          name: string
          type: string
          user_id: string
        }[]
      }
      has_admin: { Args: never; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: { _user_id: string }; Returns: boolean }
      is_global_owner: { Args: never; Returns: boolean }
      register_company: {
        Args: {
          p_admin_email: string
          p_admin_job_title?: string
          p_admin_name: string
          p_admin_password: string
          p_admin_phone: string
          p_city?: string
          p_company_name: string
          p_country?: string
          p_currency?: string
          p_max_employees?: number
          p_registration_number: string
          p_subscription_plan?: string
          p_timezone?: string
        }
        Returns: string
      }
    }
    Enums: {
      app_role: "super_admin" | "admin" | "manager" | "employee"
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
      app_role: ["super_admin", "admin", "manager", "employee"],
    },
  },
} as const
