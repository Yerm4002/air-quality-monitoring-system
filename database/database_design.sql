CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(150) NOT NULL UNIQUE,
    password_hash TEXT NOT NULL,
    role VARCHAR(20) NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_users_role CHECK (role IN ('admin', 'scientist', 'worker'))
);

CREATE TABLE stations (
    station_id BIGSERIAL PRIMARY KEY,
    station_name VARCHAR(120) NOT NULL,
    city VARCHAR(100) NOT NULL,
    latitude DECIMAL(9,6) NOT NULL,
    longitude DECIMAL(9,6) NOT NULL,
    installation_date DATE NOT NULL,
    status VARCHAR(20) NOT NULL DEFAULT 'active',
    CONSTRAINT chk_stations_status CHECK (status IN ('active', 'inactive', 'maintenance'))
);

CREATE TABLE pollutants (
    pollutant_id BIGSERIAL PRIMARY KEY,
    name VARCHAR(20) NOT NULL UNIQUE,
    unit VARCHAR(20) NOT NULL,
    limit_value DECIMAL(10,2) NOT NULL,
    description TEXT
);

CREATE TABLE measurements (
    measurement_id BIGSERIAL PRIMARY KEY,
    station_id BIGINT NOT NULL,
    pollutant_id BIGINT NOT NULL,
    value DECIMAL(10,2) NOT NULL,
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    validation_status VARCHAR(20) NOT NULL DEFAULT 'pending',
    CONSTRAINT fk_measurements_station
        FOREIGN KEY (station_id) REFERENCES stations(station_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_measurements_pollutant
        FOREIGN KEY (pollutant_id) REFERENCES pollutants(pollutant_id)
        ON DELETE CASCADE,
    CONSTRAINT chk_measurements_validation_status
        CHECK (validation_status IN ('pending', 'accepted', 'rejected'))
);

CREATE TABLE validations (
    validation_id BIGSERIAL PRIMARY KEY,
    measurement_id BIGINT NOT NULL UNIQUE,
    validated_by BIGINT NOT NULL,
    validated_value DECIMAL(10,2),
    validation_status VARCHAR(20) NOT NULL,
    validation_time TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_validations_measurement
        FOREIGN KEY (measurement_id) REFERENCES measurements(measurement_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_validations_user
        FOREIGN KEY (validated_by) REFERENCES users(id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_validations_status
        CHECK (validation_status IN ('accepted', 'rejected'))
);

CREATE TABLE aqi_values (
    aqi_id BIGSERIAL PRIMARY KEY,
    station_id BIGINT NOT NULL,
    aqi_value INTEGER NOT NULL,
    aqi_category VARCHAR(50) NOT NULL,
    timestamp TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_aqi_station
        FOREIGN KEY (station_id) REFERENCES stations(station_id)
        ON DELETE CASCADE
);

CREATE TABLE daily_statistics (
    id BIGSERIAL PRIMARY KEY,
    station_id BIGINT NOT NULL,
    pollutant_id BIGINT NOT NULL,
    date DATE NOT NULL,
    daily_average DECIMAL(10,2) NOT NULL,
    daily_min DECIMAL(10,2) NOT NULL,
    daily_max DECIMAL(10,2) NOT NULL,
    exceedance_count INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT fk_daily_station
        FOREIGN KEY (station_id) REFERENCES stations(station_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_daily_pollutant
        FOREIGN KEY (pollutant_id) REFERENCES pollutants(pollutant_id)
        ON DELETE CASCADE,
    CONSTRAINT uq_daily_statistics UNIQUE (station_id, pollutant_id, date)
);

CREATE TABLE monthly_statistics (
    id BIGSERIAL PRIMARY KEY,
    station_id BIGINT NOT NULL,
    pollutant_id BIGINT NOT NULL,
    month INTEGER NOT NULL,
    year INTEGER NOT NULL,
    monthly_average DECIMAL(10,2) NOT NULL,
    monthly_max DECIMAL(10,2) NOT NULL,
    monthly_min DECIMAL(10,2) NOT NULL,
    CONSTRAINT fk_monthly_station
        FOREIGN KEY (station_id) REFERENCES stations(station_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_monthly_pollutant
        FOREIGN KEY (pollutant_id) REFERENCES pollutants(pollutant_id)
        ON DELETE CASCADE,
    CONSTRAINT chk_monthly_month CHECK (month BETWEEN 1 AND 12),
    CONSTRAINT uq_monthly_statistics UNIQUE (station_id, pollutant_id, month, year)
);

CREATE TABLE reports (
    report_id BIGSERIAL PRIMARY KEY,
    report_type VARCHAR(50) NOT NULL,
    file_path TEXT NOT NULL,
    generated_by BIGINT NOT NULL,
    generated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_reports_user
        FOREIGN KEY (generated_by) REFERENCES users(id)
        ON DELETE RESTRICT
);

CREATE TABLE station_status_log (
    log_id BIGSERIAL PRIMARY KEY,
    station_id BIGINT NOT NULL,
    status VARCHAR(20) NOT NULL,
    changed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    changed_by BIGINT NOT NULL,
    CONSTRAINT fk_status_log_station
        FOREIGN KEY (station_id) REFERENCES stations(station_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_status_log_user
        FOREIGN KEY (changed_by) REFERENCES users(id)
        ON DELETE RESTRICT,
    CONSTRAINT chk_status_log_status
        CHECK (status IN ('active', 'inactive', 'maintenance'))
);

CREATE TABLE alerts (
    alert_id BIGSERIAL PRIMARY KEY,
    station_id BIGINT NOT NULL,
    pollutant_id BIGINT NOT NULL,
    alert_level VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    is_resolved BOOLEAN NOT NULL DEFAULT FALSE,
    CONSTRAINT fk_alerts_station
        FOREIGN KEY (station_id) REFERENCES stations(station_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_alerts_pollutant
        FOREIGN KEY (pollutant_id) REFERENCES pollutants(pollutant_id)
        ON DELETE CASCADE,
    CONSTRAINT chk_alert_level CHECK (alert_level IN ('low', 'medium', 'high', 'critical'))
);

CREATE TABLE report_measurements (
    id BIGSERIAL PRIMARY KEY,
    report_id BIGINT NOT NULL,
    measurement_id BIGINT NOT NULL,
    CONSTRAINT fk_report_measurements_report
        FOREIGN KEY (report_id) REFERENCES reports(report_id)
        ON DELETE CASCADE,
    CONSTRAINT fk_report_measurements_measurement
        FOREIGN KEY (measurement_id) REFERENCES measurements(measurement_id)
        ON DELETE CASCADE,
    CONSTRAINT uq_report_measurement UNIQUE (report_id, measurement_id)
);

CREATE INDEX idx_measurements_station_id ON measurements(station_id);
CREATE INDEX idx_measurements_pollutant_id ON measurements(pollutant_id);
CREATE INDEX idx_measurements_timestamp ON measurements(timestamp);
CREATE INDEX idx_validations_validated_by ON validations(validated_by);
CREATE INDEX idx_aqi_values_station_id ON aqi_values(station_id);
CREATE INDEX idx_daily_statistics_station_id ON daily_statistics(station_id);
CREATE INDEX idx_monthly_statistics_station_id ON monthly_statistics(station_id);
CREATE INDEX idx_station_status_log_station_id ON station_status_log(station_id);
CREATE INDEX idx_alerts_station_id ON alerts(station_id);
CREATE INDEX idx_reports_generated_by ON reports(generated_by);

INSERT INTO pollutants (name, unit, limit_value, description) VALUES
('PM2.5', 'µg/m3', 25.00, 'Fine particulate matter with diameter less than 2.5 micrometers'),
('PM10', 'µg/m3', 50.00, 'Particulate matter with diameter less than 10 micrometers'),
('NO2', 'µg/m3', 200.00, 'Nitrogen dioxide'),
('SO2', 'µg/m3', 350.00, 'Sulfur dioxide'),
('CO', 'mg/m3', 10.00, 'Carbon monoxide'),
('O3', 'µg/m3', 100.00, 'Ozone');
