<?php
declare(strict_types=1);

// Jalankan dari SSH di Synology:
//   sudo php /volume1/web/uangku-web/bin/remove-demo.php
// Menghapus SEMUA akun demo sementara (per-browser) dan akun demo lama "demo".
// Akun demo tidak akan dibuat ulang otomatis; demo baru hanya dibuat saat
// pengunjung menekan tombol "Coba akun demo".

$dir = getenv('UANGKU_DATA_DIR') ?: dirname(__DIR__) . '/data';
$file = $dir . '/uangku.db';

if (!is_file($file)) {
    fwrite(STDERR, "Database tidak ditemukan di {$file}\n");
    exit(1);
}

try {
    $pdo = new PDO('sqlite:' . $file);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    $pdo->exec('PRAGMA foreign_keys = ON');
    $pdo->exec('PRAGMA busy_timeout = 5000');

    $hasDemoTable = (bool) $pdo->query(
        "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'demo_accounts'"
    )->fetchColumn();

    $users = [];
    if ($hasDemoTable) {
        $users = $pdo->query(
            'SELECT id, username FROM users WHERE id IN (SELECT user_id FROM demo_accounts)'
        )->fetchAll(PDO::FETCH_ASSOC);
    }
    $legacy = $pdo->query("SELECT id, username FROM users WHERE username = 'demo'")->fetchAll(PDO::FETCH_ASSOC);
    foreach ($legacy as $row) {
        $users[(int) $row['id']] = $row;
    }

    $pdo->beginTransaction();
    $removed = 0;

    if ($hasDemoTable) {
        $removed += $pdo->exec(
            'DELETE FROM users WHERE id IN (SELECT user_id FROM demo_accounts)'
        );
    }

    $removed += $pdo->exec("DELETE FROM users WHERE username = 'demo'");
    $pdo->commit();

    $accountsDir = $dir . '/accounts';
    foreach ($users as $user) {
        $safe = strtolower(trim((string) $user['username']));
        $safe = preg_replace('/[^a-z0-9._-]+/', '_', $safe) ?? '';
        $safe = trim($safe, '._-');
        if ($safe === '') {
            $safe = 'user';
        }
        $base = $accountsDir . '/' . (int) $user['id'] . '_' . substr($safe, 0, 40) . '.db';
        foreach (['', '-wal', '-shm'] as $suffix) {
            if (is_file($base . $suffix)) {
                @unlink($base . $suffix);
            }
        }
    }

    echo "Akun demo dihapus: {$removed}\n";
    echo "Demo baru hanya akan dibuat saat pengunjung menekan tombol Coba akun demo.\n";
} catch (Throwable $e) {
    if (isset($pdo) && $pdo instanceof PDO && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    fwrite(STDERR, 'Gagal menghapus akun demo: ' . $e->getMessage() . "\n");
    exit(1);
}
