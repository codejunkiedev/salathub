import { SupabaseTables, type SavedReply } from '@/types';
import supabase from '../index';

export async function getSavedReplies(): Promise<SavedReply[]> {
  const { data, error } = await supabase
    .from(SupabaseTables.SupportSavedReplies)
    .select('id, title, message')
    .order('title');
  if (error) throw error;
  return data ?? [];
}

/** Adds a reply, or changes the one with this id. */
export async function saveSavedReply({
  id,
  title,
  message,
}: Omit<SavedReply, 'id'> & { id?: string }): Promise<void> {
  const table = supabase.from(SupabaseTables.SupportSavedReplies);
  const { error } = await (id
    ? table.update({ title, message }).eq('id', id)
    : table.insert({ title, message }));
  if (error) throw error;
}

export async function deleteSavedReply(id: string): Promise<void> {
  const { error } = await supabase.from(SupabaseTables.SupportSavedReplies).delete().eq('id', id);
  if (error) throw error;
}
