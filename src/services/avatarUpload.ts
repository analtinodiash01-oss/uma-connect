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

  const allowedTypes: Record<string, string> = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };
  const ext = allowedTypes[file.type];
  if (!ext) {
    throw new Error('Formato não suportado. Usa uma imagem JPG, PNG ou WebP.');
  }

  if (file.size > 2 * 1024 * 1024) {
    throw new Error('Escolhe uma imagem com menos de 2 MB.');
  }

  const safeFolder = identifier.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filePath = `${safeFolder}/avatar.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(filePath, file, { upsert: true, contentType: file.type });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('avatars').getPublicUrl(filePath);
  const publicUrl = `${data.publicUrl}?t=${Date.now()}`;

  let query = supabase.from('uma_profiles').update({ avatar_url: publicUrl });

  if (UUID_REGEX.test(identifier)) {
    query = query.eq('auth_user_id', identifier);
  } else if (studentNumber) {
    query = query.eq('student_number', studentNumber);
  } else {
    query = query.eq('student_number', identifier.replace(/^stu-/i, ''));
  }

  const { error: dbError } = await query;
  if (dbError) throw dbError;

  // Grava a foto também na conta, que é de onde a app lê o utilizador
  const number = studentNumber || identifier.replace(/^stu-/i, '');
  const { data: account, error: readError } = await supabase
    .from('uma_accounts')
    .select('user_data')
    .eq('student_number', number)
    .single();
  if (readError) throw readError;

  const { error: saveError } = await supabase
    .from('uma_accounts')
    .update({ user_data: { ...account.user_data, avatarUrl: publicUrl } })
    .eq('student_number', number);
  if (saveError) throw saveError;

  // Faz a app voltar a ler as contas
  window.dispatchEvent(new Event('focus'));

  return publicUrl;
}
