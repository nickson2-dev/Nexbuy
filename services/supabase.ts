import { createClient } from '@supabase/supabase-js';
import { CloudBackupSnapshot } from '../types';

const SUPABASE_URL = "https://awkkeiyxilyspyadlxom.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_k42QK7xAUVPFOvoYaWMtLg_1pdJN-Kj";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

/**
 * Best-effort secondary cloud backup mirror to Supabase.
 * Never throws or blocks primary Firebase operations if table/policies are absent.
 */
export const mirrorBackupToSupabase = async (snapshot: CloudBackupSnapshot): Promise<boolean> => {
  try {
    const { error } = await supabase
      .from('inventory_backups')
      .upsert({
        id: snapshot.id,
        created_at: snapshot.createdAt,
        created_by: snapshot.createdBy,
        note: snapshot.note,
        product_count: snapshot.productCount,
        total_stock_units: snapshot.totalStockUnits,
        payload: snapshot,
      });
    if (error) {
      // Silently ignore if table is not provisioned in Supabase
      return false;
    }
    return true;
  } catch {
    return false;
  }
};

export const fetchSupabaseBackups = async (): Promise<CloudBackupSnapshot[]> => {
  try {
    const { data, error } = await supabase
      .from('inventory_backups')
      .select('payload')
      .order('created_at', { ascending: false })
      .limit(20);
    if (error || !data) return [];
    return data.map((row: any) => row.payload as CloudBackupSnapshot).filter(Boolean);
  } catch {
    return [];
  }
};
