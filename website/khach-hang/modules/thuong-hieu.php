<?php
declare(strict_types=1);
defined('STORE_MODULE') || exit;

// Mẫu công khai. Chỉ xuất dữ liệu sản phẩm đang hiển thị.
$brands = sql('SELECT brand, COUNT(*) AS total FROM products WHERE active = 1 GROUP BY brand ORDER BY brand')->fetchAll();
?>
<div class="dialog-actions">
    <?php foreach ($brands as $brand): ?>
        <a class="button product-outline" href="index.html?q=<?= rawurlencode($brand['brand']) ?>">
            <?= e($brand['brand']) ?> (<?= (int) $brand['total'] ?>)
        </a>
    <?php endforeach ?>
    <?php if (!$brands): ?><p>Chưa có thương hiệu nào.</p><?php endif ?>
</div>
