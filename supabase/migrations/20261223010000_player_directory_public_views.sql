-- 選手名鑑（一般公開）段階2: 未ログインでも読める「公開用ビュー」を作る。
-- 基底テーブルのポリシーは変えない。公開は、ここで作るビューだけを通す。
--
-- 仕組み:
--  * ビューはテーブルの持ち主（postgres）の権限で動くので、RLS をまたいで読める。
--    その代わり「どの行を・どの列を出すか」をビューの定義で固定している。
--  * 公開クラブ（clubs.directory_public = true の1クラブ）の、公開設定 ON の選手（players.is_public）だけを返す。
--  * 出さない列: potential_rating / contract_end_date / transfers.fee / status の生の値 / owner_id など。
--  * 総合値は、clubs.directory_show_overall が true のときだけ値が入り、それ以外は常に NULL。
--  * 公開クラブがまだ無い（directory_public が全クラブ false）間は、どのビューも 0 行。
--
-- 現役・歴代・期限付き移籍中の判定（現在シーズン = seasons.is_current）:
--   current : 現在シーズンの status が active / injured / loaned_in / b_registered
--   on_loan : 現在シーズンの status が loaned_out
--   alumni  : 現在シーズンの行が無い、または retired で、かつ youth / youth_promoted 以外の所属行が1つ以上ある
--   上のどれでもない選手（現在ユースの選手、ユース所属だけの選手など）は一覧に出さない

-- =========================================
-- 1. クラブ
-- =========================================
create or replace view public.pub_club as
select c.id, c.name, c.short_name, c.founded_year
from public.clubs c
where c.directory_public;

-- =========================================
-- 2. 選手（基本情報 + グループ + 現在のポジション・背番号）
-- =========================================
create or replace view public.pub_players as
select
  p.id,
  p.club_id,
  p.full_name,
  p.name_kana,
  p.given_name_en,
  p.family_name_en,
  p.nationality,
  p.birth_date,
  p.age,
  p.height_cm,
  p.weight_kg,
  p.preferred_foot,
  p.profile_ja,
  p.profile_en,
  p.photo_url,
  cover.storage_path as cover_path,
  g.directory_group,
  last_m.squad_number,
  last_m.position_main,
  last_m.position_sub,
  case when c.directory_show_overall then last_m.overall_rating end as overall_rating
from public.players p
join public.clubs c on c.id = p.club_id and c.directory_public
left join public.seasons cs on cs.club_id = c.id and cs.is_current
left join public.squad_memberships cm on cm.player_id = p.id and cm.season_id = cs.id
-- 現在シーズンの行を優先し、なければ開始日が新しいシーズンの行を使う
left join lateral (
  select m.squad_number, m.position_main, m.position_sub, m.overall_rating
  from public.squad_memberships m
  join public.seasons s on s.id = m.season_id
  where m.player_id = p.id and m.club_id = c.id
  order by s.is_current desc, s.start_date desc nulls last, m.created_at desc
  limit 1
) last_m on true
left join lateral (
  select i.storage_path
  from public.player_images i
  where i.player_id = p.id and i.is_cover and i.is_public and i.storage_bucket = 'player-photos'
  limit 1
) cover on true
cross join lateral (
  select case
    when cm.status in ('active', 'injured', 'loaned_in', 'b_registered') then 'current'
    when cm.status = 'loaned_out' then 'on_loan'
    when (cm.status is null or cm.status = 'retired')
         and exists (
           select 1 from public.squad_memberships f
           where f.player_id = p.id and f.club_id = c.id and f.status not in ('youth', 'youth_promoted')
         ) then 'alumni'
  end as directory_group
) g
where p.is_public and g.directory_group is not null;

-- =========================================
-- 3. シーズン別の所属履歴（公開選手のみ。status・契約・ポテンシャルは出さない）
-- =========================================
create or replace view public.pub_player_seasons as
select
  p.id as player_id,
  s.id as season_id,
  s.label as season_label,
  s.start_date as season_start_date,
  s.is_current as season_is_current,
  m.squad_number,
  m.position_main,
  m.position_sub,
  case when c.directory_show_overall then m.overall_rating end as overall_rating
from public.pub_players p
join public.clubs c on c.id = p.club_id
join public.squad_memberships m on m.player_id = p.id and m.club_id = c.id
join public.seasons s on s.id = m.season_id;

-- =========================================
-- 4. シーズン別の出場数・ゴール・アシスト
-- =========================================
-- 出場数 = 先発、または出場時間が1分以上の試合。ベンチ登録だけで出ていない試合は数えない。
-- （既存のログイン後の画面は、ベンチ登録の行も1回と数えるため、数字が食い違う。意図した違い）
create or replace view public.pub_player_season_stats as
select
  p.id as player_id,
  s.id as season_id,
  s.label as season_label,
  s.start_date as season_start_date,
  count(*) filter (where st.is_starting or st.minutes_played > 0) as appearances,
  coalesce(sum(st.goals), 0)::int as goals,
  coalesce(sum(st.assists), 0)::int as assists
from public.pub_players p
join public.match_player_stats st on st.player_id = p.id
join public.matches mt on mt.id = st.match_id
join public.seasons s on s.id = mt.season_id and s.club_id = p.club_id
group by p.id, s.id, s.label, s.start_date
having count(*) filter (where st.is_starting or st.minutes_played > 0) > 0
    or coalesce(sum(st.goals), 0) > 0
    or coalesce(sum(st.assists), 0) > 0;

-- =========================================
-- 5. 公開画像（公開用の種別で、公開中のものだけ。人物マスターは絶対に出ない）
-- =========================================
create or replace view public.pub_player_images as
select
  i.id,
  i.player_id,
  i.kind,
  i.storage_bucket,
  i.storage_path,
  i.is_cover,
  i.sort_order,
  i.caption
from public.player_images i
join public.pub_players p on p.id = i.player_id
where i.is_public
  and i.kind in ('portrait_full', 'portrait_upper', 'match', 'other')
  and i.storage_bucket = 'player-photos';

-- =========================================
-- 6. 権限: 読み取りだけ。anon（未ログイン）とログイン済みに許可し、それ以外は何も渡さない
-- =========================================
revoke all on public.pub_club from public, anon, authenticated;
revoke all on public.pub_players from public, anon, authenticated;
revoke all on public.pub_player_seasons from public, anon, authenticated;
revoke all on public.pub_player_season_stats from public, anon, authenticated;
revoke all on public.pub_player_images from public, anon, authenticated;

grant select on public.pub_club to anon, authenticated;
grant select on public.pub_players to anon, authenticated;
grant select on public.pub_player_seasons to anon, authenticated;
grant select on public.pub_player_season_stats to anon, authenticated;
grant select on public.pub_player_images to anon, authenticated;

-- =========================================
-- 戻す場合（必要になったときだけ、コメントを外して実行）
-- =========================================
-- drop view if exists public.pub_player_images;
-- drop view if exists public.pub_player_season_stats;
-- drop view if exists public.pub_player_seasons;
-- drop view if exists public.pub_players;
-- drop view if exists public.pub_club;
