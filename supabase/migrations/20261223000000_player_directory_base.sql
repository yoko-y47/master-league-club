-- 選手名鑑（一般公開）の土台。段階1: 列の追加・画像テーブル・非公開バケットだけを作る。
-- この時点では公開用のビューは作らない（= 未ログインのユーザーには何も見えない）。
-- 既存のポリシー・既存の列には手を入れない。すべて「追加」のみ。
-- 何度実行しても同じ結果になるように書いてある（if not exists / drop policy if exists）。

-- =========================================
-- 1. 既存テーブルへの列の追加
-- =========================================

-- 名鑑に載せる選手だけ true にする。既定は非公開
alter table public.players
  add column if not exists is_public boolean not null default false,
  add column if not exists profile_ja text,
  add column if not exists profile_en text;

-- directory_public: 名鑑を公開するクラブ。true にできるのは全体で1クラブだけ
-- directory_show_overall: 総合値を名鑑に出すか（将来用。既定は出さない）
alter table public.clubs
  add column if not exists directory_public boolean not null default false,
  add column if not exists directory_show_overall boolean not null default false;

create unique index if not exists clubs_one_directory_public
  on public.clubs ((true))
  where directory_public;

comment on column public.players.is_public is '名鑑に載せるか。既定 false';
comment on column public.clubs.directory_public is '名鑑を一般公開するクラブ。true にできるのは1クラブだけ（部分ユニークインデックス）';
comment on column public.clubs.directory_show_overall is '名鑑に総合値を出すか。false の間は公開ビューで常に NULL';

-- =========================================
-- 2. 選手画像テーブル
-- =========================================
-- 人物マスター（face_front / face_angle / full_body）は非公開バケット player-references 専用で、公開できない。
-- 一般公開画像（portrait_full / portrait_upper / match / other）は公開バケット player-photos に置き、
-- is_public で公開・非公開を切り替える（種別と公開設定は独立）。

create table if not exists public.player_images (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references public.players(id) on delete cascade,
  kind text not null
    check (kind in ('face_front', 'face_angle', 'full_body', 'portrait_full', 'portrait_upper', 'match', 'other')),
  storage_bucket text not null check (storage_bucket in ('player-photos', 'player-references')),
  storage_path text not null,
  is_public boolean not null default false,
  is_cover boolean not null default false,
  sort_order int not null default 0,
  caption text,
  season_id uuid references public.seasons(id) on delete set null,
  created_at timestamptz not null default now(),
  -- 人物マスターは非公開バケットに置き、公開も表紙にもできない
  constraint player_images_master_private check (
    kind not in ('face_front', 'face_angle', 'full_body')
    or (storage_bucket = 'player-references' and is_public = false and is_cover = false)
  ),
  -- 一般公開画像は公開バケットに置く
  constraint player_images_public_bucket check (
    kind in ('face_front', 'face_angle', 'full_body')
    or storage_bucket = 'player-photos'
  ),
  -- 表紙にできるのは公開中の画像だけ
  constraint player_images_cover_public check (not is_cover or is_public)
);

create index if not exists player_images_player_id_idx on public.player_images (player_id);
create unique index if not exists player_images_one_cover on public.player_images (player_id) where is_cover;
create unique index if not exists player_images_object_unique on public.player_images (storage_bucket, storage_path);

alter table public.player_images enable row level security;

-- 既存の player_season_stats と同じ形: 自分のクラブの選手の画像だけ読み書きできる
drop policy if exists "player_images_owner" on public.player_images;
create policy "player_images_owner" on public.player_images
  for all
  using (
    player_id in (
      select id from public.players
      where club_id in (select id from public.clubs where owner_id = auth.uid())
    )
  )
  with check (
    player_id in (
      select id from public.players
      where club_id in (select id from public.clubs where owner_id = auth.uid())
    )
  );

-- 未ログイン（anon）には一切触らせない。ログイン済みのみ（行は上のポリシーで絞られる）
revoke all on public.player_images from anon;
grant select, insert, update, delete on public.player_images to authenticated;

-- =========================================
-- 3. 人物マスター画像用の非公開バケット
-- =========================================
-- 公開しない。表示は署名付き URL で行う。パスの先頭のフォルダは auth.uid()（player-photos と同じ）。
-- 1枚あたり 10MB まで、jpeg / png / webp のみ。

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('player-references', 'player-references', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

drop policy if exists "player_references_owner_select" on storage.objects;
create policy "player_references_owner_select"
on storage.objects for select
using (
  bucket_id = 'player-references'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "player_references_owner_insert" on storage.objects;
create policy "player_references_owner_insert"
on storage.objects for insert
with check (
  bucket_id = 'player-references'
  and (storage.foldername(name))[1] = auth.uid()::text
);

drop policy if exists "player_references_owner_delete" on storage.objects;
create policy "player_references_owner_delete"
on storage.objects for delete
using (
  bucket_id = 'player-references'
  and (storage.foldername(name))[1] = auth.uid()::text
);

-- =========================================
-- 戻す場合（必要になったときだけ、コメントを外して実行）
-- =========================================
-- drop policy if exists "player_references_owner_select" on storage.objects;
-- drop policy if exists "player_references_owner_insert" on storage.objects;
-- drop policy if exists "player_references_owner_delete" on storage.objects;
-- delete from storage.buckets where id = 'player-references';  -- 中のファイルを先に消してから
-- drop table if exists public.player_images;
-- drop index if exists public.clubs_one_directory_public;
-- alter table public.clubs drop column if exists directory_public, drop column if exists directory_show_overall;
-- alter table public.players drop column if exists is_public, drop column if exists profile_ja, drop column if exists profile_en;
