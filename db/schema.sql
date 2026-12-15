-- Orders placed from the /buy-compute configurator. Every statement is
-- idempotent; `npm run db:migrate` applies this file as-is.

create table if not exists compute_orders (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  mode text not null check (mode in ('buy', 'rent')),
  status text not null default 'new',
  name text not null,
  email text not null,
  company text,
  notes text,
  -- The configuration as chosen, and the quote recomputed from it on the server.
  config jsonb not null,
  quote jsonb not null,
  -- Buy: the financed monthly payment. Rent: the estimated monthly bill.
  monthly_usd numeric(14, 2) not null,
  -- Buy only: the full purchase price.
  total_usd numeric(16, 2)
);

create index if not exists compute_orders_created_at_idx on compute_orders (created_at desc);

-- The ZOS account that placed the order while signed in. The portal lists
-- orders by this, never by email, since ZOS doesn't verify addresses.
alter table compute_orders add column if not exists user_id text;
create index if not exists compute_orders_user_idx on compute_orders (user_id, created_at desc) where user_id is not null;

-- One row per sign-in. The signed session cookie names a row, so logging out
-- (or revoking the row) ends the session even if the cookie is kept.
create table if not exists account_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id text not null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  revoked_at timestamptz
);

create index if not exists account_sessions_user_idx on account_sessions (user_id);

-- What a user has changed about themselves in portal settings, over what ZOS
-- returns at sign-in (the ZOS token isn't kept, so edits can't go back to ZOS).
-- Null columns fall back to ZOS. The photo lives in the private Blob store
-- under avatars/<user id>/, served by /api/account/avatar/<user id>.
create table if not exists account_profiles (
  user_id text primary key,
  display_name text,
  avatar_pathname text,
  updated_at timestamptz not null default now()
);

-- Fixed-window request counters for rate limiting (see src/lib/rateLimit.ts).
create table if not exists rate_limits (
  key text not null,
  window_start timestamptz not null,
  hits integer not null default 1,
  primary key (key, window_start)
);

-- Requests from the "Talk to an Engineer" form; the team emails or texts back to book a meeting.
create table if not exists engineer_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status text not null default 'new',
  -- Any of 'buy' and 'rent'.
  interests text[] not null,
  -- A node-count bucket id from talk-to-an-engineer/options.ts.
  deployment_size text not null,
  name text not null,
  title text,
  website text,
  phone text not null,
  email text not null
);

create index if not exists engineer_requests_created_at_idx on engineer_requests (created_at desc);

-- Inquiries from the "Invest" form; the team follows up with materials.
create table if not exists investor_requests (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  status text not null default 'new',
  -- Ids from investor-request/options.ts: an investor type, any of 'equity'
  -- and 'project', and a check-size bucket.
  investor_type text not null,
  opportunities text[] not null,
  check_size text not null,
  name text not null,
  email text not null,
  firm text,
  title text,
  website text,
  phone text,
  note text
);

create index if not exists investor_requests_created_at_idx on investor_requests (created_at desc);

-- Data rooms: private file shares in the portal. File bytes live in a private
-- Vercel Blob store under data-rooms/<room id>/; these tables hold the rest.
create table if not exists data_rooms (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null,
  created_by_user_id text not null,
  created_by_email text not null
);

-- Whether ZODE would buy the site, lease it, or rent colo space in it. It picks
-- the room's summary economics, a colo's being a lease's; existing rooms were
-- all purchases.
alter table data_rooms add column if not exists kind text not null default 'purchase'
  check (kind in ('purchase', 'lease', 'colo'));
alter table data_rooms drop constraint if exists data_rooms_kind_check;
alter table data_rooms add constraint data_rooms_kind_check check (kind in ('purchase', 'lease', 'colo'));

-- The site's address, which the summary links to Google Maps and previews as a
-- map. city and place_id come from the Google place it was picked from, when it was.
alter table data_rooms add column if not exists address text;
alter table data_rooms add column if not exists city text;
alter table data_rooms add column if not exists place_id text;

-- The room's one public link, before links per recipient. Copied into
-- data_room_share_links below as its unnamed link, then cleared.
alter table data_rooms add column if not exists share_token text;
create unique index if not exists data_rooms_share_token_idx
  on data_rooms (share_token) where share_token is not null;

