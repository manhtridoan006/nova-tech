<?php
declare(strict_types=1);
defined('STORE_MODULE') || exit;
account_schema();
$states = ['pending'=>'Chờ duyệt','approved'=>'Đã duyệt','rejected'=>'Từ chối','resolved'=>'Đã xử lý'];
$steps = ['pending'=>['approved','rejected'],'approved'=>['resolved','rejected']];
if ($isPost) {
    $id = int_field($input['id'] ?? null,1,2147483647,'Yêu cầu');
    $reply = text_field($input,'reply','Phản hồi cho khách',2000);
    $next = text_field($input,'status','Trạng thái',20);
    $current = sql('SELECT status FROM return_requests WHERE id=?',[$id])->fetchColumn();
    if (!in_array($next,$steps[$current] ?? [],true)) fail('Trạng thái không hợp lệ hoặc đã được cập nhật.',409);
    if (!sql('UPDATE return_requests SET status=?, reply=? WHERE id=? AND status=?',[$next,$reply,$id,$current])->rowCount()) {
        fail('Có thay đổi đồng thời. Vui lòng tải lại trang.',409);
    }
    echo '<p class="account-info" role="status">Đã cập nhật yêu cầu #'.$id.'.</p>';
}
$rows = sql("SELECT r.id,r.order_id,r.reason,r.kind,r.status,r.reply,r.created_at,u.name,u.email
    FROM return_requests r JOIN users u ON u.id=r.user_id WHERE r.status<>'uploading'
    ORDER BY FIELD(r.status,'pending','approved','rejected','resolved'),r.id DESC")->fetchAll();
?>
<div class="panel-heading"><h2>Yêu cầu đổi và trả hàng</h2><span class="pill purple"><?= count($rows) ?> yêu cầu</span></div>
<?php if (!$rows): ?><p class="empty">Chưa có yêu cầu đổi trả.</p><?php endif ?>
<?php foreach ($rows as $r):
    $link = 'api.php?action=return-video&amp;id='.(int)$r['id']; ?>
<details class="return-case">
    <summary><strong><?= $r['kind']==='exchange'?'Đổi hàng':'Trả hàng' ?> · #NVT-<?= sprintf('%04d',$r['order_id']) ?></strong>
        <?= e($r['name']) ?> · <?= e($r['created_at']) ?> <span class="pill purple"><?= e($states[$r['status']]) ?></span>
    </summary>
    <p><?= e($r['email']) ?> · Yêu cầu #<?= (int)$r['id'] ?></p>
    <p><?= nl2br(e($r['reason'])) ?></p>
    <video controls preload="none" playsinline src="<?= $link ?>"></video>
    <a class="order-link" href="<?= $link ?>" target="_blank" rel="noopener">Mở video khui hàng</a>
    <?php if ($r['reply']): ?><p>Phản hồi đã gửi · <?= e($r['reply']) ?></p><?php endif ?>
    <?php if (isset($steps[$r['status']])): ?>
        <form class="shop-form" method="post" data-confirm="Gửi kết quả này đến khách hàng?">
            <input type="hidden" name="id" value="<?= (int)$r['id'] ?>">
            <label>Kết quả<select name="status" required>
                <option value="">Chọn kết quả</option>
                <?php foreach ($steps[$r['status']] as $option): ?>
                    <option value="<?= e($option) ?>"><?= e($states[$option]) ?></option>
                <?php endforeach ?>
            </select></label>
            <label>Phản hồi cho khách<textarea name="reply" maxlength="2000" required></textarea></label>
            <button class="button button-purple" type="submit">Lưu và phản hồi</button>
        </form>
    <?php endif ?>
</details>
<?php endforeach ?>
