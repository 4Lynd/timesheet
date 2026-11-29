CREATE TABLE users (
    id              BIGSERIAL PRIMARY KEY,
    name            VARCHAR(100) NOT NULL,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    role            VARCHAR(20) NOT NULL CHECK (role IN ('ADMIN', 'USER')),
    active          BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE projects (
    id     BIGSERIAL PRIMARY KEY,
    code   VARCHAR(50) NOT NULL UNIQUE,
    name   VARCHAR(100) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE timesheets (
    id              BIGSERIAL PRIMARY KEY,
    user_id         BIGINT NOT NULL,
    project_id      BIGINT NOT NULL,
    work_date       DATE NOT NULL,
    activity        VARCHAR(255) NOT NULL,
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0),
    notes           TEXT,
    created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_timesheets_user FOREIGN KEY (user_id) REFERENCES users(id),
    CONSTRAINT fk_timesheets_project FOREIGN KEY (project_id) REFERENCES projects(id)
);

CREATE INDEX idx_timesheets_user_work ON timesheets(user_id, work_date);
CREATE INDEX idx_timesheets_project ON timesheets(project_id);