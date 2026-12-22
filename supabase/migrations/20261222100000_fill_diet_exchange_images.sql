-- 登録済みのやり取りに、後から顔写真の URL を入れられるようにする。
-- それ以外の振る舞いは 20261214100000_add_bill_diet_questions.sql と同じ。

create or replace function upsert_bill_diet_questions(
  p_bill_id uuid,
  p_questions jsonb
) returns jsonb
language plpgsql
set search_path = public
as $$
declare
  q jsonb;
  q_id uuid;
  q_order integer := 0;
  x jsonb;
  x_order integer;
  added integer;
  passed_ids uuid[];
  inserted_questions integer := 0;
  updated_questions integer := 0;
  inserted_exchanges integer := 0;
  skipped_exchanges integer := 0;
  publish_new boolean;
begin
  if jsonb_typeof(p_questions) is distinct from 'array' then
    raise exception 'p_questions must be an array';
  end if;

  -- 公開・非公開の関数と同じく議案の行をロックし、議案ごとに1つずつ処理する
  perform 1 from bills where id = p_bill_id for update;

  -- 新しい問題はすぐ公開する。ただし既存の問題がすべて非公開なら、議案ごと隠しているとみなして非公開で足す
  publish_new := not exists (
    select 1 from bill_diet_questions where bill_id = p_bill_id
  ) or exists (
    select 1 from bill_diet_questions where bill_id = p_bill_id and is_published
  );

  select coalesce(array_agg((e->>'id')::uuid), '{}')
    into passed_ids
    from jsonb_array_elements(p_questions) e
    where e->>'id' is not null;

  if cardinality(passed_ids) <> (select count(distinct v) from unnest(passed_ids) v) then
    raise exception 'the same question id is passed more than once';
  end if;

  if exists (
    select 1 from bill_diet_questions
    where bill_id = p_bill_id and id <> all(passed_ids)
  ) then
    raise exception 'every existing question of the bill must be passed with its id';
  end if;

  for q in select * from jsonb_array_elements(p_questions)
  loop
    q_order := q_order + 1;

    if jsonb_typeof(q->'exchanges') is distinct from 'array' then
      raise exception 'exchanges must be an array';
    end if;

    if q->>'id' is not null then
      update bill_diet_questions set
        display_order = q_order,
        question = q->>'question',
        answer_summary = q->>'answer_summary',
        normal_heading_texts = coalesce(array(select jsonb_array_elements_text(q->'normal_heading_texts')), '{}'),
        hard_heading_texts = coalesce(array(select jsonb_array_elements_text(q->'hard_heading_texts')), '{}')
      where id = (q->>'id')::uuid and bill_id = p_bill_id
      returning id into q_id;

      if not found then
        raise exception 'question % does not belong to the bill', q->>'id';
      end if;
      updated_questions := updated_questions + 1;

      select coalesce(max(display_order), 0) into x_order
        from bill_diet_exchanges where question_id = q_id;
    else
      insert into bill_diet_questions (
        bill_id, display_order, question, answer_summary,
        normal_heading_texts, hard_heading_texts, is_published
      ) values (
        p_bill_id,
        q_order,
        q->>'question',
        q->>'answer_summary',
        coalesce(array(select jsonb_array_elements_text(q->'normal_heading_texts')), '{}'),
        coalesce(array(select jsonb_array_elements_text(q->'hard_heading_texts')), '{}'),
        publish_new
      ) returning id into q_id;
      inserted_questions := inserted_questions + 1;
      x_order := 0;
    end if;

    added := 0;
    for x in select * from jsonb_array_elements(q->'exchanges')
    loop
      -- 登録済みのやり取りは足さない。顔写真の URL が渡されていれば、それだけ入れ直す（後から写真を付けるため）
      update bill_diet_exchanges e set
        questioner_image_url = coalesce(x->>'questioner_image_url', e.questioner_image_url),
        answerer_image_url = coalesce(x->>'answerer_image_url', e.answerer_image_url)
      from bill_diet_questions bq
      where bq.id = e.question_id and bq.bill_id = p_bill_id and e.source_url = x->>'source_url';
      if found then
        skipped_exchanges := skipped_exchanges + 1;
        continue;
      end if;

      x_order := x_order + 1;
      insert into bill_diet_exchanges (
        question_id, display_order, house, meeting_name, meeting_date,
        video_url, source_url,
        questioner_name, questioner_party, questioner_image_url,
        question_summary, question_text,
        answerer_name, answerer_title, answerer_image_url,
        answer_summary, answer_text
      ) values (
        q_id, x_order, (x->>'house')::house_enum, x->>'meeting_name', (x->>'meeting_date')::date,
        x->>'video_url', x->>'source_url',
        x->>'questioner_name', x->>'questioner_party', x->>'questioner_image_url',
        x->>'question_summary', x->>'question_text',
        x->>'answerer_name', x->>'answerer_title', x->>'answerer_image_url',
        x->>'answer_summary', x->>'answer_text'
      );
      added := added + 1;
      inserted_exchanges := inserted_exchanges + 1;
    end loop;

    if q->>'id' is null and added = 0 then
      raise exception 'each new question needs at least one exchange that is not registered yet';
    end if;
  end loop;

  return jsonb_build_object(
    'inserted_questions', inserted_questions,
    'updated_questions', updated_questions,
    'inserted_exchanges', inserted_exchanges,
    'skipped_exchanges', skipped_exchanges
  );
end;
$$;

comment on function upsert_bill_diet_questions is '議案の国会での質疑を、渡した並びに揃える。既存の問題は id を残して中身を上書きし、新しい問題はすぐ公開する（既存の問題がすべて非公開の議案では非公開で足す）。やり取りは国会超速報のリンクが未登録のものだけ後ろに足し、登録済みのものは渡された顔写真の URL だけ入れ直す';
