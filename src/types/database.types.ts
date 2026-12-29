export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  overture: {
    Tables: {
      bookings: {
        Row: {
          id: string;
          code: string;
          user_id: string;
          show_id: string;
          on_date: string;
          name: string;
          total: number;
          booked_at: string;
        };
        Insert: {
          id?: string;
          code?: string;
          user_id: string;
          show_id: string;
          on_date: string;
          name: string;
          total: number;
          booked_at?: string;
        };
        Update: {
          id?: string;
          code?: string;
          user_id?: string;
          show_id?: string;
          on_date?: string;
          name?: string;
          total?: number;
          booked_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'bookings_show_id_fkey';
            columns: ['show_id'];
            isOneToOne: false;
            referencedRelation: 'shows';
            referencedColumns: ['id'];
          },
        ];
      };
      holds: {
        Row: {
          show_id: string;
          on_date: string;
          seat: string;
          user_id: string;
          until: string;
        };
        Insert: {
          show_id: string;
          on_date: string;
          seat: string;
          user_id: string;
          until: string;
        };
        Update: {
          show_id?: string;
          on_date?: string;
          seat?: string;
          user_id?: string;
          until?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'holds_show_id_fkey';
            columns: ['show_id'];
            isOneToOne: false;
            referencedRelation: 'shows';
            referencedColumns: ['id'];
          },
        ];
      };
      seat_rows: {
        Row: {
          letter: string;
          seats: number;
          tier: 'front' | 'middle' | 'back' | 'balcony';
          place: number;
        };
        Insert: {
          letter: string;
          seats: number;
          tier: 'front' | 'middle' | 'back' | 'balcony';
          place: number;
        };
        Update: {
          letter?: string;
          seats?: number;
          tier?: 'front' | 'middle' | 'back' | 'balcony';
          place?: number;
        };
        Relationships: [];
      };
      shows: {
        Row: {
          id: string;
          slug: string;
          title_en: string;
          title_ar: string;
          players_en: string;
          players_ar: string;
          kind: 'chamber' | 'big' | 'solo' | 'family';
          weekday: number;
          starts_at: string;
          minutes: number;
          price: number;
          crowd: number;
          art: string;
          colours: string[];
          about_en: string;
          about_ar: string;
          programme: Json;
          place: number;
        };
        Insert: {
          id?: string;
          slug: string;
          title_en: string;
          title_ar: string;
          players_en: string;
          players_ar: string;
          kind: 'chamber' | 'big' | 'solo' | 'family';
          weekday: number;
          starts_at: string;
          minutes: number;
          price: number;
          crowd: number;
          art: string;
          colours: string[];
          about_en: string;
          about_ar: string;
          programme: Json;
          place: number;
        };
        Update: {
          id?: string;
          slug?: string;
          title_en?: string;
          title_ar?: string;
          players_en?: string;
          players_ar?: string;
          kind?: 'chamber' | 'big' | 'solo' | 'family';
          weekday?: number;
          starts_at?: string;
          minutes?: number;
          price?: number;
          crowd?: number;
          art?: string;
          colours?: string[];
          about_en?: string;
          about_ar?: string;
          programme?: Json;
          place?: number;
        };
        Relationships: [];
      };
      tickets: {
        Row: {
          booking_id: string;
          show_id: string;
          on_date: string;
          seat: string;
          price: number;
        };
        Insert: {
          booking_id: string;
          show_id: string;
          on_date: string;
          seat: string;
          price: number;
        };
        Update: {
          booking_id?: string;
          show_id?: string;
          on_date?: string;
          seat?: string;
          price?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'tickets_booking_id_fkey';
            columns: ['booking_id'];
            isOneToOne: false;
            referencedRelation: 'bookings';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      book_held: {
        Args: { name: string };
        Returns: string;
      };
      cancel_booking: {
        Args: { booking: string };
        Returns: boolean;
      };
      drop_holds: {
        Args: never;
        Returns: undefined;
      };
      hold_seats: {
        Args: { show: string; day: string; wanted: string[] };
        Returns: string;
      };
      taken_seats: {
        Args: { show: string; day: string };
        Returns: string[];
      };
    };
    Enums: Record<never, never>;
    CompositeTypes: Record<never, never>;
  };
};
