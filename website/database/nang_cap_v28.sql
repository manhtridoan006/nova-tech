CREATE TABLE IF NOT EXISTS store_suppliers (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 code VARCHAR(40) NOT NULL UNIQUE,
 name VARCHAR(160) NOT NULL,
 phone VARCHAR(32) NOT NULL DEFAULT '',
 email VARCHAR(190) NOT NULL DEFAULT '',
 note VARCHAR(500) NOT NULL DEFAULT '',
 active TINYINT NOT NULL DEFAULT 1,
 revision INT UNSIGNED NOT NULL DEFAULT 1,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
 INDEX supplier_active_name(active,name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS store_purchase_orders (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 supplier_id INT UNSIGNED NOT NULL,
 supplier_name VARCHAR(160) NOT NULL,
 request_key CHAR(32) NOT NULL UNIQUE,
 request_hash CHAR(64) NOT NULL,
 status ENUM('draft','received','cancelled') NOT NULL DEFAULT 'draft',
 total BIGINT UNSIGNED NOT NULL,
 note VARCHAR(500) NOT NULL DEFAULT '',
 created_by INT UNSIGNED NOT NULL,
 received_by INT UNSIGNED NULL,
 created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 received_at DATETIME NULL,
 cancelled_at DATETIME NULL,
 INDEX purchase_status_created(status,created_at),
 INDEX purchase_received_at(received_at),
 FOREIGN KEY(supplier_id) REFERENCES store_suppliers(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS store_purchase_items (
 purchase_id INT UNSIGNED NOT NULL,
 product_id INT UNSIGNED NOT NULL,
 sku VARCHAR(40) NOT NULL,
 product_name VARCHAR(160) NOT NULL,
 quantity INT UNSIGNED NOT NULL,
 unit_cost INT UNSIGNED NOT NULL,
 stock_before INT UNSIGNED NULL,
 stock_after INT UNSIGNED NULL,
 PRIMARY KEY(purchase_id,product_id),
 FOREIGN KEY(purchase_id) REFERENCES store_purchase_orders(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
