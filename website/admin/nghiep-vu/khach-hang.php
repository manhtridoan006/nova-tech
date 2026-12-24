<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function admin_customers(): array
{
    return sql("SELECT id, name, email, created_at FROM users WHERE role = 'customer' ORDER BY created_at DESC")->fetchAll();
}
