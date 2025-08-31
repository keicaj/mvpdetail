import { Client } from 'pg';
import { randomUUID } from 'crypto';

async function main(){
  const url = process.env.DATABASE_URL || 'postgres://postgres:postgres@localhost:5432/postgres';
  const pg = new Client({ connectionString: url });
  await pg.connect();

  // Basic schema subset for quick start (workshop, app_user, workshop_member, client, vehicle, order, stage, stage_template, media)
  await pg.query(`
  DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'order_status') THEN
      CREATE TYPE order_status AS ENUM ('DRAFT','IN_PROGRESS','READY','DELIVERED','CANCELLED');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'stage_status') THEN
      CREATE TYPE stage_status AS ENUM ('PENDING','ACTIVE','DONE');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'media_type') THEN
      CREATE TYPE media_type AS ENUM ('photo','video','timelapse');
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'transcode_status') THEN
      CREATE TYPE transcode_status AS ENUM ('queued','processing','done','failed');
    END IF;
  END $$;

  CREATE TABLE IF NOT EXISTS workshop (
    id uuid primary key,
    name text not null,
    slug text unique,
    timezone text default 'Europe/Warsaw',
    owner_user_id uuid not null,
    created_at timestamptz default now()
  );

  CREATE TABLE IF NOT EXISTS app_user (
    id uuid primary key,
    full_name text,
    email text unique,
    phone text,
    created_at timestamptz default now()
  );

  CREATE TABLE IF NOT EXISTS workshop_member (
    workshop_id uuid references workshop(id) on delete cascade,
    user_id uuid references app_user(id) on delete cascade,
    role text not null,
    primary key (workshop_id, user_id)
  );

  CREATE TABLE IF NOT EXISTS client (
    id uuid primary key,
    workshop_id uuid not null references workshop(id) on delete cascade,
    name text not null,
    email text,
    phone text,
    consent_video boolean default false,
    consent_social boolean default false,
    created_at timestamptz default now()
  );

  CREATE TABLE IF NOT EXISTS vehicle (
    id uuid primary key,
    workshop_id uuid not null references workshop(id) on delete cascade,
    client_id uuid not null references client(id) on delete cascade,
    make text,
    model text,
    plate text,
    vin text
  );

  CREATE TABLE IF NOT EXISTS "order" (
    id uuid primary key,
    workshop_id uuid not null references workshop(id) on delete cascade,
    client_id uuid not null references client(id) on delete restrict,
    vehicle_id uuid not null references vehicle(id) on delete restrict,
    status order_status not null default 'IN_PROGRESS',
    eta timestamptz,
    secret_token text not null unique,
    secret_expires_at timestamptz,
    created_at timestamptz default now()
  );

  CREATE TABLE IF NOT EXISTS stage (
    id uuid primary key,
    workshop_id uuid not null references workshop(id) on delete cascade,
    order_id uuid not null references "order"(id) on delete cascade,
    name text not null,
    order_index integer not null,
    status stage_status not null default 'PENDING',
    progress smallint default 0
  );

  CREATE TABLE IF NOT EXISTS stage_template (
    id uuid primary key,
    workshop_id uuid not null references workshop(id) on delete cascade,
    name text not null,
    order_index integer not null
  );

  CREATE TABLE IF NOT EXISTS media (
    id uuid primary key,
    workshop_id uuid not null references workshop(id) on delete cascade,
    order_id uuid not null references "order"(id) on delete cascade,
    stage_id uuid references stage(id) on delete set null,
    type media_type not null,
    mime text,
    url_public text,
    url_original text,
    transcode transcode_status default 'queued',
    created_at timestamptz default now()
  );

  CREATE OR REPLACE FUNCTION gen_secret_token() RETURNS text AS $$
    SELECT replace(encode(gen_random_bytes(16), 'base64'), '/', '_');
  $$ LANGUAGE SQL;
  `);

  const wsId = randomUUID();
  const userId = randomUUID();
  await pg.query(`insert into workshop(id,name,owner_user_id) values ($1,$2,$3)`,[wsId,'Demo Studio',userId]);
  await pg.query(`insert into app_user(id,full_name,email) values ($1,$2,$3)`,[userId,'Owner Demo','owner@example.com']);
  await pg.query(`insert into workshop_member(workshop_id,user_id,role) values ($1,$2,'OWNER')`,[wsId,userId]);

  const stages = ['Inspekcja','Mycie / Dekontaminacja','Korekta lakieru','Ochrona','Finalizacja / QA'];
  for (let i=0;i<stages.length;i++){
    await pg.query(`insert into stage_template(id,workshop_id,name,order_index) values ($1,$2,$3,$4)`,
      [randomUUID(), wsId, stages[i], i+1]);
  }

  const clientId = randomUUID();
  const vehicleId = randomUUID();
  const orderId = randomUUID();
  await pg.query(`insert into client(id,workshop_id,name,email,phone) values ($1,$2,'Jan Kowalski','jan@example.com','+48123123123')`,
    [clientId,wsId]);
  await pg.query(`insert into vehicle(id,workshop_id,client_id,make,model,plate) values ($1,$2,$3,'BMW','G30','SB-TEST')`,
    [vehicleId,wsId,clientId]);
  await pg.query(`insert into "order"(id,workshop_id,client_id,vehicle_id,status,secret_token,secret_expires_at) values ($1,$2,$3,$4,'IN_PROGRESS',gen_secret_token(), now() + interval '6 months')`,
    [orderId,wsId,clientId,vehicleId]);
  await pg.query(`insert into stage(id,workshop_id,order_id,name,order_index,status,progress)
                  select gen_random_uuid(), $1, $2, name, order_index, 'PENDING', 0 from stage_template where workshop_id=$1 order by order_index`,
    [wsId, orderId]);

  console.log("Seed OK. Workshop:", wsId, "Order:", orderId);
  await pg.end();
}

main().catch(e=>{ console.error(e); process.exit(1); });
