import { SupabaseTables, type MasjidNote, type PlatformScreen } from '@/types';
import supabase from '../index';

export async function getPlatformMasjidScreens(masjidId: string): Promise<PlatformScreen[]> {
  const { data, error } = await supabase.rpc('get_platform_masjid_screens', {
    p_masjid_id: masjidId,
  });
  if (error) throw error;
  return data ?? [];
}

/** Newest first. */
export async function getMasjidNotes(masjidId: string): Promise<MasjidNote[]> {
  const { data, error } = await supabase
    .from(SupabaseTables.MasjidNotes)
    .select('*')
    .eq('masjid_id', masjidId)
    .order('created_at', { ascending: false });
  if (error) throw error;
  return data ?? [];
}

export async function addMasjidNote(masjidId: string, note: string): Promise<void> {
  const { error } = await supabase.rpc('add_masjid_note', { p_masjid_id: masjidId, p_note: note });
  if (error) throw error;
}

/** Only the author can; the database leaves anyone else's note in place. */
export async function deleteMasjidNote(id: string): Promise<void> {
  const { error } = await supabase.from(SupabaseTables.MasjidNotes).delete().eq('id', id);
  if (error) throw error;
}
