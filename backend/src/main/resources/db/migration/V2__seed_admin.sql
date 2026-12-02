INSERT INTO users (name, email, password_hash, role, active)
VALUES (
    'Administrator',
    'admin@gmail.com',
    '$2a$10$7gCN/EZ2yN0m/HwYoH8dR.mwS0m7yrWXVUzTrk/tK2fcpcscfHJAW',
    'ADMIN',
    TRUE
)
ON CONFLICT (email) DO NOTHING;
