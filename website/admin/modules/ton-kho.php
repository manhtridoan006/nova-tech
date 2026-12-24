<?php
declare(strict_types=1);
defined('STORE_MODULE') || exit;

// Mẫu chỉ đọc. Hệ thống đã kiểm tra quyền admin trước khi vào đây.
$filter = text_field($input, 'loc', 'Bộ lọc', 10, true) ?: 'all';
$filters = ['all' => 'Tất cả', 'low' => 'Sắp hết (1–4)', 'empty' => 'Hết hàng'];
if (!isset($filters[$filter])) {
    fail('Bộ lọc không hợp lệ.');
}
$rows = sql('SELECT id, sku, name, stock FROM products WHERE active = 1 ORDER BY stock, name')->fetchAll();
$counts = ['all' => count($rows), 'empty' => 0, 'low' => 0];
$visible = [];
foreach ($rows as $row) {
    $qty = (int) $row['stock'];
    $state = $qty === 0 ? 'empty' : ($qty < 5 ? 'low' : 'ok');
    if ($state !== 'ok') {
        $counts[$state]++;
    }
    if ($filter === 'all' || $state === $filter) {
        $visible[] = $row;
    }
}
$total = count($visible);
$pages = max(1, (int)ceil($total/10));
$page = min($pages,int_field($input['trang'] ?? 1,1,1000000,'Trang'));
$offset = ($page-1)*10;
$visible = array_slice($visible,$offset,10);
?>
<div class="panel-heading">
    <div><h2>Kho hàng</h2><p>Chỉ tính các sản phẩm đang hiển thị tại cửa hàng.</p></div>
    <span class="pill purple"><?= (int) array_sum(array_column($rows, 'stock')) ?> sản phẩm trong kho</span>
</div>
<form method="get" class="order-tabs" aria-label="Lọc tồn kho">
    <?php foreach ($filters as $key => $label): ?>
        <button type="submit" name="loc" value="<?= e($key) ?>" class="order-tab"
                aria-pressed="<?= $key === $filter ? 'true' : 'false' ?>">
            <?= e($label) ?> <span class="tab-count"><?= $counts[$key] ?></span>
        </button>
    <?php endforeach ?>
</form>
<?php if (!$visible): ?>
    <p class="empty">Không có sản phẩm phù hợp.</p>
<?php else: ?>
    <div class="table-wrap">
        <table aria-label="Tồn kho theo sản phẩm">
            <thead><tr><th>SKU</th><th>Sản phẩm</th><th>Còn lại</th><th>Thao tác</th></tr></thead>
            <tbody>
            <?php foreach ($visible as $row): ?>
                <tr>
                    <td><?= e($row['sku']) ?></td>
                    <td><?= e($row['name']) ?></td>
                    <td><span class="pill <?= (int) $row['stock'] < 5 ? 'amber' : 'green' ?>"><?= (int) $row['stock'] ?></span></td>
                    <td><a class="order-link" href="quan-ly-san-pham.html?id=<?= (int) $row['id'] ?>">Sửa sản phẩm</a></td>
                </tr>
            <?php endforeach ?>
            </tbody>
        </table>
    </div>
    <form method="get" class="pagination-bar inventory-pagination" aria-label="Phân trang tồn kho">
        <input type="hidden" name="loc" value="<?= e($filter) ?>">
        <span class="pager-count">Hiển thị <?= $offset+1 ?>–<?= min($offset+10,$total) ?> / <?= $total ?> sản phẩm</span>
        <?php if ($pages>1): ?>
        <div class="pager-buttons">
            <button type="submit" name="trang" value="<?= $page-1 ?>" aria-label="Trang trước" <?= $page===1?'disabled':'' ?>>‹</button>
            <?php for ($n=max(1,$page-3);$n<=min($pages,$page+3);$n++): ?>
                <button type="submit" name="trang" value="<?= $n ?>" aria-label="Trang <?= $n ?>" <?= $page===$n?'aria-current="page"':'' ?>><?= $n ?></button>
            <?php endfor ?>
            <button type="submit" name="trang" value="<?= $page+1 ?>" aria-label="Trang sau" <?= $page===$pages?'disabled':'' ?>>›</button>
        </div>
        <?php endif ?>
    </form>
<?php endif ?>
