<?php
declare(strict_types=1);

function admin_session_user(): array
{
    if (empty($_SESSION['admin_uid'])) {
        respond(['error' => 'Silakan masuk sebagai admin.'], 401);
    }

    $stmt = db()->prepare('SELECT id, username, is_admin, created_at FROM users WHERE id = ?');
    $stmt->execute([(int) $_SESSION['admin_uid']]);
    $row = $stmt->fetch();
    if ($row === false) {
        unset($_SESSION['admin_uid']);
        respond(['error' => 'Sesi admin tidak ditemukan. Silakan masuk kembali.'], 401);
    }
    if ((int) $row['is_admin'] !== 1) {
        unset($_SESSION['admin_uid']);
        respond(['error' => 'Akses ditolak. Akun ini bukan admin.'], 403);
    }

    return [
        'id' => (int) $row['id'],
        'username' => (string) $row['username'],
        'isAdmin' => true,
        'createdAt' => (string) $row['created_at'],
    ];
}

function admin_csrf_token(): string
{
    if (empty($_SESSION['admin_csrf']) || !is_string($_SESSION['admin_csrf']) || strlen($_SESSION['admin_csrf']) < 32) {
        $_SESSION['admin_csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['admin_csrf'];
}

function admin_require_csrf(): void
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($token) || $token === '' || !hash_equals(admin_csrf_token(), $token)) {
        respond(['error' => 'Token keamanan admin tidak valid. Muat ulang halaman.'], 419);
    }
}

function admin_paging(): array
{
    $page = max(1, (int) ($_GET['page'] ?? 1));
    $perPage = (int) ($_GET['perPage'] ?? 20);
    $perPage = max(10, min(100, $perPage));
    return [$page, $perPage, ($page - 1) * $perPage];
}

function admin_paginate(array $items): array
{
    [$page, $perPage] = admin_paging();
    $total = count($items);
    return [
        'items' => array_slice($items, ($page - 1) * $perPage, $perPage),
        'page' => $page,
        'perPage' => $perPage,
        'total' => $total,
        'pages' => max(1, (int) ceil($total / $perPage)),
    ];
}

function admin_audit(string $action, string $entity, ?int $entityId = null, string $detail = ''): void
{
    try {
        $stmt = db()->prepare(
            'INSERT INTO admin_audit_log (admin_id, action, entity, entity_id, detail)
             VALUES (?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            empty($_SESSION['admin_uid']) ? null : (int) $_SESSION['admin_uid'],
            cut($action, 40),
            cut($entity, 40),
            $entityId,
            cut($detail, 300),
        ]);
    } catch (Throwable $e) {
        error_log('UangKu admin audit error: ' . $e->getMessage());
    }
}

function admin_users_rows(PDO $pdo): array
{
    return $pdo->query(
        'SELECT u.id, u.username, u.is_admin, u.created_at,
                EXISTS (SELECT 1 FROM demo_accounts d WHERE d.user_id = u.id) AS is_demo
           FROM users u ORDER BY u.id'
    )->fetchAll();
}

function admin_user_row(PDO $pdo, int $id): ?array
{
    $stmt = $pdo->prepare(
        'SELECT u.id, u.username, u.is_admin, u.created_at,
                EXISTS (SELECT 1 FROM demo_accounts d WHERE d.user_id = u.id) AS is_demo
           FROM users u WHERE u.id = ?'
    );
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    return $row === false ? null : $row;
}

function admin_account_stats(PDO $pdo, int $userId, string $username): array
{
    $account = account_db_for($userId, $username);
    $counts = $account->prepare(
        'SELECT
            (SELECT COUNT(*) FROM transactions WHERE user_id = ?) AS transaction_count,
            (SELECT COUNT(*) FROM categories WHERE user_id = ?) AS category_count,
            (SELECT COUNT(*) FROM vehicles WHERE user_id = ?) AS vehicle_count,
            (SELECT COUNT(*) FROM budgets WHERE user_id = ?) AS budget_count,
            (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE user_id = ? AND type = \'income\') AS income,
            (SELECT COALESCE(SUM(amount), 0) FROM transactions WHERE user_id = ? AND type = \'expense\') AS expense'
    );
    $counts->execute(array_fill(0, 6, $userId));
    $row = $counts->fetch();
    return [
        'transactionCount' => (int) ($row['transaction_count'] ?? 0),
        'categoryCount' => (int) ($row['category_count'] ?? 0),
        'vehicleCount' => (int) ($row['vehicle_count'] ?? 0),
        'budgetCount' => (int) ($row['budget_count'] ?? 0),
        'income' => (int) ($row['income'] ?? 0),
        'expense' => (int) ($row['expense'] ?? 0),
    ];
}

function admin_user_payload(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'username' => (string) $row['username'],
        'isAdmin' => (int) ($row['is_admin'] ?? 0) === 1,
        'isDemo' => (bool) ($row['is_demo'] ?? false),
        'createdAt' => (string) ($row['created_at'] ?? ''),
        'transactionCount' => (int) ($row['transaction_count'] ?? 0),
        'categoryCount' => (int) ($row['category_count'] ?? 0),
        'vehicleCount' => (int) ($row['vehicle_count'] ?? 0),
    ];
}

function admin_user_payload_with_stats(PDO $pdo, array $row): array
{
    $stats = admin_account_stats($pdo, (int) $row['id'], (string) $row['username']);
    return admin_user_payload(array_merge($row, [
        'transaction_count' => $stats['transactionCount'],
        'category_count' => $stats['categoryCount'],
        'vehicle_count' => $stats['vehicleCount'],
    ]));
}

function admin_find_user(PDO $pdo, int $id): ?array
{
    $row = admin_user_row($pdo, $id);
    return $row === null ? null : admin_user_payload_with_stats($pdo, $row);
}

function admin_admin_count(PDO $pdo): int
{
    return (int) $pdo->query('SELECT COUNT(*) FROM users WHERE is_admin = 1')->fetchColumn();
}

function admin_user_exists(PDO $pdo, int $id): bool
{
    $stmt = $pdo->prepare('SELECT 1 FROM users WHERE id = ?');
    $stmt->execute([$id]);
    return $stmt->fetchColumn() !== false;
}

function admin_validate_username(string $username): ?string
{
    if (!preg_match('/^[a-zA-Z0-9._-]{3,30}$/', $username)) {
        return 'Username 3–30 karakter, hanya huruf, angka, titik, garis bawah, atau strip.';
    }
    return null;
}

function admin_users_list(PDO $pdo): array
{
    [$page, $perPage, $offset] = admin_paging();
    $q = isset($_GET['q']) && is_string($_GET['q']) ? trim($_GET['q']) : '';
    $filter = isset($_GET['filter']) && is_string($_GET['filter']) ? $_GET['filter'] : 'all';

    $where = ['1 = 1'];
    $params = [];
    if ($q !== '') {
        $where[] = 'u.username LIKE ?';
        $params[] = '%' . cut($q, 60) . '%';
    }
    if ($filter === 'admin') {
        $where[] = 'u.is_admin = 1';
    } elseif ($filter === 'demo') {
        $where[] = 'EXISTS (SELECT 1 FROM demo_accounts d WHERE d.user_id = u.id)';
    } elseif ($filter === 'regular') {
        $where[] = 'u.is_admin = 0 AND NOT EXISTS (SELECT 1 FROM demo_accounts d WHERE d.user_id = u.id)';
    }
    $whereSql = implode(' AND ', $where);

    $count = $pdo->prepare('SELECT COUNT(*) FROM users u WHERE ' . $whereSql);
    $count->execute($params);
    $total = (int) $count->fetchColumn();

    $stmt = $pdo->prepare(
        'SELECT u.id, u.username, u.is_admin, u.created_at,
                EXISTS (SELECT 1 FROM demo_accounts d WHERE d.user_id = u.id) AS is_demo
           FROM users u WHERE ' . $whereSql . '
          ORDER BY u.id DESC LIMIT ' . $perPage . ' OFFSET ' . $offset
    );
    $stmt->execute($params);
    $items = array_map(
        static fn (array $row): array => admin_user_payload_with_stats($pdo, $row),
        $stmt->fetchAll()
    );

    return [
        'items' => $items,
        'page' => $page,
        'perPage' => $perPage,
        'total' => $total,
        'pages' => max(1, (int) ceil($total / $perPage)),
    ];
}

function admin_options(): array
{
    $pdo = db();
    $users = admin_users_rows($pdo);
    $categories = [];
    $vehicles = [];
    foreach ($users as $user) {
        $userId = (int) $user['id'];
        $username = (string) $user['username'];
        $account = account_db_for($userId, $username);
        $stmt = $account->prepare(
            'SELECT c.id, c.user_id, c.name FROM categories c
              WHERE c.user_id = ? ORDER BY c.sort_order, c.id'
        );
        $stmt->execute([$userId]);
        foreach ($stmt->fetchAll() as $row) {
            $categories[] = [
                'id' => (int) $row['id'],
                'userId' => $userId,
                'name' => (string) $row['name'],
                'username' => $username,
            ];
        }
        $stmt = $account->prepare(
            'SELECT v.id, v.user_id, v.name FROM vehicles v
              WHERE v.user_id = ? ORDER BY v.name COLLATE NOCASE, v.id'
        );
        $stmt->execute([$userId]);
        foreach ($stmt->fetchAll() as $row) {
            $vehicles[] = [
                'id' => (int) $row['id'],
                'userId' => $userId,
                'name' => (string) $row['name'],
                'username' => $username,
            ];
        }
    }
    usort($categories, static fn (array $a, array $b): int => [$a['username'], $a['name']] <=> [$b['username'], $b['name']]);
    usort($vehicles, static fn (array $a, array $b): int => [$a['username'], strtolower($a['name'])] <=> [$b['username'], strtolower($b['name'])]);

    return [
        'users' => array_map(static fn (array $row): array => [
            'id' => (int) $row['id'],
            'username' => (string) $row['username'],
            'isAdmin' => (int) $row['is_admin'] === 1,
            'isDemo' => (bool) $row['is_demo'],
        ], $users),
        'categories' => $categories,
        'vehicles' => $vehicles,
    ];
}

function admin_category_payload(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'userId' => (int) $row['user_id'],
        'username' => (string) ($row['username'] ?? ''),
        'name' => (string) $row['name'],
        'icon' => (string) $row['icon'],
        'color' => (string) $row['color'],
        'sortOrder' => (int) $row['sort_order'],
        'vehicleId' => $row['vehicle_id'] === null ? null : (int) $row['vehicle_id'],
        'vehicleName' => (string) ($row['vehicle_name'] ?? ''),
    ];
}

