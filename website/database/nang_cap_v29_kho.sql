CREATE TABLE IF NOT EXISTS store_purchase_receipts (
 id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
 purchase_id INT UNSIGNED NOT NULL,
 request_key CHAR(32) NOT NULL UNIQUE,
 request_hash CHAR(64) NOT NULL,
 received_by INT UNSIGNED NOT NULL,
 received_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
 INDEX receipt_purchase(purchase_id,id),
 INDEX receipt_date(received_at),
 FOREIGN KEY(purchase_id) REFERENCES store_purchase_orders(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
CREATE TABLE IF NOT EXISTS store_purchase_receipt_items (
 receipt_id INT UNSIGNED NOT NULL,
 product_id INT UNSIGNED NOT NULL,
 quantity INT UNSIGNED NOT NULL,
 unit_cost INT UNSIGNED NOT NULL,
 stock_before INT UNSIGNED NOT NULL,
 stock_after INT UNSIGNED NOT NULL,
 PRIMARY KEY(receipt_id,product_id),
 FOREIGN KEY(receipt_id) REFERENCES store_purchase_receipts(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
