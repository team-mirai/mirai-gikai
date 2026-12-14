-- 国会での質疑を、議案ごとに問題でまとめて記事に載せる。
-- 国会超速報の文字起こしから作り、会議が増えるたびに議案の分をまるごと入れ替える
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
  unique (bill_id, display_order)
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
  source_url text check (source_url ~ '^https?://'),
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
comment on column bill_diet_exchanges.source_url is '国会超速報の該当箇所へのリンク';
comment on column bill_diet_exchanges.question_summary is '質問の要約（AI が要約）';
comment on column bill_diet_exchanges.question_text is '質問の文字起こしの原文';
comment on column bill_diet_exchanges.answerer_title is '答えた人の役職（例: 国家公安委員長）。議員立法の提出者なら会派';
comment on column bill_diet_exchanges.answer_summary is '答弁の要約（AI が要約）';
comment on column bill_diet_exchanges.answer_text is '答弁の文字起こしの原文';

-- 議案の分をまるごと入れ替える。途中で失敗したら何も変えない
create or replace function replace_bill_diet_questions(
  p_bill_id uuid,
  p_questions jsonb
) returns void
language plpgsql
set search_path = public
as $$
declare
  q jsonb;
  q_id uuid;
  q_order integer := 0;
  x jsonb;
  x_order integer;
begin
  if jsonb_typeof(p_questions) is distinct from 'array' then
    raise exception 'p_questions must be an array';
  end if;

  delete from bill_diet_questions where bill_id = p_bill_id;

  for q in select * from jsonb_array_elements(p_questions)
  loop
    q_order := q_order + 1;
    insert into bill_diet_questions (
      bill_id, display_order, question, answer_summary,
      normal_heading_texts, hard_heading_texts
    ) values (
      p_bill_id,
      q_order,
      q->>'question',
      q->>'answer_summary',
      coalesce(array(select jsonb_array_elements_text(q->'normal_heading_texts')), '{}'),
      coalesce(array(select jsonb_array_elements_text(q->'hard_heading_texts')), '{}')
    ) returning id into q_id;

    if jsonb_typeof(q->'exchanges') is distinct from 'array'
      or jsonb_array_length(q->'exchanges') = 0 then
      raise exception 'each question needs at least one exchange';
    end if;

    x_order := 0;
    for x in select * from jsonb_array_elements(q->'exchanges')
    loop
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
    end loop;
  end loop;
end;
$$;

comment on function replace_bill_diet_questions is '議案の国会での質疑を、渡した内容にまるごと入れ替える。入れ替えた分は非公開になる';

revoke execute on function public.replace_bill_diet_questions(uuid, jsonb) from public;
revoke execute on function public.replace_bill_diet_questions(uuid, jsonb) from anon;
revoke execute on function public.replace_bill_diet_questions(uuid, jsonb) from authenticated;
grant execute on function public.replace_bill_diet_questions(uuid, jsonb) to service_role;
