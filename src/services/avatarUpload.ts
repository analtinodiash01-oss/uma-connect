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