function admin_find_category(PDO $pdo, int $userId, string $username, int $id): ?array
{
    $account = account_db_for($userId, $username);
    $stmt = $account->prepare(
        'SELECT c.*, v.name AS vehicle_name FROM categories c
           LEFT JOIN vehicles v ON v.id = c.vehicle_id
          WHERE c.id = ? AND c.user_id = ?'
    );
    $stmt->execute([$id, $userId]);
    $row = $stmt->fetch();
    if ($row === false) {
        return null;
    }
    $row['username'] = $username;
    return admin_category_payload($row);
}

function admin_categories_list(PDO $pdo): array
{
    $q = isset($_GET['q']) && is_string($_GET['q']) ? trim($_GET['q']) : '';
    $userIdFilter = null;
    if (isset($_GET['userId']) && $_GET['userId'] !== '') {
        $userIdFilter = require_int($_GET['userId'], 1, PHP_INT_MAX);
    }

    $items = [];
    foreach (admin_users_rows($pdo) as $user) {
        $userId = (int) $user['id'];
        if ($userIdFilter !== null && $userId !== $userIdFilter) {
            continue;
        }
        $username = (string) $user['username'];
        $account = account_db_for($userId, $username);
        $stmt = $account->prepare(
            'SELECT c.*, v.name AS vehicle_name FROM categories c
               LEFT JOIN vehicles v ON v.id = c.vehicle_id
              WHERE c.user_id = ? ORDER BY c.sort_order, c.id'
        );
        $stmt->execute([$userId]);
        foreach ($stmt->fetchAll() as $row) {
            $row['username'] = $username;
            $items[] = admin_category_payload($row);
        }
    }
    if ($q !== '') {
        $needle = strtolower($q);
        $items = array_values(array_filter($items, static function (array $item) use ($needle): bool {
            return stripos($item['name'], $needle) !== false || stripos($item['username'], $needle) !== false;
        }));
    }
    usort($items, static fn (array $a, array $b): int => [$a['username'], $a['sortOrder'], $a['id']] <=> [$b['username'], $b['sortOrder'], $b['id']]);
    return admin_paginate($items);
}

function admin_category_input(PDO $pdo, array $body, ?array $existing = null): array
{
    $userId = $existing === null
        ? require_int($body['userId'] ?? null, 1, PHP_INT_MAX)
        : (int) $existing['userId'];
    if ($userId === null || !admin_user_exists($pdo, $userId)) {
        return ['error' => 'Akun pemilik kategori tidak ditemukan.'];
    }
    $user = admin_user_row($pdo, $userId);
    if ($user === null) {
        return ['error' => 'Akun pemilik kategori tidak ditemukan.'];
    }
    $account = account_db_for($userId, (string) $user['username']);

    $name = array_key_exists('name', $body) ? trim((string) $body['name']) : (string) ($existing['name'] ?? '');
    if ($name === '' || text_length($name) > 40) {
        return ['error' => 'Nama kategori harus 1–40 karakter.'];
    }
    $icon = array_key_exists('icon', $body) ? trim((string) $body['icon']) : (string) ($existing['icon'] ?? 'category');
    $icon = $icon === '' ? 'category' : cut($icon, 40);
    $color = array_key_exists('color', $body) ? (string) $body['color'] : (string) ($existing['color'] ?? 'primary');
    if (!in_array($color, ['primary', 'secondary', 'success', 'warning'], true)) {
        $color = 'primary';
    }

    $vehicleId = $existing['vehicleId'] ?? null;
    if (array_key_exists('vehicleId', $body)) {
        $value = $body['vehicleId'];
        if ($value === null || $value === '' || (int) $value === 0) {
            $vehicleId = null;
        } else {
            $vehicleId = require_int($value, 1, PHP_INT_MAX);
            if ($vehicleId === null) {
                return ['error' => 'Kendaraan tidak valid.'];
            }
            $check = $account->prepare('SELECT 1 FROM vehicles WHERE id = ? AND user_id = ?');
            $check->execute([$vehicleId, $userId]);
            if ($check->fetchColumn() === false) {
                return ['error' => 'Kendaraan tidak ditemukan pada akun ini.'];
            }
        }
    }

    $dupe = $account->prepare('SELECT id FROM categories WHERE user_id = ? AND name = ? AND id <> ?');
    $dupe->execute([$userId, $name, $existing['id'] ?? 0]);
    if ($dupe->fetchColumn() !== false) {
        return ['error' => 'Kategori dengan nama itu sudah ada pada akun ini.'];
    }

    $sortOrder = $existing === null
        ? (int) $account->query('SELECT COUNT(*) FROM categories WHERE user_id = ' . $userId)->fetchColumn()
        : (int) ($existing['sortOrder'] ?? 0);

    return [
        'data' => [
            'userId' => $userId,
            'username' => (string) $user['username'],
            'name' => $name,
            'icon' => $icon,
            'color' => $color,
            'vehicleId' => $vehicleId,
            'sortOrder' => $sortOrder,
        ],
    ];
}

