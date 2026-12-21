import { supabase } from '../lib/supabase';

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function uploadStudentAvatar(
  file: File,
  identifier: string,
  studentNumber?: string
): Promise<string> {
  if (!supabase) {
    throw new Error('Supabase não configurado.');
  }

  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Escolhe uma imagem com menos de 2 MB.');
  }

  const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
  const safeFolder = identifier.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filePath = `${safeFolder}/avatar.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, file, {
      upsert: true,
      contentType: file.type,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
  const publicUrl = `${data.publicUrl}?t=${Date.now()}`;

  let query = supabase.from('uma_profiles').update({ avatar_url: publicUrl });

  if (UUID_REGEX.test(identifier)) {
    query = query.eq('auth_user_id', identifier);
  } else if (studentNumber) {
    query = query.eq('student_number', studentNumber);
  } else {
    const cleaned = identifier.replace(/^stu-/i, '');
    query = query.eq('student_number', cleaned);
  }

  const { error: dbError } = await query;

  if (dbError) throw dbError;

  return publicUrl;
}