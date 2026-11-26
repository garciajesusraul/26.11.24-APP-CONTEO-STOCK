import { createClient, SupabaseClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseAnonKey) {
  // No lanzar aquí para no romper el build; se lanza al usarlo.
}

export const supabase: SupabaseClient = createClient(supabaseUrl!, supabaseAnonKey!);
