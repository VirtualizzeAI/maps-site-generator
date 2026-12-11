begin;
create table if not exists public.site_lab_tests (
 id uuid primary key, organization_id uuid not null references public.organizations(id) on delete cascade,
 created_by uuid not null references public.profiles(id) on delete restrict, request_id uuid not null,
 name text not null check(char_length(name) between 2 and 160), niche text not null check(char_length(niche) between 2 and 120),
 city text not null check(char_length(city) between 2 and 160), model text not null check(char_length(model) between 1 and 120),
 prompt text not null check(char_length(prompt) between 20 and 20000), effective_prompt text,generation_input text,
 status text not null check(status in ('queued','running','completed','failed')),stage text not null,
 usage jsonb,error_message text,engine_version integer not null default 4,
 created_at timestamptz not null default now(),updated_at timestamptz not null default now(),started_at timestamptz,finished_at timestamptz,
 unique(id,organization_id),unique(organization_id,request_id)
);
create unique index if not exists site_lab_one_active_per_org on public.site_lab_tests(organization_id) where status in ('queued','running');
create index if not exists site_lab_history on public.site_lab_tests(organization_id,created_at desc,id desc);
create table if not exists public.site_lab_artifacts (
 test_id uuid primary key,organization_id uuid not null,
 html text not null check(octet_length(html)<=184320),assets jsonb not null,
 foreign key(test_id,organization_id) references public.site_lab_tests(id,organization_id) on delete cascade
);
alter table public.site_lab_tests enable row level security;
alter table public.site_lab_artifacts enable row level security;
revoke all on public.site_lab_tests,public.site_lab_artifacts from anon,authenticated;
comment on table public.site_lab_artifacts is 'Prévia privada do laboratório; acesso autenticado somente pela API, nunca pelo diretório público /generated.';
commit;
