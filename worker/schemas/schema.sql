drop table if exists multiverses;
create table multiverses(
    id integer primary key,
    user integer
        not null
        references users(id)
            on delete cascade,

    name text not null check (length(name) <= 15)
);

drop table if exists timelines;
create table timelines(
    id integer primary key,
    multiverse integer
        not null
        references multiverses(id)
            on delete cascade,

    name text check (length(name) <= 15),

    -- Must change the root step before you can delete it
    root integer
        not null
        references timesteps(id)
            on delete restrict
);

drop table if exists timesteps;
create table timesteps(
    id integer primary key,
    user integer
        not null
        references users(id)
            on delete cascade,

    name text check (length(name) <= 15),

    next integer
        unique
        references timesteps(id)
            on delete restrict,

    forkedTo integer
        unique
        references timesteps(id)
            on delete restrict,

    -- A fresh save is about 460 characters
    -- The longest save in the original hot dog clicker DB is 572 characters
    instance_save text not null,
    instance_nw decimal not null,
    created integer not null
);

drop table if exists users;
create table users(
    id integer primary key,
    nickname text not null check (length(nickname) <= 15),
    net_worth decimal not null
);
