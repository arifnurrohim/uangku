<?php
// Router khusus untuk pengembangan lokal:
//   php -S 127.0.0.1:8080 -t public router.php
// Tidak dipakai oleh Synology Web Station.
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?: '/';

if ($path === '/api/index.php' || strpos($path, '/api/') === 0) {
    require __DIR__ . '/public/api/index.php';
    return true;
}

if ($path === '/admin' || strpos($path, '/admin/') === 0) {
    $file = __DIR__ . '/public' . $path;
    if (is_file($file)) {
        return false;
    }
    $_SERVER['SCRIPT_NAME'] = '/admin/index.php';
    require __DIR__ . '/public/admin/index.php';
    return true;
}

return false;
