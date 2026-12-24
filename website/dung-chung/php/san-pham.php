<?php
declare(strict_types=1);
defined('STORE_API') || exit;

require_once __DIR__.'/flash-sale.php';
const CATEGORIES = ['Điện thoại', 'Laptop', 'Âm thanh', 'Đồng hồ', 'Phụ kiện'];

function catalog(bool $admin = false): array
{
    $where = $admin ? '' : ' WHERE active = 1';
    $rows=sql('SELECT id, sku, name, brand, category, price, old_price, stock, image, badge, active FROM products' . $where . ' ORDER BY id')->fetchAll();
    if($admin)return $rows; $prices=flash_prices(); return array_map(fn($p)=>flash_product($p,$prices),$rows);
}

function product_detail(int $id, bool $admin = false): array
{
    $product = sql('SELECT id, sku, name, brand, category, price, old_price, stock, image, badge, active, description, specifications
        FROM products WHERE id = ?' . ($admin ? '' : ' AND active = 1'), [$id])->fetch();
    if (!$product) {
        fail('Không tìm thấy sản phẩm hoặc sản phẩm đã ngừng bán.', 404);
    }
    return $admin?$product:flash_product($product,flash_prices());
}
