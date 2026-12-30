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
      assignments: {
        Row: {
          created_at: string
          curso: string
          dia: string
          horas: number
          id: string
          materia: string
          modulo: string
          owner_id: string
          teacher_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          curso: string
          dia: string
          horas?: number
          id?: string
          materia: string
          modulo: string
          owner_id: string
          teacher_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          curso?: string
          dia?: string
          horas?: number
          id?: string
          materia?: string
          modulo?: string
          owner_id?: string
          teacher_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "assignments_teacher_id_fkey"
            columns: ["teacher_id"]
            isOneToOne: false
            referencedRelation: "teachers"
            referencedColumns: ["id"]
          },
        ]
      }
      cursos: {
        Row: {
          created_at: string
          id: string
          nombre: string
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          nombre: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          nombre?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      modulos: {
        Row: {
          codigo: string
          created_at: string
          curso: string
          fin: string
          id: string
          inicio: string
          label: string
          orden: number
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          codigo: string
          created_at?: string
          curso: string
          fin: string
          id?: string
          inicio: string
          label: string
          orden?: number
          owner_id: string
          updated_at?: string
        }
        Update: {
          codigo?: string
          created_at?: string
          curso?: string
          fin?: string
          id?: string
          inicio?: string
          label?: string
          orden?: number
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          apellido: string | null
          created_at: string
          email: string | null
          id: string
          nombre: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apellido?: string | null
          created_at?: string
          email?: string | null
          id: string
          nombre?: string | null
          updated_at?: string
        }
        Update: {
          apellido?: string | null
          created_at?: string
          email?: string | null
          id?: string
          nombre?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      required_hours: {
        Row: {
          created_at: string
          curso: string
          horas: number
          id: string
          materia: string
          owner_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          curso: string
          horas?: number
          id?: string
          materia: string
          owner_id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          curso?: string
          horas?: number
          id?: string
          materia?: string
          owner_id?: string
          updated_at?: string
        }
        Relationships: []
      }
      students: {
        Row: {
          apellido: string
          created_at: string
          curso: string
          dni: string
          documentos: NonNullable<Json>
          domicilio: string
          email_responsable: string
          fecha_nacimiento: string
          id: string
          legajo: string
          nombre: string
          notas: string
          owner_id: string
          responsable: string
          salud: string
          telefono_responsable: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apellido: string
          created_at?: string
          curso?: string
          dni?: string
          documentos?: NonNullable<Json>
          domicilio?: string
          email_responsable?: string
          fecha_nacimiento?: string
          id?: string
          legajo?: string
          nombre: string
          notas?: string
          owner_id: string
          responsable?: string
          salud?: string
          telefono_responsable?: string
          updated_at?: string
        }
        Update: {
          apellido?: string
          created_at?: string
          curso?: string
          dni?: string
          documentos?: NonNullable<Json>
          domicilio?: string
          email_responsable?: string
          fecha_nacimiento?: string
          id?: string
          legajo?: string
          nombre?: string
          notas?: string
          owner_id?: string
          responsable?: string
          salud?: string
          telefono_responsable?: string
          updated_at?: string
        }
        Relationships: []
      }
      subscriptions: {
        Row: {
          created_at: string
          current_period_end: string | null
          id: string
          mp_preapproval_id: string | null
          status: Database["public"]["Enums"]["subscription_status"]
          trial_ends_at: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          current_period_end?: string | null
          id?: string
          mp_preapproval_id?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          trial_ends_at?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          current_period_end?: string | null
          id?: string
          mp_preapproval_id?: string | null
          status?: Database["public"]["Enums"]["subscription_status"]
          trial_ends_at?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      teachers: {
        Row: {
          apellido: string
          carga_externa: NonNullable<Json>
          created_at: string
          dni: string
          documentos: NonNullable<Json>
          domicilio: string | null
          email: string
          especialidad: string
          fecha_nacimiento: string
          horas_maximas: number
          id: string
          legajo: string
          nombre: string
          notas: string | null
          owner_id: string
          telefono: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          apellido: string
          carga_externa?: NonNullable<Json>
          created_at?: string
          dni?: string
          documentos?: NonNullable<Json>
          domicilio?: string | null
          email?: string
          especialidad?: string
          fecha_nacimiento?: string
          horas_maximas?: number
          id?: string
          legajo?: string
          nombre: string
          notas?: string | null
          owner_id: string
          telefono?: string
          updated_at?: string
        }
        Update: {
          apellido?: string
          carga_externa?: NonNullable<Json>
          created_at?: string
          dni?: string
          documentos?: NonNullable<Json>
          domicilio?: string | null
          email?: string
          especialidad?: string
          fecha_nacimiento?: string
          horas_maximas?: number
          id?: string
          legajo?: string
          nombre?: string
          notas?: string | null
          owner_id?: string
          telefono?: string
          updated_at?: string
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
      [_ in never]: never
    }
    Enums: {
      app_role: "admin" | "docente"
      subscription_status: "trialing" | "active" | "past_due" | "canceled"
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
      app_role: ["admin", "docente"],
      subscription_status: ["trialing", "active", "past_due", "canceled"],
    },
  },
} as const
