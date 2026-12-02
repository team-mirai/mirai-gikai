-- 法案の通称（報道などで使われる呼び名。例: 副首都法案）。
-- 正式名称・わかりやすいタイトルに加えて、通称でも検索で見つけてもらえるよう
-- 議案ページの title・構造化データに載せる。未設定は null。
alter table bills add column common_name text;

comment on column bills.common_name is '法案の通称（例: 副首都法案）。null は未設定';