function admin_transaction_payload(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'userId' => (int) $row['user_id'],
        'username' => (string) ($row['username'] ?? ''),
        'type' => (string) $row['type'],
        'amount' => (int) $row['amount'],
        'note' => (string) ($row['note'] ?? ''),
        'date' => (string) $row['date'],
        'time' => (string) ($row['time'] ?? ''),
        'categoryId' => $row['category_id'] === null ? null : (int) $row['category_id'],
        'categoryName' => (string) ($row['category_name'] ?? ''),
        'vehicleId' => $row['vehicle_id'] === null ? null : (int) $row['vehicle_id'],
        'vehicleName' => (string) ($row['vehicle_name'] ?? ''),
        'vehicleExpenseType' => (string) ($row['vehicle_expense_type'] ?? ''),
        'odometer' => $row['odometer'] === null ? null : (int) $row['odometer'],
        'liters' => $row['liters'] === null ? null : (float) $row['liters'],
        'fullTank' => !isset($row['full_tank']) || (int) $row['full_tank'] === 1,
        'fuelLevelPercent' => $row['fuel_level_percent'] === null ? null : (float) $row['fuel_level_percent'],
    ];
}

function admin_find_transaction(PDO $pdo, int $userId, string $username, int $id): ?array
{
    $account = account_db_for($userId, $username);
    $stmt = $account->prepare(
        'SELECT t.*, c.name AS category_name, v.name AS vehicle_name
           FROM transactions t
           LEFT JOIN categories c ON c.id = t.category_id
           LEFT JOIN vehicles v ON v.id = t.vehicle_id
          WHERE t.id = ? AND t.user_id = ?'
    );
    $stmt->execute([$id, $userId]);
    $row = $stmt->fetch();
    if ($row === false) {
        return null;
    }
    $row['username'] = $username;
    return admin_transaction_payload($row);
}

function admin_transactions_list(PDO $pdo): array
{
    $q = isset($_GET['q']) && is_string($_GET['q']) ? trim($_GET['q']) : '';
    $type = $_GET['type'] ?? '';
    $userIdFilter = null;
    if (isset($_GET['userId']) && $_GET['userId'] !== '') {
        $userIdFilter = require_int($_GET['userId'], 1, PHP_INT_MAX);
    }
    $from = isset($_GET['from']) ? valid_date_string($_GET['from']) : null;
    $to = isset($_GET['to']) ? valid_date_string($_GET['to']) : null;

    $items = [];
    foreach (admin_users_rows($pdo) as $user) {
        $userId = (int) $user['id'];
        if ($userIdFilter !== null && $userId !== $userIdFilter) {
            continue;
        }
        $username = (string) $user['username'];
        $account = account_db_for($userId, $username);
        $sql = 'SELECT t.*, c.name AS category_name, v.name AS vehicle_name
                  FROM transactions t
                  LEFT JOIN categories c ON c.id = t.category_id
                  LEFT JOIN vehicles v ON v.id = t.vehicle_id
                 WHERE t.user_id = ?';
        $params = [$userId];
        if ($type === 'expense' || $type === 'income') {
            $sql .= ' AND t.type = ?';
            $params[] = $type;
        }
        if ($from !== null) {
            $sql .= ' AND t.date >= ?';
            $params[] = $from;
        }
        if ($to !== null) {
            $sql .= ' AND t.date <= ?';
            $params[] = $to;
        }
        $sql .= ' ORDER BY t.date DESC, t.time DESC, t.id DESC';
        $stmt = $account->prepare($sql);
        $stmt->execute($params);
        foreach ($stmt->fetchAll() as $row) {
            $row['username'] = $username;
            $items[] = admin_transaction_payload($row);
        }
    }
    if ($q !== '') {
        $needle = strtolower($q);
        $items = array_values(array_filter($items, static function (array $item) use ($needle): bool {
            return stripos($item['note'], $needle) !== false
                || stripos($item['categoryName'], $needle) !== false
                || stripos($item['username'], $needle) !== false;
        }));
    }
    usort($items, static fn (array $a, array $b): int => [$b['date'], $b['time'], $b['id']] <=> [$a['date'], $a['time'], $a['id']]);
    return admin_paginate($items);
}

