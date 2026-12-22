-- Version 001: the tables sign-in needs. See 02_Specification/sign-in.md, part 6.
-- Run by scripts/db-apply.mjs with the database owner's account. It holds no row, no address and no secret.

-- The app's permissions. This role cannot sign in. The owner makes a sign-in account that belongs to it.
-- It does not own the tables and cannot bypass row security, so it cannot switch the household rules off.
do $$
begin
  if not exists (select 1 from pg_roles where rolname = 'fledge_app') then
    create role fledge_app nologin;
  end if;
end
$$;

create table households (
  id uuid primary key default gen_random_uuid(),
  name text check (name is null or length(btrim(name)) > 0),
  currency text not null default 'USD',
  created_at timestamptz not null default now()
);

-- One row for each person who has signed in. Sign-in's library reads and writes it. No password and no picture.
create table people (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  email_verified boolean not null default false,
  last_signed_in_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table household_members (
  household_id uuid not null references households (id) on delete cascade,
  person_id uuid not null references people (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (household_id, person_id)
);

-- The invitation list (R3). One address joins one household. Capital letters make no difference.
create table invitations (
  id uuid primary key default gen_random_uuid(),
  email text not null check (email = btrim(email) and position('@' in email) > 1),
  household_id uuid not null references households (id) on delete cascade,
  invited_by uuid references people (id) on delete set null,
  created_at timestamptz not null default now(),
  accepted_at timestamptz
);
create unique index invitations_email_key on invitations (lower(email));

-- The three tables below belong to the sign-in library. Their columns were read from Better Auth 1.7.31.

-- R28: a session keeps no network address and no browser description. The database refuses a row that has one.
create table sessions (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references people (id) on delete cascade,
  token text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  ip_address text check (ip_address is null),
  user_agent text check (user_agent is null)
);
create index sessions_person_id_idx on sessions (person_id);

-- R1 and R18: no password and no token from Google is kept. The database refuses a row that has one.
create table linked_accounts (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references people (id) on delete cascade,
  provider text not null,
  account_id text not null,
  access_token text check (access_token is null),
  refresh_token text check (refresh_token is null),
  id_token text check (id_token is null),
  access_token_expires_at timestamptz check (access_token_expires_at is null),
  refresh_token_expires_at timestamptz check (refresh_token_expires_at is null),
  scope text check (scope is null),
  password text check (password is null),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (provider, account_id)
);
create index linked_accounts_person_id_idx on linked_accounts (person_id);

create table verifications (
  id uuid primary key default gen_random_uuid(),
  identifier text not null,
  value text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index verifications_identifier_idx on verifications (identifier);

-- R7: each refusal, with the address, the time and the reason. R26 removes a row after 30 days.
create table refused_sign_ins (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  refused_at timestamptz not null default now(),
  reason text not null check (reason in ('not_on_list', 'not_verified'))
);
create index refused_sign_ins_refused_at_idx on refused_sign_ins (refused_at);

-- Who is asking. The app sets this for one transaction, after it has checked the session.
create function current_person() returns uuid
  language sql stable
  set search_path = pg_catalog
  as $$ select nullif(current_setting('fledge.person_id', true), '')::uuid $$;

-- What keeps households apart: the database returns only the rows of a household the person belongs to.
alter table households enable row level security;
alter table household_members enable row level security;

create policy members_read_their_memberships on household_members
  for select to fledge_app
  using (person_id = current_person());

create policy members_read_their_households on households
  for select to fledge_app
  using (exists (
    select 1 from household_members m
    where m.household_id = households.id and m.person_id = current_person()
  ));

-- The sign-in steps that touch the invitation list or the refusal record.
-- The app may run them, and may not read either table.

-- R3: is this address on the invitation list?
create function invitation_exists(p_email text) returns boolean
  language sql stable security definer
  set search_path = pg_catalog, public
  as $$ select exists (select 1 from invitations where lower(email) = lower(btrim(p_email))) $$;

-- R7 and R25: record one refusal.
create function record_refused_sign_in(p_email text, p_reason text) returns void
  language sql security definer
  set search_path = pg_catalog, public
  as $$ insert into refused_sign_ins (email, reason) values (p_email, p_reason) $$;

-- Run as a session is made. False means the person's address is not on the list, so no session is made (R6, R30).
-- On the first sign-in the person joins the household the invitation names, and it is marked accepted (R12).
-- Every sign-in records its time (R5).
create function sign_in_person(p_person uuid) returns boolean
  language plpgsql security definer
  set search_path = pg_catalog, public
  as $$
declare
  v_invitation invitations%rowtype;
begin
  select i.* into v_invitation
  from invitations i join people p on lower(p.email) = lower(i.email)
  where p.id = p_person
  for update of i;
  if not found then
    return false;
  end if;
  insert into household_members (household_id, person_id)
  values (v_invitation.household_id, p_person)
  on conflict do nothing;
  if v_invitation.accepted_at is null then
    update invitations set accepted_at = now() where id = v_invitation.id;
  end if;
  update people set last_signed_in_at = now() where id = p_person;
  return true;
end
$$;

-- R26: the daily job. A refusal record goes 30 days after it was made.
create function remove_old_refused_sign_ins() returns void
  language sql security definer
  set search_path = pg_catalog, public
  as $$ delete from refused_sign_ins where refused_at < now() - interval '30 days' $$;

revoke all on function invitation_exists(text) from public;
revoke all on function record_refused_sign_in(text, text) from public;
revoke all on function sign_in_person(uuid) from public;
revoke all on function remove_old_refused_sign_ins() from public;

grant usage on schema public to fledge_app;
grant select, insert, update, delete on people, sessions, linked_accounts, verifications to fledge_app;
grant select on households, household_members to fledge_app;
grant execute on function current_person() to fledge_app;
grant execute on function invitation_exists(text) to fledge_app;
grant execute on function record_refused_sign_in(text, text) to fledge_app;
grant execute on function sign_in_person(uuid) to fledge_app;
grant execute on function remove_old_refused_sign_ins() to fledge_app;