-- One row per invited email. A row grants access only once a ZOS account with
-- that email joins, from the invite link or straight away when it already
-- exists, which binds user_id.
create table if not exists data_room_members (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references data_rooms (id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin', 'viewer')),
  user_id text,
  invited_by_email text,
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  -- sha256 of the emailed token; cleared once accepted.
  invite_token_hash text unique,
  invite_expires_at timestamptz,
  unique (room_id, email)
);

create unique index if not exists data_room_members_room_user_idx
  on data_room_members (room_id, user_id) where user_id is not null;
create index if not exists data_room_members_user_idx on data_room_members (user_id) where user_id is not null;
-- Each open portal looks up the invites to its account's email when told they changed.
create index if not exists data_room_members_pending_email_idx on data_room_members (email) where accepted_at is null;

-- Tells open portals whose rooms or invites just changed, by account and by
-- email, on the `data_room_access` channel (see src/features/data-room/live.ts).
-- A member row changing also tells the room's admins, whose member lists show
-- who has joined and opened it. A room's name, kind or address changing tells
-- each of its members; deleting a room cascades to its member rows, which tell them.
create or replace function notify_data_room_access() returns trigger language plpgsql as $$
begin
  if tg_table_name = 'data_room_members' then
    if tg_op in ('UPDATE', 'DELETE') then
      perform pg_notify('data_room_access', json_build_object('u', old.user_id, 'e', old.email)::text);
    end if;
    if tg_op in ('INSERT', 'UPDATE') then
      perform pg_notify('data_room_access', json_build_object('u', new.user_id, 'e', new.email)::text);
    end if;
    perform pg_notify('data_room_access', json_build_object('u', a.user_id)::text)
    from data_room_members a
    where a.room_id = coalesce(new.room_id, old.room_id)
      and a.role = 'admin' and a.accepted_at is not null and a.user_id is not null;
  else
    perform pg_notify('data_room_access', json_build_object('u', m.user_id, 'e', m.email)::text)
    from data_room_members m
    where m.room_id = new.id;
  end if;
  return null;
end
$$;

drop trigger if exists data_room_members_notify on data_room_members;
create trigger data_room_members_notify
  after insert or update or delete on data_room_members
  for each row execute function notify_data_room_access();

drop trigger if exists data_rooms_notify on data_rooms;
create trigger data_rooms_notify
  after update on data_rooms
  for each row
  when (old.name is distinct from new.name or old.kind is distinct from new.kind or old.address is distinct from new.address)
  execute function notify_data_room_access();

create table if not exists data_room_folders (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references data_rooms (id) on delete cascade,
  parent_id uuid references data_room_folders (id) on delete cascade,
  name text not null,
  created_at timestamptz not null default now()
);

create index if not exists data_room_folders_room_idx on data_room_folders (room_id);

-- Deleted files keep their row (deleted_at set) so the audit trail still names them.
create table if not exists data_room_files (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references data_rooms (id) on delete cascade,
  folder_id uuid references data_room_folders (id) on delete set null,
  name text not null,
  content_type text not null,
  size_bytes bigint not null,
  blob_pathname text not null unique,
  uploaded_by_email text not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- Diligence tags from a bulk import's file index (date, doctype, status, md5, ...).
alter table data_room_files add column if not exists metadata jsonb;

create index if not exists data_room_files_room_idx on data_room_files (room_id) where deleted_at is null;

-- Audit trail, visible to the room's admins only.
create table if not exists data_room_events (
  id bigint generated always as identity primary key,
  room_id uuid not null references data_rooms (id) on delete cascade,
  file_id uuid references data_room_files (id) on delete set null,
  actor_user_id text,
  actor_email text not null,
  action text not null,
  -- Snapshot of what the event touched (file name, invitee, role), since rows change later.
  detail jsonb not null default '{}',
  ip text,
  user_agent text,
  created_at timestamptz not null default now()
);

create index if not exists data_room_events_room_created_idx on data_room_events (room_id, created_at desc);

-- Executed mutual NDAs. The stamped PDF lives in the private Blob store at
-- blob_pathname; pdf_sha256 fingerprints it, and the row keeps every value
-- that was stamped so the agreement can be read without the file.
create table if not exists mndas (
  id uuid primary key default gen_random_uuid(),
  signed_at timestamptz not null default now(),
  template_version text not null,
  entity_name text not null,
  entity_type text not null,
  entity_address text not null,
  signer_name text not null,
  signer_title text not null,
  signer_email text not null,
  -- The ZOS account that signed while logged in. Only agreements bound to an
  -- account satisfy a data room's MNDA requirement, since ZOS doesn't verify emails.
  user_id text,
  room_id uuid references data_rooms (id) on delete set null,
  zode_signer_name text not null,
  zode_signer_title text not null,
  blob_pathname text not null unique,
  pdf_sha256 text not null,
  ip text,
  user_agent text
);

create index if not exists mndas_user_idx on mndas (user_id) where user_id is not null;
create index if not exists mndas_signed_at_idx on mndas (signed_at desc);

-- Invites that require the invitee to sign the MNDA before they can join.
alter table data_room_members add column if not exists requires_mnda boolean not null default false;

-- When the member first and last opened the room in the portal, so admins see
-- who has been in; the last is moved at most every few minutes.
alter table data_room_members add column if not exists first_opened_at timestamptz;
alter table data_room_members add column if not exists last_opened_at timestamptz;

-- A room's diligence summary, its landing page. `diligence` answers the fixed
-- questions in src/features/data-room/summary.ts and `economics` holds only the
-- sourced site facts; revenue and IRR are computed from the compute model on view.
-- Written by scripts/write-room-summary.mjs.
create table if not exists data_room_summaries (
  room_id uuid primary key references data_rooms (id) on delete cascade,
  diligence jsonb not null,
  economics jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by_email text not null
);

-- A summary can also sit in a folder, such as a site's room copied into a
-- portfolio room, where it opens first among the folder's items. `kind`, when
-- set, is the site's own kind rather than the room's. A master summary, at the
-- top of the room, holds the company's raise, its project SPVs and the
-- consolidated statement from ZODE's master model, and a deployment summary
-- one SPV's tab of it, in that project's folder; both leave `diligence` empty.
-- A site summary's `economics.master` holds the site's own figures from the
-- model. All three are read from the workbook by scripts/write-master-summary.mjs,
-- which replaced the per-project workbooks' portfolio, TopCo and colo summaries.
alter table data_room_summaries add column if not exists folder_id uuid references data_room_folders (id) on delete cascade;
alter table data_room_summaries add column if not exists kind text check (kind in ('purchase', 'lease', 'colo'));
alter table data_room_summaries add column if not exists layout text not null default 'site';
alter table data_room_summaries drop constraint if exists data_room_summaries_layout_check;
delete from data_room_summaries where layout not in ('site', 'master', 'deployment');
alter table data_room_summaries add constraint data_room_summaries_layout_check check (layout in ('site', 'master', 'deployment'));
alter table data_room_summaries drop constraint if exists data_room_summaries_pkey;
create unique index if not exists data_room_summaries_place_idx on data_room_summaries (room_id, folder_id) nulls not distinct;

-- Where to send a room's funds: the account's wire details at home and abroad
-- and its stablecoin deposit address, shown as Banking Info at the top of the
-- room, to members and public links alike. The shape is `RoomBanking` in
-- src/features/data-room/banking.ts. Written by scripts/write-room-banking.mjs.
create table if not exists data_room_banking (
  room_id uuid primary key references data_rooms (id) on delete cascade,
  details jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by_email text not null
);

-- Public links to a room, one per recipient email (/shared/data-rooms/<token>),
-- opened without a ZODE account. `email` is null only for the room-wide link
-- that came before them. The token is the secret; revoking makes it 404.
create table if not exists data_room_share_links (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references data_rooms (id) on delete cascade,
  email text,
  token text not null unique,
  created_by_email text not null,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  -- Times the link was emailed, which keys each send's idempotency.
  sends integer not null default 0
);

create unique index if not exists data_room_share_links_room_email_idx
  on data_room_share_links (room_id, email) where revoked_at is null and email is not null;
create index if not exists data_room_share_links_room_idx on data_room_share_links (room_id);

insert into data_room_share_links (room_id, email, token, created_by_email)
select id, null, share_token, created_by_email from data_rooms where share_token is not null
on conflict (token) do nothing;
update data_rooms set share_token = null where share_token is not null;

-- One row per visit to a share link: a browser, by its zode_drv cookie, coming
-- back after 30 minutes away starts a new one. engaged_ms is foreground time.
create table if not exists data_room_share_visits (
  id uuid primary key default gen_random_uuid(),
  link_id uuid not null references data_room_share_links (id) on delete cascade,
  visitor_id uuid not null,
  started_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now(),
  engaged_ms integer not null default 0,
  ip text,
  user_agent text,
  -- e.g. "Chrome on macOS" and "Austin, US", from the first request.
  device text,
  location text
);

create index if not exists data_room_share_visits_link_idx
  on data_room_share_visits (link_id, visitor_id, last_seen_at desc);

-- Foreground time each file was open in the shared viewer, per visit.
create table if not exists data_room_share_file_time (
  visit_id uuid not null references data_room_share_visits (id) on delete cascade,
  file_id uuid not null references data_room_files (id) on delete cascade,
  engaged_ms integer not null default 0,
  primary key (visit_id, file_id)
);

-- A share link's views and downloads, read from the audit trail.
create index if not exists data_room_events_link_idx
  on data_room_events ((detail->>'linkId'), created_at desc) where detail ? 'linkId';

-- News and changelog posts, written by ZODE admins in the portal. The body is
-- Markdown, and images live in the private Blob store under posts/, served by
-- /post-media. The author is a snapshot of the ZOS account that created the
-- post, since accounts live in ZOS rather than here.
create table if not exists posts (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('news', 'changelog')),
  status text not null default 'draft' check (status in ('draft', 'published')),
  slug text not null,
  title text not null default '',
  summary text not null default '',
  body_md text not null default '',
  -- Changelog only, e.g. "1.4".
  version text,
  cover_pathname text,
  author_user_id text not null,
  author_name text not null,
  author_email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  updated_by_email text,
  -- Set on first publish and kept through later edits, so the post's date doesn't move.
  published_at timestamptz,
  unique (kind, slug)
);

create index if not exists posts_published_idx on posts (kind, published_at desc) where status = 'published';
create index if not exists posts_updated_at_idx on posts (updated_at desc);

-- The mailing lists, 'news' and 'changelog': one row per email per list, each
-- joined and left on its own. Signing up is double opt-in, since anyone can
-- type any address: a row is 'pending' until the emailed link is followed.
-- user_id links the ZOS account that signed up while logged in with this same
-- email. ip and user_agent record where consent was given.
create table if not exists mailing_list_subscribers (
  id uuid primary key default gen_random_uuid(),
  list text not null,
  email text not null,
  name text,
  status text not null default 'pending' check (status in ('pending', 'subscribed', 'unsubscribed')),
  -- Where they signed up, e.g. 'news', 'changelog', 'post', 'settings'.
  source text,
  user_id text,
  -- sha256 of the emailed confirmation token; cleared once confirmed. Rows
  -- split from one sign-up share it, so its link confirms them all.
  confirm_token_hash text,
  confirm_expires_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  ip text,
  user_agent text
);

-- Before the split there was one list for both, so every row from then goes on
-- both lists. Only rows with no list yet are copied, which is only ever once.
alter table mailing_list_subscribers add column if not exists list text;
alter table mailing_list_subscribers drop constraint if exists mailing_list_subscribers_email_key;
alter table mailing_list_subscribers drop constraint if exists mailing_list_subscribers_confirm_token_hash_key;

insert into mailing_list_subscribers
  (list, email, name, status, source, user_id, confirm_token_hash, confirm_expires_at,
   created_at, updated_at, confirmed_at, unsubscribed_at, ip, user_agent)
select 'changelog', email, name, status, source, user_id, confirm_token_hash, confirm_expires_at,
  created_at, updated_at, confirmed_at, unsubscribed_at, ip, user_agent
from mailing_list_subscribers where list is null;

update mailing_list_subscribers set list = 'news' where list is null;

alter table mailing_list_subscribers alter column list set not null;
alter table mailing_list_subscribers drop constraint if exists mailing_list_subscribers_list_check;
alter table mailing_list_subscribers add constraint mailing_list_subscribers_list_check check (list in ('news', 'changelog'));

create unique index if not exists mailing_list_subscribers_list_email_idx on mailing_list_subscribers (list, email);
create index if not exists mailing_list_subscribers_token_idx on mailing_list_subscribers (confirm_token_hash) where confirm_token_hash is not null;
create index if not exists mailing_list_subscribers_user_idx on mailing_list_subscribers (user_id) where user_id is not null;
create index if not exists mailing_list_subscribers_status_idx on mailing_list_subscribers (status, created_at desc);

-- Every ZOS account seen signing in to this site, refreshed at each sign-in, so
-- the data room share dialog can suggest people. ZOS doesn't verify emails, so
-- this only feeds suggestions: access is still granted by the emailed invite link.
-- display_name is null for accounts backfilled from records that carry no name.
create table if not exists account_directory (
  user_id text primary key,
  email text not null,
  display_name text,
  last_seen_at timestamptz not null default now()
);

create index if not exists account_directory_email_idx on account_directory (lower(email));

-- Set by each sign-in through ZOS, along with the rest of what ZOS returned,
-- so a login code is only emailed to an address ZOS gave for the account,
-- never to one backfilled from a typed-in form below.
alter table account_directory add column if not exists signed_in_at timestamptz;
alter table account_directory add column if not exists profile_image text;
alter table account_directory add column if not exists primary_zid text;

-- Rows a sign-in wrote before signed_in_at existed. A sign-in starts its
-- session in the same instant it writes the row, which no backfilled row's
-- form timestamp lands beside.
update account_directory d set signed_in_at = d.last_seen_at
where d.signed_in_at is null and exists (
  select 1 from account_sessions s
  where s.user_id = d.user_id
    and s.created_at between d.last_seen_at - interval '5 seconds' and d.last_seen_at + interval '5 seconds'
);

-- One-time login codes this site emails, since ZOS's own aren't delivered.
-- Only an HMAC of the code is kept. A code dies after its first use, after
-- MAX_ATTEMPTS wrong tries, when it expires, or when a newer one is sent.
create table if not exists login_codes (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  user_id text not null,
  code_hash text not null,
  attempts int not null default 0,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists login_codes_email_idx on login_codes (email, created_at desc);

-- Backfill from accounts that left a record before the directory existed; each
-- source takes its latest row per account, and earlier sources win.
insert into account_directory (user_id, email, display_name, last_seen_at)
select distinct on (user_id) user_id, lower(signer_email), signer_name, signed_at
from mndas where user_id is not null
order by user_id, signed_at desc
on conflict (user_id) do nothing;

insert into account_directory (user_id, email, display_name, last_seen_at)
select distinct on (user_id) user_id, lower(email), name, created_at
from compute_orders where user_id is not null
order by user_id, created_at desc
on conflict (user_id) do nothing;

insert into account_directory (user_id, email, display_name, last_seen_at)
select distinct on (user_id) user_id, lower(email), null, coalesce(accepted_at, invited_at)
from data_room_members where user_id is not null
order by user_id, coalesce(accepted_at, invited_at) desc
on conflict (user_id) do nothing;

-- The site's own record of each ZOS account. `id` is the ZODE user id,
-- numbered in the order accounts arrived; other tables still key by ZOS id.
-- `role` is site-wide and separate from data room roles: 'member' (shown as
-- Regular) is everyone who signs up; 'team' is the ZODE team, who can open
-- data rooms; super admins can do all that, see every account's records and
-- set anyone's role. A row is added at sign-in.
create table if not exists users (
  id bigint generated always as identity primary key,
  zos_user_id text not null unique,
  role text not null default 'member' check (role in ('member', 'team', 'super_admin')),
  role_updated_at timestamptz,
  role_updated_by bigint references users (id),
  created_at timestamptz not null default now()
);

alter table users drop constraint if exists users_role_check;
alter table users add constraint users_role_check check (role in ('member', 'team', 'super_admin'));

-- Inserts below skip existing rows with `not exists` rather than `on conflict`,
-- which would spend an id on every row it skips, at every build.

-- Bootstrap: n3o (n3o@zero.tech) is user 1 and the first super admin. Only
-- inserted once, so a later change to the role sticks.
insert into users (zos_user_id, role, role_updated_at)
select 'f977959f-08db-4e09-b730-b5d7a6577481', 'super_admin', now()
where not exists (select 1 from users where zos_user_id = 'f977959f-08db-4e09-b730-b5d7a6577481');

-- Every account seen before this table existed, or whose sign-in couldn't add its row.
insert into users (zos_user_id)
select d.user_id from account_directory d
where not exists (select 1 from users u where u.zos_user_id = d.user_id)
order by d.last_seen_at;

-- Invites to ZODE, sent by super admins from Users or Settings > Team to an
-- email that may not have an account yet. Accepting needs the emailed link and
-- a sign-in with the same email; a 'team' invite then sets that account's role
-- to 'team', a 'member' invite leaves it Regular.
create table if not exists team_invites (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  -- sha256 of the emailed token; cleared once accepted.
  invite_token_hash text unique,
  invite_expires_at timestamptz,
  invited_by bigint references users (id),
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  accepted_user_id bigint references users (id)
);

create unique index if not exists team_invites_pending_email_idx on team_invites (email) where accepted_at is null;

alter table team_invites add column if not exists role text not null default 'team';
alter table team_invites drop constraint if exists team_invites_role_check;
alter table team_invites add constraint team_invites_role_check check (role in ('member', 'team'));

-- ZRM: the team's CRM in the portal, People, Companies and Opportunities,
-- with the data model of OD3N (github.com/cypher-asi/oden). `legacy_id` holds
-- a record's OD3N id so `npm run zrm:import` can re-run without duplicating.
-- `active` pins a record to the top of its list.

-- Company categories, e.g. Neocloud or Hyperscaler. People and opportunities
-- show their company's types rather than having their own.
create table if not exists zrm_types (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  name text not null unique,
  color text not null default '#94A3B8',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists zrm_companies (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  name text not null,
  legal_name text,
  domain text,
  website text,
  industry text,
  employee_count integer,
  revenue text,
  founded_year integer,
  company_type text,
  description text,
  logo_url text,
  email text,
  phone text,
  linkedin_url text,
  twitter_url text,
  crunchbase_url text,
  location text,
  city text,
  state text,
  country text,
  funding_stage text,
  total_funding text,
  latest_round text,
  latest_valuation text,
  ticker text,
  market_cap text,
  technologies text[] not null default '{}',
  specialties text[] not null default '{}',
  tags text[] not null default '{}',
  active boolean not null default false,
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists zrm_companies_name_idx on zrm_companies (lower(name));

create table if not exists zrm_company_types (
  company_id uuid not null references zrm_companies (id) on delete cascade,
  type_id uuid not null references zrm_types (id) on delete cascade,
  primary key (company_id, type_id)
);

create index if not exists zrm_company_types_type_idx on zrm_company_types (type_id);

create table if not exists zrm_people (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  first_name text,
  last_name text,
  title text,
  seniority text,
  department text,
  email text,
  personal_email text,
  email_status text,
  phone text,
  mobile_phone text,
  linkedin_url text,
  twitter_url text,
  github_url text,
  company_id uuid references zrm_companies (id) on delete set null,
  location text,
  city text,
  state text,
  country text,
  headline text,
  bio text,
  photo_url text,
  job_started_at date,
  skills text[] not null default '{}',
  tags text[] not null default '{}',
  active boolean not null default false,
  source text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists zrm_people_company_idx on zrm_people (company_id);

-- A person's past roles and schooling, in display order.
create table if not exists zrm_work_history (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references zrm_people (id) on delete cascade,
  position integer not null default 0,
  company text,
  title text,
  start_date date,
  end_date date
);

create index if not exists zrm_work_history_person_idx on zrm_work_history (person_id, position);

create table if not exists zrm_education (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references zrm_people (id) on delete cascade,
  position integer not null default 0,
  school text,
  degree text,
  field text,
  start_date date,
  end_date date
);

create index if not exists zrm_education_person_idx on zrm_education (person_id, position);

-- The opportunity pipeline, left to right.
create table if not exists zrm_stages (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  position integer not null default 0
);

insert into zrm_stages (name, position)
select s.name, s.position
from (values ('Contacted', 0), ('Meeting Scheduled', 1), ('Proposal Sent', 2), ('Negotiating', 3), ('Signed Contract', 4))
  as s (name, position)
where not exists (select 1 from zrm_stages);

create table if not exists zrm_opportunities (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  title text not null,
  person_id uuid references zrm_people (id) on delete set null,
  company_id uuid references zrm_companies (id) on delete set null,
  stage_id uuid not null references zrm_stages (id),
  value numeric(14, 2),
  owner_notes text,
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists zrm_opportunities_person_idx on zrm_opportunities (person_id);
create index if not exists zrm_opportunities_company_idx on zrm_opportunities (company_id);
create index if not exists zrm_opportunities_stage_idx on zrm_opportunities (stage_id);

-- A log of touches on an opportunity: calls, emails, meetings.
create table if not exists zrm_activities (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  opportunity_id uuid not null references zrm_opportunities (id) on delete cascade,
  kind text not null,
  note text not null default '',
  at timestamptz not null default now()
);

create index if not exists zrm_activities_opportunity_idx on zrm_activities (opportunity_id, at);

-- Free-form key/value pairs on a person or company, in display order.
create table if not exists zrm_custom_fields (
  id uuid primary key default gen_random_uuid(),
  person_id uuid references zrm_people (id) on delete cascade,
  company_id uuid references zrm_companies (id) on delete cascade,
  position integer not null default 0,
  key text not null,
  value text not null default '',
  check (num_nonnulls(person_id, company_id) = 1)
);

create index if not exists zrm_custom_fields_person_idx on zrm_custom_fields (person_id) where person_id is not null;
create index if not exists zrm_custom_fields_company_idx on zrm_custom_fields (company_id) where company_id is not null;

-- Notes on exactly one person, company or opportunity.
create table if not exists zrm_notes (
  id uuid primary key default gen_random_uuid(),
  legacy_id text unique,
  person_id uuid references zrm_people (id) on delete cascade,
  company_id uuid references zrm_companies (id) on delete cascade,
  opportunity_id uuid references zrm_opportunities (id) on delete cascade,
  body text not null,
  author_user_id text,
  author_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (num_nonnulls(person_id, company_id, opportunity_id) = 1)
);

create index if not exists zrm_notes_person_idx on zrm_notes (person_id) where person_id is not null;
create index if not exists zrm_notes_company_idx on zrm_notes (company_id) where company_id is not null;
create index if not exists zrm_notes_opportunity_idx on zrm_notes (opportunity_id) where opportunity_id is not null;

-- Capacity: the team's data center sites, beside ZRM in the portal and
-- linked into it, their provider, customer and broker's firm being ZRM
-- companies and their broker a ZRM person. A site's status is where the deal
-- stands, and the list is organized by it, furthest along first. `seed_key`
-- lets `npm run capacity:import` re-run without duplicating. `active` pins a
-- site to the top of its list.
create table if not exists capacity_statuses (
  id uuid primary key default gen_random_uuid(),
  name text not null unique,
  position integer not null default 0,
  color text not null default '#94A3B8'
);

-- The earlier Diligence and Live statuses carry on as Negotiation and Closed,
-- keeping their sites; the five are then kept in this order and colour, and
-- any other status is retired below, once capacity_sites exists.
update capacity_statuses set name = 'Negotiation'
where name = 'Diligence' and not exists (select 1 from capacity_statuses where name = 'Negotiation');

update capacity_statuses set name = 'Closed'
where name = 'Live' and not exists (select 1 from capacity_statuses where name = 'Closed');

insert into capacity_statuses (name, position, color)
values ('Closed', 0, '#22C55E'), ('Contracted', 1, '#8B5CF6'), ('LOI', 2, '#60A5FA'),
  ('Negotiation', 3, '#F59E0B'), ('Prospect', 4, '#94A3B8')
on conflict (name) do update set position = excluded.position, color = excluded.color;

create table if not exists capacity_sites (
  id uuid primary key default gen_random_uuid(),
  seed_key text unique,
  name text not null,
  address text,
  status_id uuid not null references capacity_statuses (id),
  provider_company_id uuid references zrm_companies (id) on delete set null,
  term_years integer,
  deal_type text check (deal_type in ('Lease', 'Purchase', 'JV')),
  -- MW. Secondary can be negative where the second phase revises the first down.
  initial_it_mw numeric(10, 2),
  secondary_it_mw numeric(10, 2),
  total_it_mw numeric(10, 2) generated always as (coalesce(initial_it_mw, 0) + coalesce(secondary_it_mw, 0)) stored,
  -- $ per kW, and $ per kWh of power.
  kw_rate numeric(12, 2),
  power_rate numeric(10, 4),
  upfront numeric(14, 2),
  conversion numeric(14, 2),
  rfs_date date,
  cooling text,
  vdr_url text,
  link_url text,
  customer_company_id uuid references zrm_companies (id) on delete set null,
  broker_person_id uuid references zrm_people (id) on delete set null,
  firm_company_id uuid references zrm_companies (id) on delete set null,
  contract_value numeric(14, 2),
  annual_revenue numeric(14, 2),
  notes text,
  active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists capacity_sites_status_idx on capacity_sites (status_id);
create index if not exists capacity_sites_provider_idx on capacity_sites (provider_company_id);
create index if not exists capacity_sites_customer_idx on capacity_sites (customer_company_id);
create index if not exists capacity_sites_firm_idx on capacity_sites (firm_company_id);
create index if not exists capacity_sites_broker_idx on capacity_sites (broker_person_id);

-- The site's data room, when it has one. The link only opens the room for its
-- members, as every room is shared by invite.
alter table capacity_sites add column if not exists data_room_id uuid references data_rooms (id) on delete set null;

create index if not exists capacity_sites_data_room_idx on capacity_sites (data_room_id) where data_room_id is not null;

-- Sites were once sorted into the sheet's groups (Critical Path, Atlas, ...);
-- they're organized by status alone now.
alter table capacity_sites drop column if exists group_id;

drop table if exists capacity_groups;

-- Sites on a retired status (Passed) start over as prospects.
update capacity_sites set status_id = (select id from capacity_statuses where name = 'Prospect')
where status_id in (
  select id from capacity_statuses where name not in ('Closed', 'Contracted', 'LOI', 'Negotiation', 'Prospect')
);

delete from capacity_statuses where name not in ('Closed', 'Contracted', 'LOI', 'Negotiation', 'Prospect');

-- Lease, purchase or joint venture; purchases were once recorded as Buy.
alter table capacity_sites drop constraint if exists capacity_sites_deal_type_check;

update capacity_sites set deal_type = 'Purchase' where deal_type = 'Buy';

alter table capacity_sites add constraint capacity_sites_deal_type_check check (deal_type in ('Lease', 'Purchase', 'JV'));

-- The site's type, by how built out it is, from bare land to a running data
-- center. Shown as Type; the column keeps its first name.
alter table capacity_sites add column if not exists site_stage text;

alter table capacity_sites drop constraint if exists capacity_sites_site_stage_check;

alter table capacity_sites add constraint capacity_sites_site_stage_check
  check (site_stage in ('Operational DC', 'Retrofit', 'Powered Shell', 'Powered Land', 'Land'));

-- A site's deal type decides which terms it has: a lease's term and kW rate,
-- a purchase's conversion, both for a JV, and upfront for any deal; a site
-- with no deal type has none. Capacity shows and clears them the same way.
-- Terms recorded against another deal type, such as the sheet's 0 kW rates
-- on purchases, are cleared first.
update capacity_sites set term_years = null, kw_rate = null
where coalesce(deal_type, '') not in ('Lease', 'JV') and (term_years is not null or kw_rate is not null);

update capacity_sites set conversion = null
where coalesce(deal_type, '') not in ('Purchase', 'JV') and conversion is not null;

update capacity_sites set upfront = null where deal_type is null and upfront is not null;

alter table capacity_sites drop constraint if exists capacity_sites_deal_terms_check;

alter table capacity_sites add constraint capacity_sites_deal_terms_check check (
  (coalesce(deal_type, '') in ('Lease', 'JV') or (term_years is null and kw_rate is null))
  and (coalesce(deal_type, '') in ('Purchase', 'JV') or conversion is null)
  and (deal_type is not null or upfront is null)
);

-- Sites take notes too, so a note hangs off exactly one person, company,
-- opportunity or site. The check is dropped and re-added under one name so
-- this re-runs, replacing the unnamed one zrm_notes was created with.
alter table zrm_notes add column if not exists site_id uuid references capacity_sites (id) on delete cascade;

alter table zrm_notes drop constraint if exists zrm_notes_check;

alter table zrm_notes drop constraint if exists zrm_notes_one_parent;

alter table zrm_notes add constraint zrm_notes_one_parent check (num_nonnulls(person_id, company_id, opportunity_id, site_id) = 1);

create index if not exists zrm_notes_site_idx on zrm_notes (site_id) where site_id is not null;

-- Executed compute contracts, the second kind of contract beside MNDAs. The
-- team records them from a PDF signed elsewhere, so unlike an MNDA there is no
-- template: the row holds the deal's figures and the PDF lives in the private
-- Blob store under contracts/compute/. The company is the opportunity's, or
-- else the site's customer, kept so it survives either link being cleared.
create table if not exists compute_contracts (
  id uuid primary key default gen_random_uuid(),
  signed_at date not null,
  counterparty text not null,
  mode text not null check (mode in ('buy', 'rent')),
  company_id uuid references zrm_companies (id) on delete set null,
  opportunity_id uuid references zrm_opportunities (id) on delete set null,
  site_id uuid references capacity_sites (id) on delete set null,
  it_mw numeric(10, 2),
  -- The total contract value, and the monthly payment or bill.
  value_usd numeric(16, 2),
  monthly_usd numeric(14, 2),
  term_months integer,
  notes text,
  blob_pathname text not null unique,
  recorded_by bigint references users (id),
  created_at timestamptz not null default now()
);

create index if not exists compute_contracts_signed_at_idx on compute_contracts (signed_at desc);

-- An opportunity's deal type: compute sold from ZODE's clusters (the main
-- kind, and the default), data center capacity, hardware or a partnership.
-- Compute deals are recorded against Compute opportunities. Its check depends
-- on the opportunity's pipeline, so it's added with that, below.
alter table zrm_opportunities add column if not exists deal_type text not null default 'Compute';

-- Opportunities sit in one of two pipelines, each with its own stages and
-- deal types: Sales, what ZODE sells, and Fundraising, the capital it raises.
-- Stage names are unique within a pipeline, as both have a Contacted.
alter table zrm_stages add column if not exists pipeline text not null default 'sales';

alter table zrm_stages drop constraint if exists zrm_stages_pipeline_check;

alter table zrm_stages add constraint zrm_stages_pipeline_check check (pipeline in ('sales', 'fundraising'));

alter table zrm_stages drop constraint if exists zrm_stages_name_key;

create unique index if not exists zrm_stages_pipeline_name_idx on zrm_stages (pipeline, name);

create unique index if not exists zrm_stages_id_pipeline_idx on zrm_stages (id, pipeline);

insert into zrm_stages (pipeline, name, position)
select 'fundraising', s.name, s.position
from (values ('Target', 0), ('Contacted', 1), ('Meeting', 2), ('Diligence', 3), ('Term Sheet', 4), ('Committed / Closed', 5))
  as s (name, position)
where not exists (select 1 from zrm_stages where pipeline = 'fundraising');

alter table zrm_opportunities add column if not exists pipeline text not null default 'sales';

alter table zrm_opportunities drop constraint if exists zrm_opportunities_deal_type_check;

-- Financing was a Sales deal type before Fundraising had its own pipeline;
-- such opportunities move there as debt, at the matching stage.
update zrm_opportunities o set
  pipeline = 'fundraising',
  deal_type = 'Debt',
  stage_id = coalesce(
    (select f.id
     from zrm_stages s
     join (values ('Contacted', 'Contacted'), ('Meeting Scheduled', 'Meeting'), ('Proposal Sent', 'Diligence'),
       ('Negotiating', 'Term Sheet'), ('Signed Contract', 'Committed / Closed')) as m (sales, fundraising) on m.sales = s.name
     join zrm_stages f on f.pipeline = 'fundraising' and f.name = m.fundraising
     where s.id = o.stage_id),
    (select id from zrm_stages where pipeline = 'fundraising' order by position limit 1)),
  updated_at = now()
where o.deal_type = 'Financing';

-- Fundraising's "Debt / Private credit" split into Debt and Private credit. The
-- firms filed under it are private credit funds, save Covalt, listed as debt.
update zrm_opportunities o set
  deal_type = case
    when exists (select 1 from zrm_companies c where c.id = o.company_id and c.name = 'Covalt') then 'Debt'
    else 'Private credit'
  end,
  updated_at = now()
where o.pipeline = 'fundraising' and o.deal_type = 'Debt / Private credit';

alter table zrm_opportunities add constraint zrm_opportunities_deal_type_check check (
  (pipeline = 'sales' and deal_type in ('Compute', 'Capacity', 'Hardware', 'Partnership'))
  or (pipeline = 'fundraising' and deal_type in ('Venture equity', 'Growth equity', 'Debt', 'Private credit', 'Infrastructure'))
);

-- An opportunity's stage is one of its own pipeline's.
alter table zrm_opportunities drop constraint if exists zrm_opportunities_stage_pipeline_fkey;

alter table zrm_opportunities add constraint zrm_opportunities_stage_pipeline_fkey
  foreign key (stage_id, pipeline) references zrm_stages (id, pipeline);

-- The fundraising import titled each firm's opportunity "<firm> - Capital
-- raise"; it's titled with the firm's name alone. Titles edited since are left alone.
update zrm_opportunities o set title = c.name, updated_at = now()
from zrm_companies c
where c.id = o.company_id and o.pipeline = 'fundraising' and o.title = c.name || ' - Capital raise';

-- Compute contracts are compute deals: a closed Compute opportunity's executed
-- MSA and order forms, where a ZODE entity (the provider) runs a GPU cluster
-- for the counterparty at a GPU-hour rate over a term. They replace the
-- earlier purchase or rental, so `mode` and the stored monthly figure go; the
-- monthly commitment is GPUs x rate x 730 hours. `value_usd` is the total
-- contract value. `seed_key` lets `npm run contracts:import` re-run.
alter table compute_contracts drop column if exists mode;
alter table compute_contracts drop column if exists monthly_usd;
alter table compute_contracts add column if not exists seed_key text;
alter table compute_contracts add column if not exists provider_entity text;
alter table compute_contracts add column if not exists effective_on date;
alter table compute_contracts add column if not exists msa_on date;
alter table compute_contracts add column if not exists gpu_model text;
alter table compute_contracts add column if not exists gpu_count integer;
alter table compute_contracts add column if not exists node_count integer;
alter table compute_contracts add column if not exists gpu_hour_usd numeric(8, 4);
alter table compute_contracts add column if not exists prepayment_usd numeric(16, 2);
alter table compute_contracts add column if not exists prepayment_due_on date;
alter table compute_contracts add column if not exists delivery_on date;
alter table compute_contracts add column if not exists acceptance_deadline_on date;
alter table compute_contracts add column if not exists structure text;
alter table compute_contracts add column if not exists renewal_months integer;
alter table compute_contracts add column if not exists uptime_pct numeric(5, 2);
alter table compute_contracts add column if not exists location text;

create unique index if not exists compute_contracts_seed_key_idx on compute_contracts (seed_key) where seed_key is not null;

alter table compute_contracts drop constraint if exists compute_contracts_structure_check;

alter table compute_contracts add constraint compute_contracts_structure_check
  check (structure in ('Take-or-pay', 'Take-or-pay or revenue share'));

-- A deal's executed PDFs (its MSA, order forms, amendments) in display order,
-- each in the private Blob store under contracts/compute/. A contract once
-- held one PDF in compute_contracts.blob_pathname, moved here as "Contract".
create table if not exists compute_contract_documents (
  id uuid primary key default gen_random_uuid(),
  contract_id uuid not null references compute_contracts (id) on delete cascade,
  position integer not null default 0,
  label text not null,
  blob_pathname text not null unique,
  created_at timestamptz not null default now()
);

create index if not exists compute_contract_documents_contract_idx on compute_contract_documents (contract_id, position);

do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_name = 'compute_contracts' and column_name = 'blob_pathname'
  ) then
    insert into compute_contract_documents (contract_id, label, blob_pathname)
    select id, 'Contract', blob_pathname from compute_contracts
    on conflict (blob_pathname) do nothing;
    alter table compute_contracts drop column blob_pathname;
  end if;
end $$;

-- The team dashboard's figures, one row per metric per UTC day, written by the
-- daily cron and on each dashboard view (the day's latest wins). The metric
-- names are defined in src/features/team-dashboard/metrics.ts.
create table if not exists team_metric_snapshots (
  day date not null,
  metric text not null,
  value numeric not null,
  taken_at timestamptz not null default now(),
  primary key (day, metric)
);

-- Fills the past year from the timestamps that allow it, never over a real
-- snapshot. Opportunities count by when they were created at their current
-- stage, since stage changes aren't recorded. Capacity can't be rebuilt, as
-- site statuses keep no history, so its line starts at the first snapshot.
insert into team_metric_snapshots (day, metric, value, taken_at)
select d.day, m.metric, m.value, d.day + 1
from (select current_date - n as day from generate_series(1, 365) as n) as d
cross join lateral (
  values
    ('contracts_total',
      (select count(*) from mndas where signed_at < d.day + 1)
      + (select count(*) from compute_contracts where signed_at <= d.day)),
    ('contracts_compute', (select count(*) from compute_contracts where signed_at <= d.day)),
    ('contracts_compute_mw', (select coalesce(sum(it_mw), 0) from compute_contracts where signed_at <= d.day)),
    ('subscribers_confirmed',
      (select count(distinct email) from mailing_list_subscribers
       where confirmed_at < d.day + 1 and (status = 'subscribed' or unsubscribed_at >= d.day + 1))),
    ('subscribers_news',
      (select count(*) from mailing_list_subscribers
       where list = 'news' and confirmed_at < d.day + 1 and (status = 'subscribed' or unsubscribed_at >= d.day + 1))),
    ('subscribers_changelog',
      (select count(*) from mailing_list_subscribers
       where list = 'changelog' and confirmed_at < d.day + 1 and (status = 'subscribed' or unsubscribed_at >= d.day + 1))),
    ('opportunities_open',
      (select count(*) from zrm_opportunities o join zrm_stages g on g.id = o.stage_id
       where o.pipeline = 'sales' and o.created_at < d.day + 1
         and g.position < (select max(position) from zrm_stages where pipeline = 'sales'))),
    ('opportunities_pipeline_usd',
      (select coalesce(sum(o.value), 0) from zrm_opportunities o join zrm_stages g on g.id = o.stage_id
       where o.pipeline = 'sales' and o.created_at < d.day + 1
         and g.position < (select max(position) from zrm_stages where pipeline = 'sales')))
) as m (metric, value)
on conflict (day, metric) do nothing;

-- GPU deployments, written by the ZODE team and shown to every signed-in
-- account in the portal's Deployments app. Totals (GPUs, storage, revenue) are
-- derived from the node count and rates in src/features/deployments/types.ts,
-- never stored. TB per node is one of the cluster builder's standard sizes,
-- checked by the save action rather than here, so the builder's catalog can
-- change without a migration.
create table if not exists deployments (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  status text not null default 'active' check (status in ('planned', 'active', 'completed')),
  nodes integer not null check (nodes > 0),
  platform text not null default 'b300' check (platform in ('b300', 'b200', 'vera_rubin')),
  cooling text not null check (cooling in ('liquid_dtc', 'air')),
  networking text not null check (networking in ('infiniband', 'roce')),
  storage_tb_per_node integer not null default 0 check (storage_tb_per_node >= 0),
  address text,
  -- Taken from the Google place the address was picked from, with its id.
  city text,
  place_id text,
  facility text check (facility in ('colo', 'conversion', 'greenfield')),
  term_months integer check (term_months > 0),
  price_gpu_hr numeric(10, 4) check (price_gpu_hr >= 0),
  deposit_usd numeric(16, 2) check (deposit_usd >= 0),
  credit_rating text check (credit_rating in ('ig', 'high', 'not_required')),
  loc_required boolean not null default false,
  -- The letter of credit, in years of lease, only kept while one is required.
  loc_years numeric(5, 2) check (loc_years > 0),
  credit_guarantee boolean not null default false,
  lease_guarantee boolean not null default false,
  notes text,
  created_by bigint references users (id),
  updated_by bigint references users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists deployments_status_idx on deployments (status);

-- The LOC was first sized in dollars; it's sized in years of lease.
alter table deployments add column if not exists loc_years numeric(5, 2) check (loc_years > 0);
alter table deployments drop column if exists loc_amount_usd;

alter table deployments add column if not exists city text;
alter table deployments add column if not exists place_id text;

alter table deployments drop constraint if exists deployments_platform_check;
alter table deployments add constraint deployments_platform_check
  check (platform in ('b300', 'b200', 'gb200_nvl72', 'gb300_nvl72', 'vera_rubin'));

-- A deployment's rollout: each phase comes ready for service (RFS) on its
-- date with its nodes and MW. `start_on` is optional and only draws the
-- phase's bar on the schedule. Saving keeps each phase's id, so its BOM and
-- cluster stay with it.
create table if not exists deployment_phases (
  id uuid primary key default gen_random_uuid(),
  deployment_id uuid not null references deployments (id) on delete cascade,
  position integer not null default 0,
  name text,
  start_on date,
  rfs_on date not null,
  nodes integer not null check (nodes >= 0),
  mw numeric(10, 2) check (mw >= 0)
);

create index if not exists deployment_phases_deployment_idx on deployment_phases (deployment_id, position);

-- The site's data room, when it has one. The link only opens the room for its
-- members, as every room is shared by invite.
alter table deployments add column if not exists data_room_id uuid references data_rooms (id) on delete set null;

create index if not exists deployments_data_room_idx on deployments (data_room_id) where data_room_id is not null;

-- Each phase brings one platform, so a deployment can mix them (B300 first,
-- Vera Rubin later). The deployment's own platform covers nodes no phase
-- schedules yet. `nodes` is then the total across platforms, any whole number.
alter table deployment_phases add column if not exists platform text
  check (platform in ('b300', 'b200', 'vera_rubin'));

update deployment_phases p set platform = d.platform
from deployments d
where p.deployment_id = d.id and p.platform is null;

alter table deployment_phases alter column platform set not null;

-- The deposit is entered as a percent of the contract value; `deposit_usd`
-- keeps the amount it came to on the last save.
alter table deployments add column if not exists deposit_pct numeric(5, 2)
  check (deposit_pct >= 0 and deposit_pct <= 100);

-- A deployment's public link: /shared/deployments/<share_token> shows its PDF,
-- without internal notes, credit or its data room, to anyone who has it while
-- the deployment's `access` is public. Kept in the clear so the team can copy
-- it again, and kept when it stops being public, so making it public again
-- brings the same link back; null until it's first made public.
alter table deployments add column if not exists share_token text unique;

-- Who can open a deployment, from its share dialog: `public`, anyone with its
-- public link, and every signed-in account in the portal; `users`, every
-- signed-in account; `team`, the ZODE team; `private`, only the account whose
-- ZOS user id is in `private_to`. Deployments shared by link before there was
-- a choice start public, the rest open to every signed-in account as before.
do $$
begin
  if not exists (
    select 1 from information_schema.columns where table_name = 'deployments' and column_name = 'access'
  ) then
    alter table deployments add column access text not null default 'users'
      check (access in ('public', 'users', 'team', 'private'));
    update deployments set access = 'public' where share_token is not null;
  end if;
end $$;

alter table deployments add column if not exists private_to text;

-- Who can open a deployment's teaser and presentation, each set on its own
-- from the share dialog: `public`, anyone with that document's own link
-- (/shared/teasers/<token>, /shared/presentations/<token>), which shows just
-- it; `deployment`, whoever can open the deployment, its public link
-- included; `team`, only the ZODE team. Tokens are kept like `share_token`,
-- so making a document public again brings the same link back.
alter table deployments add column if not exists teaser_access text not null default 'deployment'
  check (teaser_access in ('public', 'deployment', 'team'));
alter table deployments add column if not exists teaser_token text unique;
alter table deployments add column if not exists presentation_access text not null default 'deployment'
  check (presentation_access in ('public', 'deployment', 'team'));
alter table deployments add column if not exists presentation_token text unique;

-- Notes for whoever the deployment is shown to, its public link included;
-- `notes` holds the internal ones, which never leave the portal.
alter table deployments add column if not exists external_notes text;

-- A phase's cluster in the cluster builder (src/features/cluster/model), as
-- the builder's config, `cluster_copies` times over; null derives one from
-- the phase and its deployment. Its BOM is checked against the builder's
-- slots for that cluster.
alter table deployment_phases add column if not exists cluster_config jsonb;
alter table deployment_phases add column if not exists cluster_copies integer not null default 1
  check (cluster_copies > 0);

-- How a deployment is built beyond its platform, nodes, cooling, networking
-- and storage (src/features/deployments/config): fabric, optics, storage
-- platform, management, power, support and the rest, as JSON so options can
-- change without a migration; a setting it lacks takes its default. A phase
-- builds to it with `config_overrides` on top, and its BOM is sized to that.
-- The phase's `cluster_config` then only splits it into builder clusters.
alter table deployments add column if not exists configuration jsonb not null default '{}';
alter table deployment_phases add column if not exists config_overrides jsonb not null default '{}';

-- Deployments from before configurations take their rack density, height and
-- topology from their first saved builder cluster, and air-cooled ones 4
-- nodes to a rack as the builder used.
update deployments d set configuration = coalesce(
  (
    select jsonb_strip_nulls(jsonb_build_object(
      'density', p.cluster_config -> 'density',
      'rackU', p.cluster_config -> 'rackU',
      'oversubscription', p.cluster_config -> 'oversubscription'
    ))
    from deployment_phases p
    where p.deployment_id = d.id and p.cluster_config is not null
    order by p.rfs_on, p.position
    limit 1
  ),
  case when d.cooling = 'air' then '{"density": 4}'::jsonb else '{}'::jsonb end
)
where d.configuration = '{}'::jsonb;

-- Rack-scale GB200 and GB300 NVL72, and Broadcom Ethernet as a third fabric.
alter table deployment_phases drop constraint if exists deployment_phases_platform_check;
alter table deployment_phases add constraint deployment_phases_platform_check
  check (platform in ('b300', 'b200', 'gb200_nvl72', 'gb300_nvl72', 'vera_rubin'));
alter table deployments drop constraint if exists deployments_networking_check;
alter table deployments add constraint deployments_networking_check
  check (networking in ('infiniband', 'roce', 'ethernet'));

-- Each phase can be priced on its own: its price per GPU-hour, term and
-- deposit as a percent of its contract value. One left null takes the
-- deployment's, so a phase not yet priced follows the deployment, or reads
-- as to follow when the deployment has none either.
alter table deployment_phases add column if not exists price_gpu_hr numeric(10, 4) check (price_gpu_hr >= 0);
alter table deployment_phases add column if not exists term_months integer check (term_months > 0);
alter table deployment_phases add column if not exists deposit_pct numeric(5, 2)
  check (deposit_pct >= 0 and deposit_pct <= 100);

-- A deployment's bill of materials, the ZODE team's only. Vendor quotes are
-- price lists: each links to its file in the deployment's data room, and its
-- items keep the vendor's part numbers, manufacturers, descriptions, unit
-- prices and quantities under the quote's own section headings. The BOM is
-- its own line items, one phase's each: a line fills a cluster-builder slot
-- (src/features/cluster/model/slots.ts), or none for a cost no slot stands
-- for, with what it copied from the quote item it was picked from, at the
-- quantity the phase needs. Nothing has to add up to a quote. `unit_usd` is
-- null for an item priced inside another (a server's CPUs). Totals are worked
-- out in code, never stored.
create table if not exists deployment_quotes (
  id uuid primary key default gen_random_uuid(),
  deployment_id uuid not null references deployments (id) on delete cascade,
  position integer not null default 0,
  vendor text not null,
  reference text,
  quoted_on date,
  valid_until date,
  quoted_total_usd numeric(16, 2) check (quoted_total_usd >= 0),
  data_room_file_id uuid references data_room_files (id) on delete set null,
  notes text,
  -- Set by scripts/import-bom.mjs, so a quote is imported once.
  seed_key text unique,
  created_at timestamptz not null default now()
);

create index if not exists deployment_quotes_deployment_idx on deployment_quotes (deployment_id, position);

-- The quote's own file, uploaded on the deployment's Quotes tab to the
-- private Blob store under deployments/<id>/quotes/, the ZODE team's only.
-- It takes the place of `data_room_file_id`, which links a file already in
-- the deployment's data room instead.
alter table deployment_quotes add column if not exists file_pathname text unique;
alter table deployment_quotes add column if not exists file_name text;
alter table deployment_quotes add column if not exists file_content_type text;
alter table deployment_quotes add column if not exists file_size_bytes bigint check (file_size_bytes >= 0);
alter table deployment_quotes add column if not exists file_uploaded_at timestamptz;

create table if not exists deployment_quote_items (
  id uuid primary key default gen_random_uuid(),
  quote_id uuid not null references deployment_quotes (id) on delete cascade,
  position integer not null default 0,
  section text not null default '',
  part_number text,
  manufacturer text,
  description text not null,
  quantity numeric(14, 2) check (quantity >= 0),
  unit_usd numeric(18, 6) check (unit_usd >= 0),
  lead_time text,
  notes text
);

create index if not exists deployment_quote_items_quote_idx on deployment_quote_items (quote_id, position);

create table if not exists deployment_bom_lines (
  id uuid primary key default gen_random_uuid(),
  deployment_id uuid not null references deployments (id) on delete cascade,
  phase_id uuid not null references deployment_phases (id) on delete cascade,
  slot_id text,
  position integer not null default 0,
  quote_item_id uuid references deployment_quote_items (id) on delete set null,
  part_number text,
  manufacturer text,
  description text not null,
  quantity numeric(14, 2) not null check (quantity >= 0),
  unit_usd numeric(18, 6) check (unit_usd >= 0),
  notes text
);

create index if not exists deployment_bom_lines_deployment_idx on deployment_bom_lines (deployment_id, position);

-- Where the item is on the web, its maker's product page or datasheet, as an
-- http(s) URL. A BOM line copies its quote item's with the rest.
alter table deployment_quote_items add column if not exists url text;
alter table deployment_bom_lines add column if not exists url text;

-- Rack PDUs were one slot for both feeds; they're now an A-feed slot and a
-- B-feed one. A 2N phase's lines split between them, the odd one on A; a
-- single-feed phase's all go on A. Nothing is left on the old slot after.
insert into deployment_bom_lines (
  deployment_id, phase_id, slot_id, position, quote_item_id, part_number, manufacturer, description, quantity,
  unit_usd, notes, url
)
select l.deployment_id, l.phase_id, 'rack_pdu_b', l.position, l.quote_item_id, l.part_number, l.manufacturer,
  l.description, floor(l.quantity / 2), l.unit_usd, l.notes, l.url
from deployment_bom_lines l
join deployment_phases p on p.id = l.phase_id
join deployments d on d.id = l.deployment_id
where l.slot_id = 'rack_pdu'
  and coalesce(p.config_overrides ->> 'power', d.configuration ->> 'power', '2n') = '2n'
  and floor(l.quantity / 2) > 0;

update deployment_bom_lines l
set slot_id = 'rack_pdu_a',
  quantity = l.quantity - case
    when coalesce(p.config_overrides ->> 'power', d.configuration ->> 'power', '2n') = '2n' then floor(l.quantity / 2)
    else 0
  end
from deployment_phases p, deployments d
where p.id = l.phase_id and d.id = l.deployment_id and l.slot_id = 'rack_pdu';

-- Rack PDUs default to 415V 60A, where they were 208V 60A. A deployment that
-- never chose one and has 208V PDUs on its BOM keeps the 208V it was quoted.
update deployments d
set configuration = d.configuration || '{"pdu": "208v_60a"}'::jsonb
where d.configuration ->> 'pdu' is null
  and exists (
    select 1
    from deployment_bom_lines l
    where l.deployment_id = d.id
      and l.slot_id in ('rack_pdu_a', 'rack_pdu_b')
      and l.description ilike '%208V%'
  );

-- The BOM was once the quotes' own lines, each filling slots through
-- deployment_bom_fills. Each quoted line becomes a quote item, and each line
-- in use a BOM line per slot it filled; priced lines that filled no slot
-- stay in the BOM with none.
do $$
begin
  if to_regclass('deployment_bom_items') is not null then
    insert into deployment_quote_items (
      id, quote_id, position, section, part_number, description, quantity, unit_usd, lead_time, notes
    )
    select i.id, i.quote_id, i.position, i.quote_section, i.part_number, i.description,
      coalesce(i.quoted_quantity, i.quantity), i.unit_usd, i.lead_time,
      nullif(concat_ws(' ', i.notes, case when i.status = 'excluded' then 'Left out of the BOM: ' || i.excluded_reason end), '')
    from deployment_bom_items i
    where i.quote_id is not null
    on conflict (id) do nothing;

    insert into deployment_bom_lines (
      deployment_id, phase_id, slot_id, position, quote_item_id, part_number, description, quantity, unit_usd, notes
    )
    select i.deployment_id, i.phase_id, f.slot_id, i.position, case when i.quote_id is not null then i.id end,
      i.part_number, i.description, i.quantity * coalesce(f.units_per_item, 1),
      i.unit_usd / coalesce(f.units_per_item, 1), i.notes
    from deployment_bom_items i
    left join deployment_bom_fills f on f.item_id = i.id
    where i.status = 'use' and i.phase_id is not null and (f.slot_id is not null or i.unit_usd is not null);

    drop table deployment_bom_fills;
    drop table deployment_bom_items;
  end if;
end $$;

-- Teasers and presentations were once written by hand and stored; both are
-- now written out from the deployment on each download (src/features/teasers,
-- src/features/presentations).
drop table if exists teasers;
drop table if exists deployment_presentations;

-- First-party analytics for the site and portal, reported in the portal's
-- Analytics app (src/features/analytics). One row per pageview or event.
-- `visitor_id` and `session_id` come from the zode_vid and zode_sid cookies;
-- a session's source (channel, referrer, UTM) is copied from its first
-- pageview onto every later row, so any report can filter by it. `path` never
-- holds a query string, and secret segments (invite tokens) are replaced by
-- their route. `engaged_ms` and `scroll_pct` grow as the page is read.
-- `is_team` marks the ZODE team's traffic, including what they browsed
-- before signing in, so reports can leave it out.
create table if not exists analytics_events (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('pageview', 'event')),
  name text not null,
  pageview_id uuid unique,
  visitor_id uuid not null,
  session_id uuid not null,
  user_id bigint references users (id) on delete set null,
  is_team boolean not null default false,
  area text not null check (area in ('site', 'portal', 'account')),
  path text not null,
  route text not null,
  title text,
  channel text,
  referrer_host text,
  referrer_path text,
  utm_source text,
  utm_medium text,
  utm_campaign text,
  utm_content text,
  utm_term text,
  country text,
  region text,
  city text,
  device text,
  browser text,
  os text,
  screen_width integer,
  language text,
  engaged_ms integer not null default 0 check (engaged_ms >= 0),
  scroll_pct smallint not null default 0 check (scroll_pct between 0 and 100),
  props jsonb not null default '{}'
);

create index if not exists analytics_events_created_idx on analytics_events (created_at);
create index if not exists analytics_events_route_idx on analytics_events (route, created_at);
create index if not exists analytics_events_session_idx on analytics_events (session_id, created_at);
create index if not exists analytics_events_visitor_idx on analytics_events (visitor_id, created_at);
create index if not exists analytics_events_name_idx on analytics_events (name, created_at) where kind = 'event';

-- Conversions the team tracks: an event by name, or a pageview whose path
-- matches a pattern, `*` matching anything (e.g. /news/*).
create table if not exists analytics_goals (
  id bigint generated always as identity primary key,
  label text not null,
  match_kind text not null check (match_kind in ('event', 'path')),
  match text not null,
  created_by bigint references users (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (match_kind, match)
);

-- Seeded once, with the conversions the site records itself, so a goal the
-- team removes stays removed.
insert into analytics_goals (label, match_kind, match)
select g.label, 'event', g.match from (
  values
    ('Order placed', 'order_placed'),
    ('MNDA signed', 'mnda_signed'),
    ('Newsletter sign-up', 'newsletter_subscribed'),
    ('Account registered', 'account_registered'),
    ('Engineer requested', 'engineer_requested')
) as g (label, match)
where not exists (select 1 from analytics_goals);

-- News posts and changelog entries were once grouped under /news/[slug] and
-- /changelog/[slug]; each is its own page, so its route is its path. Runs on
-- every migrate but only touches rows still carrying the old route.
update analytics_events
set route = path
where route in ('/news/[slug]', '/changelog/[slug]');

-- Data center policy tracker, behind the deck's states slide: every statewide
-- bill or order, local pause and state grid approval gate the team follows.
-- Loaded from the dated snapshots in db/policy/ by `npm run policy:import`,
-- which matches rows on `key` (e.g. local:OH:brimfield-township), so a re-run
-- updates rather than duplicates. `status` is the latest observation; the
-- history below keeps every one. `gate` grades a grid gate: 'paused' where
-- hookups are halted or capped, 'signoff' where a state commission must
-- approve large-load terms first.
create table if not exists policy_measures (
  id uuid primary key default gen_random_uuid(),
  key text not null unique,
  level text not null check (level in ('state', 'local')),
  kind text not null check (kind in ('moratorium', 'incentive_pause', 'land_pause', 'grid_gate')),
  state char(2) not null,
  jurisdiction text not null,
  jurisdiction_type text check (
    jurisdiction_type in (
      'state', 'county', 'city', 'town', 'township', 'village', 'parish', 'borough', 'city_county', 'municipality'
    )
  ),
  body text,
  instrument text,
  threshold_mw numeric(10, 2),
  status text not null check (
    status in (
      'in_effect', 'pending', 'proposed', 'failed', 'vetoed', 'expired', 'replaced', 'rescinded', 'rejected', 'enjoined'
    )
  ),
  gate text check (gate in ('paused', 'signoff')),
  adopted_on date,
  ends_on date,
  note text,
  source_url text,
  confidence text check (confidence in ('high', 'medium', 'low')),
  first_seen_on date not null,
  last_seen_on date not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check ((kind = 'grid_gate') = (gate is not null))
);

create index if not exists policy_measures_level_kind_idx on policy_measures (level, kind, state);
create index if not exists policy_measures_state_idx on policy_measures (state);

-- Each measure's status over time: a row when the import first sees it and
-- whenever its status or end date changes. Re-importing a snapshot corrects
-- that date's row rather than adding one.
create table if not exists policy_measure_history (
  id bigint generated always as identity primary key,
  measure_id uuid not null references policy_measures (id) on delete cascade,
  observed_on date not null,
  status text not null,
  ends_on date,
  note text,
  source_url text,
  recorded_at timestamptz not null default now(),
  unique (measure_id, observed_on)
);

-- Headline figures over time, one row per metric per date the publisher
-- reported it (e.g. ercot_large_load_queue_gw), from the same snapshots.
create table if not exists policy_metrics (
  observed_on date not null,
  metric text not null,
  value numeric not null,
  unit text,
  source_url text,
  recorded_at timestamptz not null default now(),
  primary key (observed_on, metric)
);

-- ZODE pod chassis designs, edited in the portal's Chassis app by the ZODE
-- team. A design is its drawing set's data: parts catalog, BOM, racks, pods,
-- electrical, cooling and site (src/features/chassis/model/schema.ts), kept
-- whole as JSON. Every save is a new version, so any version can be reopened,
-- exported or sent to a deployment again; `version` is the latest. The REV in
-- a drawing's title block is the design's own, set in its data.
create table if not exists chassis_designs (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  version integer not null default 1 check (version > 0),
  -- Set by scripts/import-chassis.mjs, so a seeded design is imported once.
  seed_key text unique,
  created_by bigint references users (id),
  updated_by bigint references users (id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz
);

create table if not exists chassis_design_versions (
  design_id uuid not null references chassis_designs (id) on delete cascade,
  version integer not null check (version > 0),
  data jsonb not null,
  note text,
  created_by bigint references users (id),
  created_at timestamptz not null default now(),
  primary key (design_id, version)
);

-- A quote written from a chassis design version by the Chassis app's "Send
-- to deployment": one per design per deployment, its items the version's BOM
-- for one set of pods, under each pod's sections. Sending again rewrites it
-- in place, items keeping their ids, so BOM lines picked from it stay linked.
alter table deployment_quotes add column if not exists chassis_design_id uuid
  references chassis_designs (id) on delete set null;
alter table deployment_quotes add column if not exists chassis_version integer;

create unique index if not exists deployment_quotes_chassis_idx
  on deployment_quotes (deployment_id, chassis_design_id) where chassis_design_id is not null;

-- Retain the pre-upgrade CORE allocations for backup, not active costing.
alter table deployment_bom_lines add column if not exists superseded_at timestamptz;

-- Self-reported deck addresses are not accounts or room memberships.
create table if not exists deck_sessions (
  id uuid primary key default gen_random_uuid(),
  token_hash text unique not null,
  email text not null check (length(email) between 3 and 254),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '24 hours'
);
create index if not exists deck_sessions_email_idx on deck_sessions (email);

-- Each visible page opening gets a visit ID; retries reuse the same event ID.
create table if not exists deck_intervals (
  session_id uuid not null references deck_sessions(id) on delete cascade,
  visit_id uuid not null,
  event_id uuid not null,
  slide_id text not null,
  started_ms bigint not null,
  ended_ms bigint not null check (ended_ms - started_ms between 0 and 15000),
  received_at timestamptz not null default now(),
  primary key (session_id, event_id)
);
