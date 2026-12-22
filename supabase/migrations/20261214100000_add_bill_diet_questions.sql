-- 国会での質疑を、議案ごとに問題でまとめて記事に載せる。
-- 国会超速報の文字起こしから作る。会議が増えたら、問題は残したまま中身を上書きし、やり取りを足していく
create table bill_diet_questions (
  id uuid primary key default gen_random_uuid(),
  bill_id uuid not null references bills(id) on delete cascade,
  display_order integer not null check (display_order >= 1),
  question text not null,
  answer_summary text not null,
  normal_heading_texts text[] not null default '{}',
  hard_heading_texts text[] not null default '{}',
  is_published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  -- 並べ替えを1回の呼び出しで済ませるため、重なりの確認はコミット時に行う
  unique (bill_id, display_order) deferrable initially deferred
);

alter table bill_diet_questions enable row level security;

create trigger update_bill_diet_questions_updated_at
  before update on bill_diet_questions
  for each row
  execute function update_updated_at_column();

comment on table bill_diet_questions is '議案について国会で問われた問題と、答弁のまとめ';
comment on column bill_diet_questions.display_order is '重要な順の順位（1 が最も重要）';
comment on column bill_diet_questions.question is '問題を一般の人の問いの形で書いたもの';
comment on column bill_diet_questions.answer_summary is '答弁のまとめ（AI が要約）';
comment on column bill_diet_questions.normal_heading_texts is 'やさしい版の記事で、この問題へのリンクを置く見出しの文言';
comment on column bill_diet_questions.hard_heading_texts is 'くわしい版の記事で、この問題へのリンクを置く見出しの文言';
comment on column bill_diet_questions.is_published is '公開フラグ（false: 非公開。公開サイトに表示しない）';

create table bill_diet_exchanges (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references bill_diet_questions(id) on delete cascade,
  display_order integer not null check (display_order >= 1),
  house house_enum not null,
  meeting_name text not null,
  meeting_date date not null,
  video_url text check (video_url ~ '^https?://'),
  source_url text not null check (source_url ~ '^https?://'),
  questioner_name text not null,
  questioner_party text,
  questioner_image_url text check (questioner_image_url ~ '^https?://'),
  question_summary text not null,
  question_text text not null,
  answerer_name text not null,
  answerer_title text,
  answerer_image_url text check (answerer_image_url ~ '^https?://'),
  answer_summary text not null,
  answer_text text not null,
  created_at timestamptz not null default now(),
  unique (question_id, display_order)
);

alter table bill_diet_exchanges enable row level security;

comment on table bill_diet_exchanges is '問題ごとの、国会での質問と答弁のやり取り';
comment on column bill_diet_exchanges.display_order is '問題の中での表示順（1 から。先頭の数件を吹き出しで見せる）';
comment on column bill_diet_exchanges.meeting_name is '会議名（例: 内閣委員会）。院は house で表す';
comment on column bill_diet_exchanges.video_url is '審議中継の該当箇所へのリンク';
comment on column bill_diet_exchanges.source_url is '国会超速報の該当箇所へのリンク。同じ議案の中で同じリンクのやり取りは足さない';
comment on column bill_diet_exchanges.question_summary is '質問の要約（AI が要約）';
comment on column bill_diet_exchanges.question_text is '質問の文字起こしの原文';
comment on column bill_diet_exchanges.answerer_title is '答えた人の役職（例: 国家公安委員長）。議員立法の提出者なら会派';
comment on column bill_diet_exchanges.answer_summary is '答弁の要約（AI が要約）';
comment on column bill_diet_exchanges.answer_text is '答弁の文字起こしの原文';

-- 議案の国会での質疑を足す・書き換える。問題は消さない。途中で失敗したら何も変えない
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
      if exists (
        select 1
        from bill_diet_exchanges e
        join bill_diet_questions bq on bq.id = e.question_id
        where bq.bill_id = p_bill_id and e.source_url = x->>'source_url'
      ) then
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

comment on function upsert_bill_diet_questions is '議案の国会での質疑を、渡した並びに揃える。既存の問題は id を残して中身を上書きし、新しい問題はすぐ公開する（既存の問題がすべて非公開の議案では非公開で足す）。やり取りは国会超速報のリンクが未登録のものだけ後ろに足す';

revoke execute on function public.upsert_bill_diet_questions(uuid, jsonb) from public;
revoke execute on function public.upsert_bill_diet_questions(uuid, jsonb) from anon;
revoke execute on function public.upsert_bill_diet_questions(uuid, jsonb) from authenticated;
grant execute on function public.upsert_bill_diet_questions(uuid, jsonb) to service_role;

-- 議案の非公開の質疑をまとめて公開する。確認した時点から書き換わっていれば（議案の質疑の最新の更新日時が違えば）公開せず 0 を返す
create or replace function publish_bill_diet_questions(
  p_bill_id uuid,
  p_expected_updated_at timestamptz
) returns integer
language plpgsql
set search_path = public
as $$
declare
  published integer;
begin
  perform 1 from bills where id = p_bill_id for update;

  if (
    select max(updated_at) from bill_diet_questions where bill_id = p_bill_id
  ) is distinct from p_expected_updated_at then
    return 0;
  end if;

  update bill_diet_questions set is_published = true
    where bill_id = p_bill_id and not is_published;
  get diagnostics published = row_count;
  return published;
end;
$$;

comment on function publish_bill_diet_questions is '議案の非公開の質疑をまとめて公開する。確認した時点から書き換わっていれば公開せず 0 を返す';

-- 議案の公開中の質疑をまとめて非公開にする。非公開にした数を返す
create or replace function unpublish_bill_diet_questions(
  p_bill_id uuid
) returns integer
language plpgsql
set search_path = public
as $$
declare
  unpublished integer;
begin
  perform 1 from bills where id = p_bill_id for update;

  update bill_diet_questions set is_published = false
    where bill_id = p_bill_id and is_published;
  get diagnostics unpublished = row_count;
  return unpublished;
end;
$$;

comment on function unpublish_bill_diet_questions is '議案の公開中の質疑をまとめて非公開にする';

revoke execute on function public.publish_bill_diet_questions(uuid, timestamptz) from public;
revoke execute on function public.publish_bill_diet_questions(uuid, timestamptz) from anon;
revoke execute on function public.publish_bill_diet_questions(uuid, timestamptz) from authenticated;
grant execute on function public.publish_bill_diet_questions(uuid, timestamptz) to service_role;

revoke execute on function public.unpublish_bill_diet_questions(uuid) from public;
revoke execute on function public.unpublish_bill_diet_questions(uuid) from anon;
revoke execute on function public.unpublish_bill_diet_questions(uuid) from authenticated;
grant execute on function public.unpublish_bill_diet_questions(uuid) to service_role;
