-- Supabase Schema for Event Manager App
-- Run this in Supabase SQL editor

-- Users/Profiles
create table profiles (
  id uuid primary key default uuid_generate_v4(),
  email text unique not null,
  name text,
  phone text,
  role text check (role in ('partner', 'admin')) default 'partner',
  referral_count integer default 0,
  tier text check (tier in ('bronze', 'silver', 'gold')) default 'bronze',
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Referral Tracking
create table referrals (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(id) not null,
  referred_email text not null,
  referral_code text unique,
  status text check (status in ('pending', 'converted', 'expired')) default 'pending',
  reward_rate numeric check (reward_rate >= 0 and reward_rate <= 1) default 0.05,
  credits_awarded numeric default 0,
  converted_booking_id uuid references bookings(id),
  created_at timestamp with time zone default now(),
  expires_at timestamp with time zone,
  
  created_by uuid references profiles(id),
  created_by_user uuid references profiles(id)
);

-- Service Providers (for aggregator)
create table service_providers (
  id uuid primary key default uuid_generate_v4(),
  name text not null,
  category text,
  contact text,
  rating numeric default 0,
  description text,
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Availability Slots
create table availability_slots (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references profiles(id) not null,
  date date not null,
  start_time text not null,
  end_time text not null,
  created_at timestamp with time zone default now()
);

-- Bookings
create table bookings (
  id uuid primary key default uuid_generate_v4(),
  provider_id uuid references profiles(id) not null,
  partner_id uuid references profiles(id) not null,
  date date not null,
  start_time text not null,
  end_time text not null,
  status text check (status in ('pending', 'confirmed', 'cancelled', 'completed')) default 'pending',
  total_amount numeric not null,
  referral_id uuid references referrals(id),
  created_at timestamp with time zone default now(),
  updated_at timestamp with time zone default now()
);

-- Service Requests
create table service_requests (
  id uuid primary key default uuid_generate_v4(),
  booking_id uuid references bookings(id),
  provider_id uuid references profiles(id) not null,
  requester_id uuid references profiles(id) not null,
  status text check (status in ('open', 'accepted', 'rejected', 'modified')) default 'open',
  message text,
  created_at timestamp with time zone default now(),
  responded_at timestamp with time zone
);

-- Enable RLS (Row Level Security)
alter table profiles enable row level security;
alter table referrals enable row level security;
alter table availability_slots enable row level security;
alter table bookings enable row level security;
alter table service_requests enable row level security;

-- RLS Policies
create policy "Users can read own profile" on profiles for select using (auth.uid() = id);
create policy "Users can update own profile" on profiles for update using (auth.uid() = id);

create policy "Referrals readable by owner" on referrals for select using (auth.uid() = user_id);
create policy "Referrals creatable by owner" on referrals for insert with check (auth.uid() = user_id);

create policy "Availability slots readable by owner" on availability_slots for select using (auth.uid() = user_id);
create policy "Availability slots manageable by owner" on availability_slots for all using (auth.uid() = user_id);

create policy "Bookings readable by participants" on bookings for select using (auth.uid() = provider_id or auth.uid() = partner_id);
create policy "Bookings manageable by provider" on bookings for all using (auth.uid() = provider_id);

create policy "Service requests readable by provider" on service_requests for select using (auth.uid() = provider_id);
create policy "Service requests manageable by provider" on service_requests for all using (auth.uid() = provider_id);

-- Indexes for performance
create index idx_referrals_user_id on referrals(user_id);
create index idx_bookings_provider_id on bookings(provider_id);
create index idx_bookings_partner_id on bookings(partner_id);
create index idx_service_requests_provider_id on service_requests(provider_id);
create index idx_availability_slots_user_id on availability_slots(user_id);