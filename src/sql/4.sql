-- Create user if doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'chronoplan_dev') THEN
    CREATE USER chronoplan_dev WITH PASSWORD 'chronoplan_secret';
  END IF;
END $$;

-- Create database if doesn't exist
CREATE DATABASE chronoplan OWNER chronoplan_dev;

-- Grant privileges
GRANT ALL PRIVILEGES ON DATABASE chronoplan TO chronoplan_dev;