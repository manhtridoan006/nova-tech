<?php
defined('STORE_MODULE') || exit;
// Phân trang chung cho các bảng quản trị PHP.
function admin_paging(int $total, mixed $requested, int $size = 10): array {
    $last = max(1, (int)ceil($total/$size));
    $page = max(1, min($last, (int)$requested));
    return [$page, $last, ($page-1)*$size];
}
function admin_pager(int $total, int $page, int $last): void { ?>
    <div class="module-pager"><span><?=number_format($total,0,',','.')?> bản ghi · Trang <?=$page?> / <?=$last?></span>
    <form method="get" aria-label="Phân trang"><button type="submit" class="button" name="page" value="<?=max(1,$page-1)?>" <?=$page<=1?'disabled':''?>>← Trước</button><button type="submit" class="button" name="page" value="<?=min($last,$page+1)?>" <?=$page>=$last?'disabled':''?>>Sau →</button></form></div>
<?php }
