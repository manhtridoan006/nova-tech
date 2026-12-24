USE nova_tech;

-- Chạy được trên MySQL và MariaDB, kể cả khi đã chạy trước đó.
SET @ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products' AND COLUMN_NAME = 'description'),
    'SELECT 1', 'ALTER TABLE products ADD COLUMN description TEXT NULL'
);
PREPARE add_product_column FROM @ddl;
EXECUTE add_product_column;
DEALLOCATE PREPARE add_product_column;

SET @ddl = IF(
    EXISTS (SELECT 1 FROM information_schema.COLUMNS
        WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'products' AND COLUMN_NAME = 'specifications'),
    'SELECT 1', 'ALTER TABLE products ADD COLUMN specifications TEXT NULL'
);
PREPARE add_product_column FROM @ddl;
EXECUTE add_product_column;
DEALLOCATE PREPARE add_product_column;
