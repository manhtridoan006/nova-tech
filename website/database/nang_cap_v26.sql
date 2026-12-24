CREATE TABLE IF NOT EXISTS store_admin_mfa (
 user_id INT UNSIGNED PRIMARY KEY,
 secret_box VARCHAR(255) NOT NULL,
 recovery_hashes TEXT NOT NULL,
 last_step BIGINT NOT NULL DEFAULT -1,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS store_login_sessions (
 token_hash CHAR(64) PRIMARY KEY,
 user_id INT UNSIGNED NOT NULL,
 device VARCHAR(180) NOT NULL,
 started_at DATETIME NOT NULL,
 seen_at DATETIME NOT NULL,
 expires_at DATETIME NOT NULL,
 KEY login_user_expiry(user_id, expires_at),
 KEY login_expiry(expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
