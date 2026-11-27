drop table if exists multiverses;
create table multiverses(
    id integer primary key,
    user integer not null references users(id) on delete cascade,
    name text not null check (length(name) <= 15)
) strict;

drop table if exists timelines;
create table timelines(
    id integer primary key,
    multiverse integer not null references multiverses(id) on delete cascade,

    creation integer not null,
    name text not null check (length(name) <= 15),

    -- Must change the root step before you can delete it
    root integer not null references timesteps(id) on delete restrict
) strict;

drop table if exists timesteps;
create table timesteps(
    id integer primary key,
    next integer references timesteps(id) on delete restrict,
    forkedFrom integer references timesteps(id) on delete restrict,
    instance_save text not null,
    instance_nw decimal not null,
    created integer not null
) strict;

drop table if exists users;
create table users(
    id text primary key check(length(id) = 12),
    nickname text not null check (length(nickname) <= 15),
    net_worth decimal not null
) strict;
