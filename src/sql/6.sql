

ALTER TABLE users OWNER TO chronoplan_dev;
ALTER TABLE accounts OWNER TO chronoplan_dev;
ALTER TABLE fixed_events OWNER TO chronoplan_dev;
ALTER TABLE tasks OWNER TO chronoplan_dev;
ALTER TABLE notifications OWNER TO chronoplan_dev;
CREATE EXTENSION IF NOT EXISTS pgcrypto;
