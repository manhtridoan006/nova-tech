CREATE TABLE IF NOT EXISTS store_auth_limits (
    key_hash CHAR(64) CHARACTER SET ascii COLLATE ascii_bin NOT NULL PRIMARY KEY,
    attempts INT UNSIGNED NOT NULL DEFAULT 0,
    expires_at DATETIME NOT NULL,
    INDEX idx_auth_expiry (expires_at)
) ENGINE=InnoDB;
