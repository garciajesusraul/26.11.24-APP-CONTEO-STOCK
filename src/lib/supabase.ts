import { createClient, SupabaseClient } from '@supabase/supabase-js';

// Claves directas. La publishable key es pública por diseño
// (se envía al navegador de todos modos). La protección real
// la hacen las políticas RLS de Supabase.
const supabaseUrl = 'https://uwsrekhbcpccutipuwiz.supabase.co';
const supabaseAnonKey = 'sb_publishable_g7X-YgQ5ft30MqJwM5MK8w_sIzwlsU2';

export const SUPABASE_URL = supabaseUrl;

export const supabase: SupabaseClient = createClient(supabaseUrl, supabaseAnonKey);