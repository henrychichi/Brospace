
import { createClient } from '@supabase/supabase-js';

// Using the project URL and Publishable key provided by the user.
const supabaseUrl = 'https://jhdbcjqkstxtqggfbbjm.supabase.co';
const supabaseAnonKey = 'sb_publishable_LH5drSZXj7SAx2TV4BhS2g_o2TZCG-s'; 

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