function admin_transaction_input(PDO $pdo, array $body, ?array $existing = null): array
{
    $userId = $existing === null
        ? require_int($body['userId'] ?? null, 1, PHP_INT_MAX)
        : (int) $existing['userId'];
    if ($userId === null || !admin_user_exists($pdo, $userId)) {
        return ['error' => 'Akun transaksi tidak ditemukan.'];
    }
    $user = admin_user_row($pdo, $userId);
    if ($user === null) {
        return ['error' => 'Akun transaksi tidak ditemukan.'];
    }
    $account = account_db_for($userId, (string) $user['username']);

    $type = array_key_exists('type', $body) ? (string) $body['type'] : (string) ($existing['type'] ?? 'expense');
    if ($type !== 'expense' && $type !== 'income') {
        return ['error' => 'Jenis transaksi tidak valid.'];
    }
    $amount = array_key_exists('amount', $body)
        ? require_int($body['amount'], 1, 999999999999)
        : require_int($existing['amount'] ?? null, 1, 999999999999);
    if ($amount === null) {
        return ['error' => 'Nominal transaksi tidak valid.'];
    }
    $date = valid_date_string($body['date'] ?? ($existing['date'] ?? today_string()));
    if ($date === null) {
        return ['error' => 'Tanggal transaksi tidak valid.'];
    }
    $time = normalize_time($body['time'] ?? ($existing['time'] ?? ''));
    if ($time === null) {
        return ['error' => 'Waktu transaksi tidak valid.'];
    }
    if ($time === '') {
        $time = date('H:i');
    }
    $note = array_key_exists('note', $body) ? cut(trim((string) $body['note']), 200) : (string) ($existing['note'] ?? '');

    $categoryId = null;
    if ($type === 'expense') {
        $categoryId = array_key_exists('categoryId', $body)
            ? require_int($body['categoryId'] ?? null, 1, PHP_INT_MAX)
            : ($existing['categoryId'] ?? null);
        if ($categoryId === null) {
            return ['error' => 'Pilih kategori pengeluaran.'];
        }
        $check = $account->prepare('SELECT id, vehicle_id FROM categories WHERE id = ? AND user_id = ?');
        $check->execute([$categoryId, $userId]);
        $category = $check->fetch();
        if ($category === false) {
            return ['error' => 'Kategori tidak ditemukan pada akun ini.'];
        }
    }

    $vehicleId = $existing['vehicleId'] ?? null;
    if (array_key_exists('vehicleId', $body)) {
        $value = $body['vehicleId'];
        if ($value === null || $value === '' || (int) $value === 0) {
            $vehicleId = null;
        } else {
            $vehicleId = require_int($value, 1, PHP_INT_MAX);
            if ($vehicleId === null) {
                return ['error' => 'Kendaraan tidak valid.'];
            }
        }
    } elseif ($existing === null && $type === 'expense' && !empty($category['vehicle_id'])) {
        $vehicleId = (int) $category['vehicle_id'];
    }
    if ($vehicleId !== null) {
        $check = $account->prepare('SELECT 1 FROM vehicles WHERE id = ? AND user_id = ?');
        $check->execute([$vehicleId, $userId]);
        if ($check->fetchColumn() === false) {
            return ['error' => 'Kendaraan tidak ditemukan pada akun ini.'];
        }
    }

    $vehicleExpenseType = '';
    if ($vehicleId !== null) {
        $vehicleExpenseType = array_key_exists('vehicleExpenseType', $body)
            ? (string) $body['vehicleExpenseType']
            : (string) ($existing['vehicleExpenseType'] ?? 'other');
        if (!in_array($vehicleExpenseType, ['fuel', 'service', 'oil', 'insurance', 'tax', 'purchase', 'accessories', 'other'], true)) {
            return ['error' => 'Jenis biaya kendaraan tidak valid.'];
        }
    }

    $odometer = $existing['odometer'] ?? null;
    if (array_key_exists('odometer', $body)) {
        $odometer = ($body['odometer'] === null || $body['odometer'] === '')
            ? null
            : require_int($body['odometer'], 0, 100000000);
        if ($odometer === null && $body['odometer'] !== null && $body['odometer'] !== '') {
            return ['error' => 'Odometer tidak valid.'];
        }
    }
    $liters = $existing['liters'] ?? null;
    if (array_key_exists('liters', $body)) {
        $raw = $body['liters'];
        if ($raw === null || $raw === '') {
            $liters = null;
        } elseif (!is_numeric($raw)) {
            return ['error' => 'Jumlah liter tidak valid.'];
        } else {
            $liters = (float) $raw;
            if (!is_finite($liters) || $liters < 0 || $liters > 10000) {
                return ['error' => 'Jumlah liter tidak valid.'];
            }
        }
    }
    $fuelLevelPercent = $existing['fuelLevelPercent'] ?? null;
    if (array_key_exists('fuelLevelPercent', $body)) {
        $raw = $body['fuelLevelPercent'];
        if ($raw === null || $raw === '') {
            $fuelLevelPercent = null;
        } elseif (!is_numeric($raw)) {
            return ['error' => 'Level tangki harus antara 0 dan 100 persen.'];
        } else {
            $fuelLevelPercent = (float) $raw;
            if (!is_finite($fuelLevelPercent) || $fuelLevelPercent < 0 || $fuelLevelPercent > 100) {
                return ['error' => 'Level tangki harus antara 0 dan 100 persen.'];
            }
        }
    }
    $fullTank = array_key_exists('fullTank', $body)
        ? (bool_value($body['fullTank']) ?? false)
        : (bool) ($existing['fullTank'] ?? true);
    if ($vehicleId === null) {
        $vehicleExpenseType = '';
        $odometer = null;
        $liters = null;
        $fuelLevelPercent = null;
        $fullTank = true;
    } elseif ($vehicleExpenseType === 'fuel') {
        if ($liters === null || $liters <= 0) {
            return ['error' => 'Jumlah liter wajib diisi untuk bahan bakar.'];
        }
        if ($fuelLevelPercent === null) {
            $fuelLevelPercent = 100.0;
        }
        $fullTank = $fuelLevelPercent >= 100;
    } else {
        $fuelLevelPercent = null;
        $fullTank = true;
    }

    return [
        'data' => [
            'userId' => $userId,
            'username' => (string) $user['username'],
            'type' => $type,
            'amount' => $amount,
            'note' => $note,
            'date' => $date,
            'time' => $time,
            'categoryId' => $categoryId,
            'vehicleId' => $vehicleId,
            'vehicleExpenseType' => $vehicleExpenseType,
            'odometer' => $odometer,
            'liters' => $liters,
            'fullTank' => $fullTank ? 1 : 0,
            'fuelLevelPercent' => $fuelLevelPercent,
        ],
    ];
}

function admin_vehicle_payload(array $row): array
{
    return array_merge(vehicle_row($row), [
        'userId' => (int) $row['user_id'],
        'username' => (string) ($row['username'] ?? ''),
        'transactionCount' => (int) ($row['transaction_count'] ?? 0),
    ]);
}

function admin_find_vehicle(PDO $pdo, int $userId, string $username, int $id): ?array
{
    $account = account_db_for($userId, $username);
    $stmt = $account->prepare(
        'SELECT v.*, (SELECT COUNT(*) FROM transactions t WHERE t.vehicle_id = v.id) AS transaction_count
           FROM vehicles v WHERE v.id = ? AND v.user_id = ?'
    );
    $stmt->execute([$id, $userId]);
    $row = $stmt->fetch();
    if ($row === false) {
        return null;
    }
    $row['username'] = $username;
    return admin_vehicle_payload($row);
}

function admin_vehicles_list(PDO $pdo): array
{
    $q = isset($_GET['q']) && is_string($_GET['q']) ? trim($_GET['q']) : '';
    $userIdFilter = null;
    if (isset($_GET['userId']) && $_GET['userId'] !== '') {
        $userIdFilter = require_int($_GET['userId'], 1, PHP_INT_MAX);
    }

    $items = [];
    foreach (admin_users_rows($pdo) as $user) {
        $userId = (int) $user['id'];
        if ($userIdFilter !== null && $userId !== $userIdFilter) {
            continue;
        }
        $username = (string) $user['username'];
        $account = account_db_for($userId, $username);
        $stmt = $account->prepare(
            'SELECT v.*, (SELECT COUNT(*) FROM transactions t WHERE t.vehicle_id = v.id) AS transaction_count
               FROM vehicles v WHERE v.user_id = ? ORDER BY v.name COLLATE NOCASE, v.id'
        );
        $stmt->execute([$userId]);
        foreach ($stmt->fetchAll() as $row) {
            $row['username'] = $username;
            $items[] = admin_vehicle_payload($row);
        }
    }
    if ($q !== '') {
        $needle = strtolower($q);
        $items = array_values(array_filter($items, static function (array $item) use ($needle): bool {
            return stripos($item['name'], $needle) !== false
                || stripos($item['plate'], $needle) !== false
                || stripos($item['username'], $needle) !== false;
        }));
    }
    usort($items, static fn (array $a, array $b): int => [$a['username'], strtolower($a['name']), $a['id']] <=> [$b['username'], strtolower($b['name']), $b['id']]);
    return admin_paginate($items);
}

function admin_budget_payload(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'userId' => (int) $row['user_id'],
        'username' => (string) ($row['username'] ?? ''),
        'categoryId' => (int) $row['category_id'],
        'categoryName' => (string) ($row['category_name'] ?? ''),
        'month' => (string) $row['month'],
        'amount' => (int) $row['amount'],
    ];
}

function admin_find_budget(PDO $pdo, int $userId, string $username, int $id): ?array
{
    $account = account_db_for($userId, $username);
    $stmt = $account->prepare(
        'SELECT b.*, c.name AS category_name FROM budgets b
           JOIN categories c ON c.id = b.category_id
          WHERE b.id = ? AND b.user_id = ?'
    );
    $stmt->execute([$id, $userId]);
    $row = $stmt->fetch();
    if ($row === false) {
        return null;
    }
    $row['username'] = $username;
    return admin_budget_payload($row);
}

