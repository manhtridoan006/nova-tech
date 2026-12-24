<?php
declare(strict_types=1);
defined('STORE_API') || exit;

function db(): PDO
{
    static $pdo;
    if (!$pdo) {
        $config = require STORE_ROOT . '/config/database.php';
        $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=utf8mb4', $config['host'], $config['port'], $config['database']);
        $options = [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ];
        $ca=getenv('STORE_DB_SSL_CA');
        if($ca!==false && $ca!==''){
            if(!is_file($ca)||!is_readable($ca)) throw new RuntimeException('Database CA unavailable.');
            $options[PDO::MYSQL_ATTR_SSL_CA]=$ca;
            $options[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT]=true;
        }elseif(production_mode() && !in_array($config['host'],['127.0.0.1','localhost','::1'],true)){
            throw new RuntimeException('Remote production database requires TLS CA.');
        }
        $pdo=new PDO($dsn,$config['username'],$config['password'],$options);
        $pdo->exec("SET time_zone = '+07:00'");
    }
    return $pdo;
}

function sql(string $statement, array $params = []): PDOStatement
{
    $result = db()->prepare($statement);
    $result->execute($params);
    return $result;
}
