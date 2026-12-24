<?php
declare(strict_types=1);
defined('STORE_API') || exit;

require_once STORE_ROOT . '/dung-chung/php/san-pham.php';
require_once STORE_ROOT . '/admin/nghiep-vu/anh-san-pham.php';

function save_product(array $data): int
{
    $id = int_field($data['id'] ?? 0, 0, 2147483647, 'Mã sản phẩm');
    $sku = text_field($data, 'sku', 'SKU', 40);
    $name = text_field($data, 'name', 'Tên sản phẩm', 160);
    $brand = text_field($data, 'brand', 'Hãng', 100);
    $category = text_field($data, 'category', 'Danh mục', 50);
    if (!in_array($category, CATEGORIES, true)) {
        fail('Danh mục không hợp lệ.');
    }
    $price = int_field($data['price'] ?? null, 1, 2000000000, 'Giá bán');
    $oldPrice = ($data['old_price'] ?? '') === '' ? null : int_field($data['old_price'], $price, 2000000000, 'Giá cũ');
    $stock = int_field($data['stock'] ?? null, 0, 1000000, 'Tồn kho');
    $image = resolve_product_image(text_field($data, 'image', 'Ảnh', 255, true));
    $badge = text_field($data, 'badge', 'Nhãn', 30, true);
    $active = int_field($data['active'] ?? 0, 0, 1, 'Trạng thái');
    $description = array_key_exists('description', $data) ? text_field($data, 'description', 'Thông tin máy', 3000, true) : null;
    $specifications = array_key_exists('specifications', $data) ? text_field($data, 'specifications', 'Cấu hình', 2000, true) : null;
    $values = [$sku, $name, $brand, $category, $price, $oldPrice, $stock, $image, $badge, $active, $description, $specifications];
    try {
        if ($id) {
            $originalStock = int_field($data['original_stock'] ?? null, 0, 2147483647, 'Tồn kho ban đầu');
            if ($stock === $originalStock) {
                unset($values[6]);
                $values = array_values($values);
                $values[] = $id;
                $updated = sql('UPDATE products SET sku=?, name=?, brand=?, category=?, price=?, old_price=?, image=?, badge=?, active=?, description=COALESCE(?, description), specifications=COALESCE(?, specifications) WHERE id=?', $values);
            } else {
                $values[] = $id;
                $values[] = $originalStock;
                $updated = sql('UPDATE products SET sku=?, name=?, brand=?, category=?, price=?, old_price=?, stock=?, image=?, badge=?, active=?, description=COALESCE(?, description), specifications=COALESCE(?, specifications) WHERE id=? AND stock=?', $values);
            }
            if (!$updated->rowCount()) {
                if (!sql('SELECT id FROM products WHERE id = ?', [$id])->fetchColumn()) {
                    fail('Không tìm thấy sản phẩm.', 404);
                }
                if ($stock !== $originalStock) {
                    fail('Tồn kho đã thay đổi. Tải lại danh sách rồi sửa sản phẩm.', 409);
                }
            }
            return $id;
        } else {
            sql('INSERT INTO products (sku,name,brand,category,price,old_price,stock,image,badge,active,description,specifications) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)', $values);
            return (int) db()->lastInsertId();
        }
    } catch (PDOException $error) {
        if (duplicate_key($error)) {
            fail('SKU này đã được sử dụng.', 409);
        }
        throw $error;
    }
}

function delete_product(int $id): void
{
    $exists = sql('SELECT id FROM products WHERE id = ?', [$id])->fetchColumn();
    if (!$exists) {
        fail('Không tìm thấy sản phẩm.', 404);
    }
    $used = (int) sql('SELECT COUNT(*) FROM order_items WHERE product_id = ?', [$id])->fetchColumn();
    if ($used > 0) {
        fail('Sản phẩm này đã phát sinh đơn hàng nên không thể xóa vĩnh viễn. Hãy dùng chức năng Ẩn sản phẩm để bảo toàn lịch sử đơn hàng.', 409);
    }
    sql('DELETE FROM products WHERE id = ?', [$id]);
}

switch ($action) {
    case 'admin-product':
        respond(['product' => product_detail(int_field($_GET['id'] ?? null, 1, 2147483647, 'Mã sản phẩm'), true)]);
        break;
    case 'save-product':
        respond(['ok' => true, 'id' => save_product($data)]);
        break;
    case 'archive-product':
        sql('UPDATE products SET active = 0 WHERE id = ?', [int_field($data['id'] ?? null, 1, 2147483647, 'Mã sản phẩm')]);
        respond(['ok' => true]);
        break;
    case 'delete-product':
        delete_product(int_field($data['id'] ?? null, 1, 2147483647, 'Mã sản phẩm'));
        respond(['ok' => true]);
        break;
}
fail('Không tìm thấy chức năng.', 404);