function admin_budgets_list(PDO $pdo): array
{
    $userIdFilter = null;
    if (isset($_GET['userId']) && $_GET['userId'] !== '') {
        $userIdFilter = require_int($_GET['userId'], 1, PHP_INT_MAX);
    }
    $month = isset($_GET['month']) && is_string($_GET['month']) && preg_match(MONTH_RE, $_GET['month'])
        ? $_GET['month']
        : '';

    $items = [];
    foreach (admin_users_rows($pdo) as $user) {
        $userId = (int) $user['id'];
        if ($userIdFilter !== null && $userId !== $userIdFilter) {
            continue;
        }
        $username = (string) $user['username'];
        $account = account_db_for($userId, $username);
        $sql = 'SELECT b.*, c.name AS category_name FROM budgets b
                  JOIN categories c ON c.id = b.category_id
                 WHERE b.user_id = ?';
        $params = [$userId];
        if ($month !== '') {
            $sql .= ' AND b.month = ?';
            $params[] = $month;
        }
        $sql .= ' ORDER BY b.month DESC, c.name COLLATE NOCASE, b.id';
        $stmt = $account->prepare($sql);
        $stmt->execute($params);
        foreach ($stmt->fetchAll() as $row) {
            $row['username'] = $username;
            $items[] = admin_budget_payload($row);
        }
    }
    usort($items, static fn (array $a, array $b): int => [$b['month'], strtolower($a['username']), strtolower($a['categoryName'])] <=> [$a['month'], strtolower($b['username']), strtolower($b['categoryName'])]);
    return admin_paginate($items);
}

function admin_recent_transactions(PDO $pdo, int $limit = 5): array
{
    $rows = [];
    foreach (admin_users_rows($pdo) as $user) {
        $userId = (int) $user['id'];
        $username = (string) $user['username'];
        $account = account_db_for($userId, $username);
        $stmt = $account->prepare(
            'SELECT t.*, c.name AS category_name, v.name AS vehicle_name
               FROM transactions t
               LEFT JOIN categories c ON c.id = t.category_id
               LEFT JOIN vehicles v ON v.id = t.vehicle_id
              WHERE t.user_id = ?
              ORDER BY t.date DESC, t.time DESC, t.id DESC LIMIT ?'
        );
        $stmt->bindValue(1, $userId, PDO::PARAM_INT);
        $stmt->bindValue(2, $limit, PDO::PARAM_INT);
        $stmt->execute();
        foreach ($stmt->fetchAll() as $row) {
            $row['username'] = $username;
            $rows[] = $row;
        }
    }
    usort($rows, static fn (array $a, array $b): int => [$b['date'], $b['time'], $b['id']] <=> [$a['date'], $a['time'], $a['id']]);
    return array_map('admin_transaction_payload', array_slice($rows, 0, $limit));
}

function admin_resolve_item_user(PDO $pdo, string $table, int $id, ?int $explicitUserId, bool $required = true): ?array
{
    if ($explicitUserId !== null) {
        $row = admin_user_row($pdo, $explicitUserId);
        if ($row === null) {
            respond(['error' => 'Akun pemilik data tidak ditemukan.'], 404);
        }
        return $row;
    }
    $matches = [];
    foreach (admin_users_rows($pdo) as $user) {
        $account = account_db_for((int) $user['id'], (string) $user['username']);
        $stmt = $account->prepare('SELECT 1 FROM "' . $table . '" WHERE id = ?');
        $stmt->execute([$id]);
        if ($stmt->fetchColumn() !== false) {
            $matches[] = $user;
        }
    }
    if (count($matches) === 1) {
        return $matches[0];
    }
    if ($required) {
        if ($matches === []) {
            respond(['error' => 'Data tidak ditemukan.'], 404);
        }
        respond(['error' => 'Data ini ada pada beberapa akun. Sertakan userId.'], 409);
    }
    return null;
}

function admin_explicit_user_id(array $body = []): ?int
{
    $raw = null;
    if (array_key_exists('userId', $body)) {
        $raw = $body['userId'];
    } elseif (isset($_GET['userId'])) {
        $raw = $_GET['userId'];
    }
    if ($raw === null || $raw === '') {
        return null;
    }
    return require_int($raw, 1, PHP_INT_MAX);
}

function admin_require_setup_csrf(): void
{
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    $expected = $_SESSION['admin_setup_csrf'] ?? '';
    if (!is_string($token) || $token === '' || !is_string($expected) || $expected === '' || !hash_equals($expected, $token)) {
        respond(['error' => 'Token keamanan setup tidak valid. Muat ulang halaman.'], 419);
    }
}

