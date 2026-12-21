-- 管理画面から、問題1件のリンクを置く見出しの文言と公開状態を書き換える。
-- 取り込み・公開・非公開の関数と同じく議案の行をロックし、確認した時点から問題が書き換わっていれば何もせず false を返す
create or replace function update_bill_diet_question_settings(
  p_bill_id uuid,
  p_question_id uuid,
  p_normal_heading_texts text[],
  p_hard_heading_texts text[],
  p_is_published boolean,
  p_expected_updated_at timestamptz
) returns boolean
language plpgsql
set search_path = public
as $$
begin
  perform 1 from bills where id = p_bill_id for update;

  update bill_diet_questions set
    normal_heading_texts = coalesce(p_normal_heading_texts, '{}'),
    hard_heading_texts = coalesce(p_hard_heading_texts, '{}'),
    is_published = p_is_published
  where id = p_question_id
    and bill_id = p_bill_id
    and updated_at = p_expected_updated_at;

  return found;
end;
$$;

comment on function update_bill_diet_question_settings is '問題1件の、リンクを置く見出しの文言と公開状態を書き換える。確認した時点から書き換わっていれば何もせず false を返す';

revoke execute on function public.update_bill_diet_question_settings(uuid, uuid, text[], text[], boolean, timestamptz) from public;
revoke execute on function public.update_bill_diet_question_settings(uuid, uuid, text[], text[], boolean, timestamptz) from anon;
revoke execute on function public.update_bill_diet_question_settings(uuid, uuid, text[], text[], boolean, timestamptz) from authenticated;
grant execute on function public.update_bill_diet_question_settings(uuid, uuid, text[], text[], boolean, timestamptz) to service_role;