function admin_dispatch(string $method, string $route): void
{
    if ($route === 'admin/auth/setup') {
        if ($method !== 'POST') {
            respond(['error' => 'Metode tidak diizinkan.'], 405);
        }
        $pdo = db();
        if (admin_admin_count($pdo) > 0) {
            unset($_SESSION['admin_setup_csrf']);
            respond(['error' => 'Akun admin sudah tersedia. Silakan masuk.'], 409);
        }
        admin_require_setup_csrf();

        $body = json_body();
        $username = trim((string) ($body['username'] ?? ''));
        $password = (string) ($body['password'] ?? '');
        $confirmPassword = (string) ($body['confirmPassword'] ?? '');
        $usernameError = admin_validate_username($username);
        if ($usernameError !== null) {
            respond(['error' => $usernameError], 400);
        }
        if (strlen($password) < 6) {
            respond(['error' => 'Kata sandi minimal 6 karakter.'], 400);
        }
        if (!hash_equals($password, $confirmPassword)) {
            respond(['error' => 'Konfirmasi kata sandi tidak sesuai.'], 400);
        }

        $check = $pdo->prepare('SELECT id FROM users WHERE username = ?');
        $check->execute([$username]);
        if ($check->fetchColumn() !== false) {
            respond(['error' => 'Username sudah dipakai.'], 409);
        }

        $pdo->beginTransaction();
        try {
            $insert = $pdo->prepare(
                'INSERT INTO users (username, password_hash, is_admin)
                 SELECT ?, ?, 1
                 WHERE NOT EXISTS (SELECT 1 FROM users WHERE is_admin = 1)'
            );
            $insert->execute([$username, password_hash($password, PASSWORD_DEFAULT)]);
            if ($insert->rowCount() !== 1) {
                $pdo->rollBack();
                unset($_SESSION['admin_setup_csrf']);
                respond(['error' => 'Akun admin sudah tersedia. Silakan masuk.'], 409);
            }
            $id = (int) $pdo->lastInsertId();
            create_default_categories(open_account_db($id, $username), $id);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        $createdStmt = $pdo->prepare('SELECT created_at FROM users WHERE id = ?');
        $createdStmt->execute([$id]);
        $createdAt = (string) ($createdStmt->fetchColumn() ?: '');

        session_regenerate_id(true);
        $_SESSION['admin_uid'] = $id;
        unset($_SESSION['admin_csrf'], $_SESSION['admin_setup_csrf']);
        $csrf = admin_csrf_token();
        admin_audit('setup', 'admin', $id, 'Membuat akun admin pertama');
        respond([
            'user' => [
                'id' => $id,
                'username' => $username,
                'isAdmin' => true,
                'createdAt' => $createdAt,
            ],
            'csrfToken' => $csrf,
        ], 201);
    }

    if ($route === 'admin/auth/login') {
        if ($method !== 'POST') {
            respond(['error' => 'Metode tidak diizinkan.'], 405);
        }
        $body = json_body();
        $username = trim((string) ($body['username'] ?? ''));
        $password = (string) ($body['password'] ?? '');
        if ($username === '' || $password === '') {
            respond(['error' => 'Username dan kata sandi wajib diisi.'], 400);
        }

        $pdo = db();
        $stmt = $pdo->prepare('SELECT id, username, password_hash, is_admin, created_at FROM users WHERE username = ?');
        $stmt->execute([$username]);
        $user = $stmt->fetch();
        if ($user === false || !password_verify($password, (string) $user['password_hash'])) {
            usleep(250000);
            respond(['error' => 'Username atau kata sandi admin salah.'], 401);
        }
        if ((int) $user['is_admin'] !== 1) {
            respond(['error' => 'Akun ini bukan admin.'], 403);
        }

        session_regenerate_id(true);
        $_SESSION['admin_uid'] = (int) $user['id'];
        unset($_SESSION['admin_csrf']);
        $csrf = admin_csrf_token();
        admin_audit('login', 'admin', (int) $user['id'], 'Login admin berhasil');
        respond([
            'user' => [
                'id' => (int) $user['id'],
                'username' => (string) $user['username'],
                'isAdmin' => true,
                'createdAt' => (string) $user['created_at'],
            ],
            'csrfToken' => $csrf,
        ]);
    }

    $admin = admin_session_user();

    if ($route === 'admin/auth/me' && $method === 'GET') {
        respond(['user' => $admin, 'csrfToken' => admin_csrf_token()]);
    }

    if ($route === 'admin/auth/logout' && $method === 'POST') {
        admin_require_csrf();
        admin_audit('logout', 'admin', $admin['id'], 'Logout admin');
        unset($_SESSION['admin_uid'], $_SESSION['admin_csrf']);
        session_regenerate_id(true);
        respond(['ok' => true]);
    }

    if (in_array($method, ['POST', 'PUT', 'PATCH', 'DELETE'], true)) {
        admin_require_csrf();
    }

    $pdo = db();

    if ($route === 'admin/dashboard' && $method === 'GET') {
        $counts = [
            'users' => (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn(),
            'admins' => admin_admin_count($pdo),
            'demos' => (int) $pdo->query('SELECT COUNT(*) FROM demo_accounts')->fetchColumn(),
            'categories' => 0,
            'transactions' => 0,
            'vehicles' => 0,
            'budgets' => 0,
            'income' => 0,
            'expense' => 0,
        ];
        foreach (admin_users_rows($pdo) as $user) {
            $stats = admin_account_stats($pdo, (int) $user['id'], (string) $user['username']);
            $counts['categories'] += $stats['categoryCount'];
            $counts['transactions'] += $stats['transactionCount'];
            $counts['vehicles'] += $stats['vehicleCount'];
            $counts['budgets'] += $stats['budgetCount'];
            $counts['income'] += $stats['income'];
            $counts['expense'] += $stats['expense'];
        }
        $recentUsers = array_map('admin_user_payload', $pdo->query(
            'SELECT u.id, u.username, u.is_admin, u.created_at,
                    EXISTS (SELECT 1 FROM demo_accounts d WHERE d.user_id = u.id) AS is_demo,
                    0 AS transaction_count, 0 AS category_count, 0 AS vehicle_count
               FROM users u ORDER BY u.id DESC LIMIT 5'
        )->fetchAll());
        $recentTransactions = admin_recent_transactions($pdo, 5);
        $recentAudit = $pdo->query(
            'SELECT a.id, a.action, a.entity, a.entity_id, a.detail, a.created_at, u.username
               FROM admin_audit_log a
               LEFT JOIN users u ON u.id = a.admin_id
              ORDER BY a.id DESC LIMIT 8'
        )->fetchAll();
        respond([
            'counts' => $counts,
            'recentUsers' => $recentUsers,
            'recentTransactions' => $recentTransactions,
            'recentAudit' => array_map(static fn (array $row): array => [
                'id' => (int) $row['id'],
                'action' => (string) $row['action'],
                'entity' => (string) $row['entity'],
                'entityId' => $row['entity_id'] === null ? null : (int) $row['entity_id'],
                'detail' => (string) $row['detail'],
                'createdAt' => (string) $row['created_at'],
                'username' => (string) ($row['username'] ?? ''),
            ], $recentAudit),
        ]);
    }

    if ($route === 'admin/settings' && $method === 'GET') {
        respond([
            'settingsOrder' => global_settings_order(),
            'defaultOrder' => SETTINGS_SECTION_KEYS,
            'settingsOrderEnabled' => global_settings_order_enabled(),
        ]);
    }

    if ($route === 'admin/settings' && $method === 'PUT') {
        $body = json_body();
        $hasOrder = array_key_exists('settingsOrder', $body);
        $hasEnabled = array_key_exists('settingsOrderEnabled', $body);
        if (!$hasOrder && !$hasEnabled) {
            respond(['error' => 'Tidak ada pengaturan yang diubah.'], 400);
        }

        $order = null;
        if ($hasOrder) {
            $order = normalize_settings_order($body['settingsOrder'] ?? null);
            if ($order === null) {
                respond(['error' => 'Urutan menu pengaturan tidak valid.'], 400);
            }
            app_meta_set($pdo, 'settings_order', json_encode($order, JSON_UNESCAPED_SLASHES));
        }

        $enabled = global_settings_order_enabled();
        if ($hasEnabled) {
            $value = bool_value($body['settingsOrderEnabled']);
            if ($value === null) {
                respond(['error' => 'Nilai pengaturan urutan menu tidak valid.'], 400);
            }
            $enabled = $value;
            app_meta_set($pdo, 'settings_order_global_enabled', $enabled ? '1' : '0');
        }

        admin_audit('update', 'settings', null, 'Mengubah pengaturan urutan menu pengaturan');
        respond([
            'settingsOrder' => $order ?? global_settings_order(),
            'defaultOrder' => SETTINGS_SECTION_KEYS,
            'settingsOrderEnabled' => $enabled,
        ]);
    }

    if ($route === 'admin/options' && $method === 'GET') {
        respond(admin_options());
    }

    if ($route === 'admin/users' && $method === 'GET') {
        respond(admin_users_list($pdo));
    }

    if ($route === 'admin/users' && $method === 'POST') {
        $body = json_body();
        $username = trim((string) ($body['username'] ?? ''));
        $password = (string) ($body['password'] ?? '');
        $usernameError = admin_validate_username($username);
        if ($usernameError !== null) {
            respond(['error' => $usernameError], 400);
        }
        if (strlen($password) < 6) {
            respond(['error' => 'Kata sandi minimal 6 karakter.'], 400);
        }
        $isAdmin = bool_value($body['isAdmin'] ?? false) ?? false;
        $check = $pdo->prepare('SELECT id FROM users WHERE username = ?');
        $check->execute([$username]);
        if ($check->fetchColumn() !== false) {
            respond(['error' => 'Username sudah dipakai.'], 409);
        }

        $pdo->beginTransaction();
        try {
            $insert = $pdo->prepare('INSERT INTO users (username, password_hash, is_admin) VALUES (?, ?, ?)');
            $insert->execute([$username, password_hash($password, PASSWORD_DEFAULT), $isAdmin ? 1 : 0]);
            $id = (int) $pdo->lastInsertId();
            create_default_categories(open_account_db($id, $username), $id);
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }
        admin_audit('create', 'user', $id, 'Membuat akun ' . $username);
        respond(['user' => admin_find_user($pdo, $id)], 201);
    }

    if (preg_match('#^admin/users/(\d+)$#', $route, $matches)) {
        $id = (int) $matches[1];
        $existing = admin_find_user($pdo, $id);
        if ($existing === null) {
            respond(['error' => 'Akun tidak ditemukan.'], 404);
        }

        if ($method === 'PUT') {
            $body = json_body();
            $username = array_key_exists('username', $body) ? trim((string) $body['username']) : $existing['username'];
            $usernameError = admin_validate_username($username);
            if ($usernameError !== null) {
                respond(['error' => $usernameError], 400);
            }
            $isAdmin = array_key_exists('isAdmin', $body)
                ? (bool_value($body['isAdmin']) ?? false)
                : $existing['isAdmin'];
            if ($existing['isAdmin'] && !$isAdmin) {
                if ($id === $admin['id']) {
                    respond(['error' => 'Tidak dapat mencabut akses admin dari akun sendiri.'], 400);
                }
                if (admin_admin_count($pdo) <= 1) {
                    respond(['error' => 'Minimal harus ada satu akun admin.'], 400);
                }
            }

            $dupe = $pdo->prepare('SELECT id FROM users WHERE username = ? AND id <> ?');
            $dupe->execute([$username, $id]);
            if ($dupe->fetchColumn() !== false) {
                respond(['error' => 'Username sudah dipakai.'], 409);
            }

            $password = array_key_exists('password', $body) ? (string) $body['password'] : '';
            if ($password !== '' && strlen($password) < 6) {
                respond(['error' => 'Kata sandi baru minimal 6 karakter.'], 400);
            }

            $oldUsername = (string) $existing['username'];
            if ($password !== '') {
                $stmt = $pdo->prepare('UPDATE users SET username = ?, is_admin = ?, password_hash = ? WHERE id = ?');
                $stmt->execute([$username, $isAdmin ? 1 : 0, password_hash($password, PASSWORD_DEFAULT), $id]);
            } else {
                $stmt = $pdo->prepare('UPDATE users SET username = ?, is_admin = ? WHERE id = ?');
                $stmt->execute([$username, $isAdmin ? 1 : 0, $id]);
            }
            try {
                close_account_connections();
                rename_account_files($id, $oldUsername, $username);
            } catch (Throwable $e) {
                $pdo->prepare('UPDATE users SET username = ? WHERE id = ?')->execute([$oldUsername, $id]);
                respond(['error' => 'Gagal memindahkan database akun. Username tidak diubah.'], 500);
            }
            admin_audit('update', 'user', $id, 'Memperbarui akun ' . $username);
            respond(['user' => admin_find_user($pdo, $id)]);
        }

        if ($method === 'DELETE') {
            if ($id === $admin['id']) {
                respond(['error' => 'Tidak dapat menghapus akun sendiri.'], 400);
            }
            if ($existing['isAdmin'] && admin_admin_count($pdo) <= 1) {
                respond(['error' => 'Minimal harus ada satu akun admin.'], 400);
            }
            delete_users($pdo, [$id]);
            admin_audit('delete', 'user', $id, 'Menghapus akun ' . $existing['username']);
            respond(['ok' => true]);
        }
    }

    if ($route === 'admin/categories' && $method === 'GET') {
        respond(admin_categories_list($pdo));
    }

    if ($route === 'admin/categories' && $method === 'POST') {
        $input = admin_category_input($pdo, json_body());
        if (isset($input['error'])) {
            respond(['error' => $input['error']], 400);
        }
        $data = $input['data'];
        $account = account_db_for($data['userId'], $data['username']);
        $stmt = $account->prepare(
            'INSERT INTO categories (user_id, name, icon, color, sort_order, vehicle_id)
             VALUES (?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $data['userId'], $data['name'], $data['icon'], $data['color'], $data['sortOrder'], $data['vehicleId'],
        ]);
        $id = (int) $account->lastInsertId();
        admin_audit('create', 'category', $id, 'Membuat kategori ' . $data['name']);
        respond(['category' => admin_find_category($pdo, $data['userId'], $data['username'], $id)], 201);
    }

    if (preg_match('#^admin/categories/(\d+)$#', $route, $matches)) {
        $id = (int) $matches[1];
        $body = in_array($method, ['PUT', 'PATCH'], true) ? json_body() : [];
        $user = admin_resolve_item_user($pdo, 'categories', $id, admin_explicit_user_id($body));
        if ($user === null) {
            respond(['error' => 'Kategori tidak ditemukan.'], 404);
        }
        $userId = (int) $user['id'];
        $username = (string) $user['username'];
        $existing = admin_find_category($pdo, $userId, $username, $id);
        if ($existing === null) {
            respond(['error' => 'Kategori tidak ditemukan.'], 404);
        }
        $account = account_db_for($userId, $username);

        if ($method === 'PUT') {
            $input = admin_category_input($pdo, $body, $existing);
            if (isset($input['error'])) {
                respond(['error' => $input['error']], 400);
            }
            $data = $input['data'];
            $stmt = $account->prepare(
                'UPDATE categories SET name = ?, icon = ?, color = ?, vehicle_id = ? WHERE id = ? AND user_id = ?'
            );
            $stmt->execute([$data['name'], $data['icon'], $data['color'], $data['vehicleId'], $id, $userId]);
            admin_audit('update', 'category', $id, 'Memperbarui kategori ' . $data['name']);
            respond(['category' => admin_find_category($pdo, $userId, $username, $id)]);
        }

        if ($method === 'DELETE') {
            $stmt = $account->prepare('DELETE FROM categories WHERE id = ? AND user_id = ?');
            $stmt->execute([$id, $userId]);
            admin_audit('delete', 'category', $id, 'Menghapus kategori ' . $existing['name']);
            respond(['ok' => true]);
        }
    }

    if ($route === 'admin/transactions' && $method === 'GET') {
        respond(admin_transactions_list($pdo));
    }

    if ($route === 'admin/transactions' && $method === 'POST') {
        $input = admin_transaction_input($pdo, json_body());
        if (isset($input['error'])) {
            respond(['error' => $input['error']], 400);
        }
        $data = $input['data'];
        $account = account_db_for($data['userId'], $data['username']);
        $stmt = $account->prepare(
            'INSERT INTO transactions
                (user_id, category_id, type, amount, note, date, time, vehicle_id,
                 vehicle_expense_type, odometer, liters, full_tank, fuel_level_percent)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $data['userId'], $data['categoryId'], $data['type'], $data['amount'], $data['note'],
            $data['date'], $data['time'], $data['vehicleId'], $data['vehicleExpenseType'],
            $data['odometer'], $data['liters'], $data['fullTank'], $data['fuelLevelPercent'],
        ]);
        $id = (int) $account->lastInsertId();
        admin_audit('create', 'transaction', $id, 'Membuat transaksi');
        respond(['transaction' => admin_find_transaction($pdo, $data['userId'], $data['username'], $id)], 201);
    }

    if (preg_match('#^admin/transactions/(\d+)$#', $route, $matches)) {
        $id = (int) $matches[1];
        $body = in_array($method, ['PUT', 'PATCH'], true) ? json_body() : [];
        $user = admin_resolve_item_user($pdo, 'transactions', $id, admin_explicit_user_id($body));
        if ($user === null) {
            respond(['error' => 'Transaksi tidak ditemukan.'], 404);
        }
        $userId = (int) $user['id'];
        $username = (string) $user['username'];
        $existing = admin_find_transaction($pdo, $userId, $username, $id);
        if ($existing === null) {
            respond(['error' => 'Transaksi tidak ditemukan.'], 404);
        }
        $account = account_db_for($userId, $username);

        if ($method === 'PUT') {
            $input = admin_transaction_input($pdo, $body, $existing);
            if (isset($input['error'])) {
                respond(['error' => $input['error']], 400);
            }
            $data = $input['data'];
            $stmt = $account->prepare(
                'UPDATE transactions
                    SET category_id = ?, type = ?, amount = ?, note = ?, date = ?, time = ?,
                        vehicle_id = ?, vehicle_expense_type = ?, odometer = ?, liters = ?, full_tank = ?,
                        fuel_level_percent = ?
                  WHERE id = ? AND user_id = ?'
            );
            $stmt->execute([
                $data['categoryId'], $data['type'], $data['amount'], $data['note'],
                $data['date'], $data['time'], $data['vehicleId'], $data['vehicleExpenseType'],
                $data['odometer'], $data['liters'], $data['fullTank'], $data['fuelLevelPercent'],
                $id, $userId,
            ]);
            admin_audit('update', 'transaction', $id, 'Memperbarui transaksi');
            respond(['transaction' => admin_find_transaction($pdo, $userId, $username, $id)]);
        }

        if ($method === 'DELETE') {
            $account->prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?')->execute([$id, $userId]);
            admin_audit('delete', 'transaction', $id, 'Menghapus transaksi');
            respond(['ok' => true]);
        }
    }

    if ($route === 'admin/vehicles' && $method === 'GET') {
        respond(admin_vehicles_list($pdo));
    }

    if ($route === 'admin/vehicles' && $method === 'POST') {
        $body = json_body();
        $userId = require_int($body['userId'] ?? null, 1, PHP_INT_MAX);
        if ($userId === null || !admin_user_exists($pdo, $userId)) {
            respond(['error' => 'Akun pemilik kendaraan tidak ditemukan.'], 400);
        }
        $user = admin_user_row($pdo, $userId);
        $input = vehicle_payload_from_input($body);
        if (isset($input['error'])) {
            respond(['error' => $input['error']], 400);
        }
        $data = $input['data'];
        $account = account_db_for($userId, (string) $user['username']);
        $stmt = $account->prepare(
            'INSERT INTO vehicles
                (user_id, name, kind, plate, fuel_type, tank_size, odometer_start,
                 oil_interval_km, oil_interval_months)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $userId, $data['name'], $data['kind'], $data['plate'], $data['fuelType'], $data['tankSize'],
            $data['odometerStart'], $data['oilIntervalKm'], $data['oilIntervalMonths'],
        ]);
        $id = (int) $account->lastInsertId();
        admin_audit('create', 'vehicle', $id, 'Membuat kendaraan ' . $data['name']);
        respond(['vehicle' => admin_find_vehicle($pdo, $userId, (string) $user['username'], $id)], 201);
    }

    if (preg_match('#^admin/vehicles/(\d+)$#', $route, $matches)) {
        $id = (int) $matches[1];
        $body = in_array($method, ['PUT', 'PATCH'], true) ? json_body() : [];
        $user = admin_resolve_item_user($pdo, 'vehicles', $id, admin_explicit_user_id($body));
        if ($user === null) {
            respond(['error' => 'Kendaraan tidak ditemukan.'], 404);
        }
        $userId = (int) $user['id'];
        $username = (string) $user['username'];
        $existing = admin_find_vehicle($pdo, $userId, $username, $id);
        if ($existing === null) {
            respond(['error' => 'Kendaraan tidak ditemukan.'], 404);
        }
        $account = account_db_for($userId, $username);

        if ($method === 'PUT') {
            $input = vehicle_payload_from_input($body, $existing);
            if (isset($input['error'])) {
                respond(['error' => $input['error']], 400);
            }
            $data = $input['data'];
            $stmt = $account->prepare(
                'UPDATE vehicles
                    SET name = ?, kind = ?, plate = ?, fuel_type = ?, tank_size = ?,
                        odometer_start = ?, oil_interval_km = ?, oil_interval_months = ?
                  WHERE id = ? AND user_id = ?'
            );
            $stmt->execute([
                $data['name'], $data['kind'], $data['plate'], $data['fuelType'], $data['tankSize'],
                $data['odometerStart'], $data['oilIntervalKm'], $data['oilIntervalMonths'], $id, $userId,
            ]);
            admin_audit('update', 'vehicle', $id, 'Memperbarui kendaraan ' . $data['name']);
            respond(['vehicle' => admin_find_vehicle($pdo, $userId, $username, $id)]);
        }

        if ($method === 'DELETE') {
            $account->prepare('DELETE FROM vehicles WHERE id = ? AND user_id = ?')->execute([$id, $userId]);
            admin_audit('delete', 'vehicle', $id, 'Menghapus kendaraan ' . $existing['name']);
            respond(['ok' => true]);
        }
    }

    if ($route === 'admin/budgets' && $method === 'GET') {
        respond(admin_budgets_list($pdo));
    }

    if ($route === 'admin/budgets' && $method === 'POST') {
        $body = json_body();
        $userId = require_int($body['userId'] ?? null, 1, PHP_INT_MAX);
        $categoryId = require_int($body['categoryId'] ?? null, 1, PHP_INT_MAX);
        $amount = require_int($body['amount'] ?? null, 0, 999999999999);
        $month = isset($body['month']) && is_string($body['month']) ? $body['month'] : '';
        if ($userId === null || !admin_user_exists($pdo, $userId)) {
            respond(['error' => 'Akun anggaran tidak ditemukan.'], 400);
        }
        if ($categoryId === null) {
            respond(['error' => 'Kategori tidak valid.'], 400);
        }
        if (!preg_match(MONTH_RE, $month)) {
            respond(['error' => 'Bulan anggaran tidak valid.'], 400);
        }
        if ($amount === null) {
            respond(['error' => 'Nominal anggaran tidak valid.'], 400);
        }
        $user = admin_user_row($pdo, $userId);
        $username = (string) $user['username'];
        $account = account_db_for($userId, $username);
        $check = $account->prepare('SELECT 1 FROM categories WHERE id = ? AND user_id = ?');
        $check->execute([$categoryId, $userId]);
        if ($check->fetchColumn() === false) {
            respond(['error' => 'Kategori tidak ditemukan pada akun ini.'], 400);
        }
        $stmt = $account->prepare(
            'INSERT INTO budgets (user_id, category_id, month, amount) VALUES (?, ?, ?, ?)
             ON CONFLICT (user_id, category_id, month) DO UPDATE SET amount = excluded.amount'
        );
        $stmt->execute([$userId, $categoryId, $month, $amount]);
        admin_audit('save', 'budget', null, 'Menyimpan anggaran ' . $month);
        $stmt = $account->prepare(
            'SELECT b.*, c.name AS category_name FROM budgets b
               JOIN categories c ON c.id = b.category_id
              WHERE b.user_id = ? AND b.category_id = ? AND b.month = ?'
        );
        $stmt->execute([$userId, $categoryId, $month]);
        $row = $stmt->fetch();
        $row['username'] = $username;
        respond(['budget' => admin_budget_payload($row)], 201);
    }

    if (preg_match('#^admin/budgets/(\d+)$#', $route, $matches)) {
        $id = (int) $matches[1];
        $body = in_array($method, ['PUT', 'PATCH'], true) ? json_body() : [];
        $user = admin_resolve_item_user($pdo, 'budgets', $id, admin_explicit_user_id($body));
        if ($user === null) {
            respond(['error' => 'Anggaran tidak ditemukan.'], 404);
        }
        $userId = (int) $user['id'];
        $username = (string) $user['username'];
        $existing = admin_find_budget($pdo, $userId, $username, $id);
        if ($existing === null) {
            respond(['error' => 'Anggaran tidak ditemukan.'], 404);
        }
        $account = account_db_for($userId, $username);

        if ($method === 'PUT') {
            $amount = require_int($body['amount'] ?? null, 0, 999999999999);
            if ($amount === null) {
                respond(['error' => 'Nominal anggaran tidak valid.'], 400);
            }
            $account->prepare('UPDATE budgets SET amount = ? WHERE id = ? AND user_id = ?')->execute([$amount, $id, $userId]);
            admin_audit('update', 'budget', $id, 'Memperbarui anggaran');
            respond(['budget' => admin_find_budget($pdo, $userId, $username, $id)]);
        }

        if ($method === 'DELETE') {
            $account->prepare('DELETE FROM budgets WHERE id = ? AND user_id = ?')->execute([$id, $userId]);
            admin_audit('delete', 'budget', $id, 'Menghapus anggaran');
            respond(['ok' => true]);
        }
    }

    respond(['error' => 'Endpoint admin tidak ditemukan.'], 404);
}
