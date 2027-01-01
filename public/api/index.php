<?php
declare(strict_types=1);

/*
 * UangKu API — versi PHP + SQLite untuk Synology Web Station.
 * Frontend memanggil: api/index.php?r=<route>
 */

date_default_timezone_set(getenv('UANGKU_TZ') ?: 'Asia/Jakarta');

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: SAMEORIGIN');
header('Referrer-Policy: strict-origin-when-cross-origin');
header('Cache-Control: no-store');

const MONTH_RE = '/^\d{4}-(0[1-9]|1[0-2])$/';
const DATE_RE = '/^\d{4}-\d{2}-\d{2}$/';
const DAY_LABELS = ['Min', 'Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab'];
const MONTH_NAMES = [
    'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
    'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember',
];
const MONTH_SHORT = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const DEFAULT_CATEGORIES = [
    ['Makan & Minum', 'restaurant', 'secondary'],
    ['Transportasi', 'directions_car', 'primary'],
    ['Tagihan & Utilitas', 'receipt_long', 'primary'],
    ['Belanja Harian', 'shopping_bag', 'primary'],
];
const DEFAULT_QUICK_AMOUNTS = [25000, 50000, 100000, 250000];
const MAX_QUICK_AMOUNTS = 12;
const SETTINGS_SECTION_KEYS = [
    'budgetPeriod', 'features', 'appearance', 'addButton', 'language',
    'csv', 'session', 'categories', 'quickAmounts',
];

$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

$sessionDir = getenv('UANGKU_SESSION_DIR') ?: data_dir() . '/sessions';
if (!is_dir($sessionDir)) {
    @mkdir($sessionDir, 0775, true);
}
if (is_dir($sessionDir) && is_writable($sessionDir)) {
    session_save_path($sessionDir);
}

session_set_cookie_params([
    'lifetime' => 60 * 60 * 24 * 30,
    'path' => '/',
    'httponly' => true,
    'samesite' => 'Lax',
    'secure' => $isHttps,
]);
session_name('uangku_sid');
session_start();

function respond($data, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

function json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || $raw === '') {
        return [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : [];
}

function app_root(): string
{
    return dirname(__DIR__, 2);
}

function data_dir(): string
{
    $dir = getenv('UANGKU_DATA_DIR') ?: app_root() . '/data';
    if (!is_dir($dir)) {
        @mkdir($dir, 0775, true);
    }
    return $dir;
}

function cut(string $value, int $length): string
{
    return function_exists('mb_substr') ? mb_substr($value, 0, $length) : substr($value, 0, $length);
}

function text_length(string $value): int
{
    return function_exists('mb_strlen') ? mb_strlen($value) : strlen($value);
}

function require_int($value, int $min, int $max): ?int
{
    if (is_int($value)) {
        $n = $value;
    } elseif (is_string($value) && preg_match('/^\d+$/', $value)) {
        $n = (int) $value;
    } else {
        return null;
    }
    return ($n >= $min && $n <= $max) ? $n : null;
}

function today_string(): string
{
    return date('Y-m-d');
}

function current_month(): string
{
    return date('Y-m');
}

function shift_date(string $date, int $days): string
{
    $ts = strtotime($date . ' 00:00:00');
    return date('Y-m-d', $ts + ($days * 86400));
}

function month_label(string $month): string
{
    $parts = explode('-', $month);
    if (count($parts) !== 2) {
        return $month;
    }
    $y = (int) $parts[0];
    $m = (int) $parts[1];
    if ($m < 1 || $m > 12) {
        return $month;
    }
    return MONTH_NAMES[$m - 1] . ' ' . $y;
}

function valid_fiscal_day($value): ?int
{
    if (is_string($value) && preg_match('/^\d+$/', $value)) {
        $value = (int) $value;
    }
    if (!is_int($value)) {
        return null;
    }
    return ($value >= 1 && $value <= 31) ? $value : null;
}

function normalize_language($value): ?string
{
    if (!is_string($value)) {
        return null;
    }
    $language = strtolower(trim($value));
    return in_array($language, ['id', 'en'], true) ? $language : null;
}

function normalize_add_button_position($value): ?string
{
    if (!is_string($value)) {
        return null;
    }
    $position = strtolower(trim($value));
    return in_array($position, ['header', 'right', 'left'], true) ? $position : null;
}

function normalize_settings_order($value): ?array
{
    if (!is_array($value) || array_values($value) !== $value) {
        return null;
    }
    $order = [];
    foreach ($value as $key) {
        if (!is_string($key) || !in_array($key, SETTINGS_SECTION_KEYS, true)) {
            return null;
        }
        if (!in_array($key, $order, true)) {
            $order[] = $key;
        }
    }
    foreach (SETTINGS_SECTION_KEYS as $key) {
        if (!in_array($key, $order, true)) {
            $order[] = $key;
        }
    }
    return $order;
}

function global_settings_order(): array
{
    static $order = null;
    if (is_array($order)) {
        return $order;
    }
    $raw = app_meta_get(db(), 'settings_order');
    $decoded = $raw === null || $raw === '' ? null : json_decode($raw, true);
    $order = normalize_settings_order($decoded) ?? SETTINGS_SECTION_KEYS;
    return $order;
}

function global_settings_order_enabled(): bool
{
    static $enabled = null;
    if (is_bool($enabled)) {
        return $enabled;
    }
    $enabled = app_meta_get(db(), 'settings_order_global_enabled') === '1';
    return $enabled;
}

function normalize_quick_amounts($value): ?array
{
    if (!is_array($value) || array_values($value) !== $value) {
        return null;
    }
    $amounts = [];
    foreach ($value as $item) {
        $amount = require_int($item, 1, 999999999999999);
        if ($amount === null) {
            return null;
        }
        if (!in_array($amount, $amounts, true)) {
            $amounts[] = $amount;
        }
    }
    return count($amounts) <= MAX_QUICK_AMOUNTS ? $amounts : null;
}

function quick_amounts_from_setting($value): array
{
    $decoded = json_decode((string) $value, true);
    return normalize_quick_amounts($decoded) ?? DEFAULT_QUICK_AMOUNTS;
}

function feature_settings(int $userId): array
{
    $stmt = account_db($userId)->prepare(
        'SELECT fiscal_start_day, budget_enabled, vehicle_enabled,
                transaction_time_enabled, language, add_button_position,
                quick_amounts, settings_order
           FROM user_settings WHERE user_id = ?'
    );
    $stmt->execute([$userId]);
    $row = $stmt->fetch();
    $globalOrder = global_settings_order();
    $orderEnabled = global_settings_order_enabled();
    if ($row === false) {
        return [
            'fiscalStartDay' => 1,
            'budgetEnabled' => false,
            'vehicleEnabled' => false,
            'transactionTimeEnabled' => false,
            'language' => 'id',
            'addButtonPosition' => 'right',
            'quickAmounts' => DEFAULT_QUICK_AMOUNTS,
            'settingsOrderRaw' => [],
            'settingsOrder' => $globalOrder,
            'settingsOrderDefault' => $globalOrder,
            'settingsOrderCustom' => false,
            'settingsOrderEnabled' => $orderEnabled,
        ];
    }

    $rawOrder = json_decode((string) ($row['settings_order'] ?? ''), true);
    $userOrder = [];
    if (is_array($rawOrder) && $rawOrder !== [] && array_values($rawOrder) === $rawOrder) {
        $userOrder = normalize_settings_order($rawOrder) ?? [];
    }
    $customOrder = $orderEnabled && $userOrder !== [] ? $userOrder : null;
    return [
        'fiscalStartDay' => valid_fiscal_day($row['fiscal_start_day']) ?? 1,
        'budgetEnabled' => (bool) ((int) $row['budget_enabled']),
        'vehicleEnabled' => (bool) ((int) $row['vehicle_enabled']),
        'transactionTimeEnabled' => (bool) ((int) $row['transaction_time_enabled']),
        'language' => normalize_language($row['language'] ?? 'id') ?? 'id',
        'addButtonPosition' => normalize_add_button_position($row['add_button_position'] ?? 'right') ?? 'right',
        'quickAmounts' => quick_amounts_from_setting($row['quick_amounts'] ?? json_encode(DEFAULT_QUICK_AMOUNTS)),
        'settingsOrderRaw' => $userOrder,
        'settingsOrder' => $customOrder ?? $globalOrder,
        'settingsOrderDefault' => $globalOrder,
        'settingsOrderCustom' => $customOrder !== null,
        'settingsOrderEnabled' => $orderEnabled,
    ];
}

function fiscal_start_day(int $userId): int
{
    return feature_settings($userId)['fiscalStartDay'];
}

function valid_date_string($value): ?string
{
    if (!is_string($value)) {
        return null;
    }
    $value = trim($value);
    $parsed = DateTimeImmutable::createFromFormat('!Y-m-d', $value);
    if (!$parsed || $parsed->format('Y-m-d') !== $value) {
        return null;
    }
    return $value;
}

function bool_value($value): ?bool
{
    if (is_bool($value)) {
        return $value;
    }
    if ($value === 1 || $value === '1' || $value === 'true' || $value === 'on') {
        return true;
    }
    if ($value === 0 || $value === '0' || $value === 'false' || $value === 'off') {
        return false;
    }
    return null;
}

function period_key_for_date(string $date, int $startDay): string
{
    $parsed = DateTimeImmutable::createFromFormat('!Y-m-d', $date);
    if (!$parsed) {
        return substr(today_string(), 0, 7);
    }
    $startDay = valid_fiscal_day($startDay) ?? 1;
    $year = (int) $parsed->format('Y');
    $month = (int) $parsed->format('n');
    $monthStart = new DateTimeImmutable(sprintf('%04d-%02d-01', $year, $month));
    $lastDay = (int) $monthStart->format('t');
    $periodStart = $monthStart->setDate($year, $month, min($startDay, $lastDay));
    if ($parsed >= $periodStart) {
        return $parsed->format('Y-m');
    }
    return $monthStart->modify('-1 month')->format('Y-m');
}

function current_period_for_user(int $userId): string
{
    return period_key_for_date(today_string(), fiscal_start_day($userId));
}

function normalize_time($value): ?string
{
    if ($value === null || $value === '') {
        return '';
    }
    if (!is_string($value)) {
        return null;
    }
    $value = trim($value);
    if ($value === '') {
        return '';
    }
    if (!preg_match('/^(?:[01]\d|2[0-3]):[0-5]\d(?::[0-5]\d)?$/', $value)) {
        return null;
    }
    return substr($value, 0, 5);
}

function settings_payload(int $userId): array
{
    $features = feature_settings($userId);
    $startDay = $features['fiscalStartDay'];
    $period = current_period_for_user($userId);
    $bounds = period_bounds($period, $startDay);
    return [
        'fiscalStartDay' => $startDay,
        'period' => $period,
        'periodLabel' => month_label($period),
        'periodRange' => period_range_label($period, $startDay),
        'periodStart' => $bounds['start'],
        'periodEnd' => $bounds['end'],
        'budgetEnabled' => $features['budgetEnabled'],
        'vehicleEnabled' => $features['vehicleEnabled'],
        'transactionTimeEnabled' => $features['transactionTimeEnabled'],
        'language' => $features['language'],
        'addButtonPosition' => $features['addButtonPosition'],
        'quickAmounts' => $features['quickAmounts'],
        'settingsOrder' => $features['settingsOrder'],
        'settingsOrderDefault' => $features['settingsOrderDefault'],
        'settingsOrderCustom' => $features['settingsOrderCustom'],
        'settingsOrderEnabled' => $features['settingsOrderEnabled'],
    ];
}

function period_bounds(string $period, int $startDay): array
{
    if (!preg_match(MONTH_RE, $period)) {
        $period = current_month();
    }
    $startDay = valid_fiscal_day($startDay) ?? 1;
    [$year, $month] = array_map('intval', explode('-', $period));

    $monthStart = new DateTimeImmutable(sprintf('%04d-%02d-01', $year, $month));
    $lastDay = (int) $monthStart->format('t');
    $start = $monthStart->setDate($year, $month, min($startDay, $lastDay));

    $nextMonthStart = $monthStart->modify('first day of next month');
    $nextYear = (int) $nextMonthStart->format('Y');
    $nextMonth = (int) $nextMonthStart->format('n');
    $nextLastDay = (int) $nextMonthStart->format('t');
    $nextStart = $nextMonthStart->setDate($nextYear, $nextMonth, min($startDay, $nextLastDay));
    $end = $nextStart->modify('-1 day');

    return [
        'start' => $start->format('Y-m-d'),
        'end' => $end->format('Y-m-d'),
        'startDate' => $start,
        'endDate' => $end,
    ];
}

function period_range_label(string $period, int $startDay): string
{
    $bounds = period_bounds($period, $startDay);
    $start = $bounds['startDate'];
    $end = $bounds['endDate'];
    if ($start->format('Y-m-d') === $start->format('Y-m-01')
        && $end->format('Y-m-d') === $end->format('Y-m-t')) {
        return month_label($period);
    }
    $startLabel = ((int) $start->format('j')) . ' ' . MONTH_NAMES[(int) $start->format('n') - 1];
    $endLabel = ((int) $end->format('j')) . ' ' . MONTH_NAMES[(int) $end->format('n') - 1] . ' ' . $end->format('Y');
    return $startLabel . ' – ' . $endLabel;
}

function central_db_file(): string
{
    return data_dir() . '/uangku.db';
}

function accounts_dir(): string
{
    $dir = data_dir() . '/accounts';
    if (!is_dir($dir) && !@mkdir($dir, 0775, true) && !is_dir($dir)) {
        respond(['error' => 'Folder data/accounts tidak dapat dibuat. Periksa izin folder data/.'], 500);
    }
    return $dir;
}

function safe_account_username(string $username): string
{
    $safe = strtolower(trim($username));
    $safe = preg_replace('/[^a-z0-9._-]+/', '_', $safe) ?? '';
    $safe = trim($safe, '._-');
    if ($safe === '') {
        $safe = 'user';
    }
    return substr($safe, 0, 40);
}

function account_db_path(int $userId, string $username): string
{
    return accounts_dir() . '/' . $userId . '_' . safe_account_username($username) . '.db';
}

function close_account_connections(): void
{
    $GLOBALS['uangku_account_connections'] = [];
}

function open_account_db(int $userId, string $username): PDO
{
    if (!isset($GLOBALS['uangku_account_connections']) || !is_array($GLOBALS['uangku_account_connections'])) {
        $GLOBALS['uangku_account_connections'] = [];
    }
    $path = account_db_path($userId, $username);
    if (isset($GLOBALS['uangku_account_connections'][$path]) && $GLOBALS['uangku_account_connections'][$path] instanceof PDO) {
        return $GLOBALS['uangku_account_connections'][$path];
    }

    try {
        $pdo = new PDO('sqlite:' . $path);
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
        $pdo->exec('PRAGMA journal_mode = WAL');
        $pdo->exec('PRAGMA busy_timeout = 5000');
        $pdo->exec('PRAGMA foreign_keys = ON');
    } catch (Throwable $e) {
        error_log('UangKu account DB error: ' . $e->getMessage());
        respond(['error' => 'Database akun tidak dapat dibuka. Periksa izin folder data/accounts.'], 500);
    }

    account_migrate($pdo);
    $GLOBALS['uangku_account_connections'][$path] = $pdo;
    return $pdo;
}

function account_db_for(int $userId, string $username): PDO
{
    return open_account_db($userId, $username);
}

function account_db(int $userId): PDO
{
    static $usernames = [];
    if (!array_key_exists($userId, $usernames)) {
        $stmt = db()->prepare('SELECT username FROM users WHERE id = ?');
        $stmt->execute([$userId]);
        $username = $stmt->fetchColumn();
        if ($username === false) {
            respond(['error' => 'Akun tidak ditemukan.'], 404);
        }
        $usernames[$userId] = (string) $username;
    }
    return open_account_db($userId, $usernames[$userId]);
}

function account_file_variants(int $userId, string $username): array
{
    $base = account_db_path($userId, $username);
    return [$base, $base . '-wal', $base . '-shm'];
}

function delete_account_files(int $userId, string $username): void
{
    foreach (account_file_variants($userId, $username) as $file) {
        if (is_file($file)) {
            @unlink($file);
        }
    }
}

function rename_account_files(int $userId, string $oldUsername, string $newUsername): void
{
    $old = account_db_path($userId, $oldUsername);
    $new = account_db_path($userId, $newUsername);
    if ($old === $new) {
        return;
    }
    foreach (['', '-wal', '-shm'] as $suffix) {
        if (!is_file($old . $suffix)) {
            continue;
        }
        if (!@rename($old . $suffix, $new . $suffix)) {
            throw new RuntimeException('Gagal memindahkan database akun.');
        }
    }
}

function app_meta_get(PDO $pdo, string $key): ?string
{
    $stmt = $pdo->prepare('SELECT value FROM app_meta WHERE key = ?');
    $stmt->execute([$key]);
    $value = $stmt->fetchColumn();
    return $value === false ? null : (string) $value;
}

function app_meta_set(PDO $pdo, string $key, string $value): void
{
    $stmt = $pdo->prepare(
        'INSERT INTO app_meta (key, value) VALUES (?, ?)
         ON CONFLICT (key) DO UPDATE SET value = excluded.value'
    );
    $stmt->execute([$key, $value]);
}

function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $dir = data_dir();
    if (!is_dir($dir) || !is_writable($dir)) {
        respond([
            'error' => 'Folder data/ tidak dapat ditulis. Pastikan folder data/ ada dan diberi izin tulis untuk web server.',
        ], 500);
    }

    try {
        $pdo = new PDO('sqlite:' . central_db_file());
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
        $pdo->exec('PRAGMA journal_mode = WAL');
        $pdo->exec('PRAGMA busy_timeout = 5000');
        $pdo->exec('PRAGMA foreign_keys = ON');
    } catch (Throwable $e) {
        error_log('UangKu DB error: ' . $e->getMessage());
        respond(['error' => 'Database tidak dapat dibuka. Periksa izin folder data/.'], 500);
    }

    central_migrate($pdo);
    migrate_legacy_accounts($pdo);
    seed_admin_account($pdo);
    return $pdo;
}

function central_migrate(PDO $pdo): void
{
    $statements = [
        'CREATE TABLE IF NOT EXISTS users (
            id            INTEGER PRIMARY KEY AUTOINCREMENT,
            username      TEXT NOT NULL UNIQUE COLLATE NOCASE,
            password_hash TEXT NOT NULL,
            is_admin      INTEGER NOT NULL DEFAULT 0,
            created_at    TEXT NOT NULL DEFAULT (datetime(\'now\'))
        )',
        'CREATE TABLE IF NOT EXISTS app_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
        'CREATE TABLE IF NOT EXISTS demo_accounts (
            user_id    INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
            created_at INTEGER NOT NULL,
            expires_at INTEGER NOT NULL
        )',
        'CREATE INDEX IF NOT EXISTS idx_demo_accounts_expires ON demo_accounts (expires_at)',
        'CREATE TABLE IF NOT EXISTS api_tokens (
            id           INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id      INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            name         TEXT NOT NULL DEFAULT \'android\',
            token_hash   TEXT NOT NULL UNIQUE,
            created_at   TEXT NOT NULL DEFAULT (datetime(\'now\')),
            last_used_at TEXT,
            expires_at   INTEGER NOT NULL
        )',
        'CREATE INDEX IF NOT EXISTS idx_api_tokens_user ON api_tokens (user_id)',
        'CREATE INDEX IF NOT EXISTS idx_api_tokens_expires ON api_tokens (expires_at)',
        'CREATE TABLE IF NOT EXISTS admin_audit_log (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            admin_id   INTEGER REFERENCES users(id) ON DELETE SET NULL,
            action     TEXT NOT NULL,
            entity     TEXT NOT NULL DEFAULT \'\',
            entity_id  INTEGER,
            detail     TEXT NOT NULL DEFAULT \'\',
            created_at TEXT NOT NULL DEFAULT (datetime(\'now\'))
        )',
        'CREATE INDEX IF NOT EXISTS idx_admin_audit_created ON admin_audit_log (created_at)',
    ];
    foreach ($statements as $sql) {
        $pdo->exec($sql);
    }

    $userColumns = $pdo->query('PRAGMA table_info(users)')->fetchAll();
    $userNames = array_map(static fn (array $col): string => (string) $col['name'], $userColumns);
    if (!in_array('is_admin', $userNames, true)) {
        $pdo->exec('ALTER TABLE users ADD COLUMN is_admin INTEGER NOT NULL DEFAULT 0');
    }
}

function account_migrate(PDO $pdo): void
{
    $statements = [
        'CREATE TABLE IF NOT EXISTS vehicles (
            id                  INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id             INTEGER NOT NULL,
            name                TEXT NOT NULL,
            kind                TEXT NOT NULL DEFAULT \'car\',
            plate               TEXT NOT NULL DEFAULT \'\',
            fuel_type           TEXT NOT NULL DEFAULT \'gasoline\',
            tank_size           REAL NOT NULL DEFAULT 0,
            odometer_start      INTEGER NOT NULL DEFAULT 0,
            oil_interval_km     INTEGER NOT NULL DEFAULT 5000,
            oil_interval_months INTEGER NOT NULL DEFAULT 6,
            created_at          TEXT NOT NULL DEFAULT (datetime(\'now\'))
        )',
        'CREATE INDEX IF NOT EXISTS idx_vehicles_user ON vehicles (user_id)',
        'CREATE TABLE IF NOT EXISTS categories (
            id         INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id    INTEGER NOT NULL,
            name       TEXT NOT NULL,
            icon       TEXT NOT NULL DEFAULT \'category\',
            color      TEXT NOT NULL DEFAULT \'primary\',
            sort_order INTEGER NOT NULL DEFAULT 0,
            vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
            UNIQUE (user_id, name)
        )',
        'CREATE TABLE IF NOT EXISTS transactions (
            id                  INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id             INTEGER NOT NULL,
            category_id         INTEGER REFERENCES categories(id) ON DELETE SET NULL,
            vehicle_id          INTEGER REFERENCES vehicles(id) ON DELETE SET NULL,
            vehicle_expense_type TEXT NOT NULL DEFAULT \'\',
            type                TEXT NOT NULL CHECK (type IN (\'expense\', \'income\')),
            amount              INTEGER NOT NULL CHECK (amount > 0),
            note                TEXT NOT NULL DEFAULT \'\',
            date                TEXT NOT NULL,
            time                TEXT NOT NULL DEFAULT \'\',
            odometer            INTEGER,
            liters              REAL,
            full_tank           INTEGER NOT NULL DEFAULT 1,
            fuel_level_percent  REAL,
            created_at          TEXT NOT NULL DEFAULT (datetime(\'now\'))
        )',
        'CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON transactions (user_id, date)',
        'CREATE INDEX IF NOT EXISTS idx_transactions_category ON transactions (category_id)',
        'CREATE TABLE IF NOT EXISTS budgets (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id     INTEGER NOT NULL,
            category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
            month       TEXT NOT NULL,
            amount      INTEGER NOT NULL CHECK (amount >= 0),
            UNIQUE (user_id, category_id, month)
        )',
        'CREATE INDEX IF NOT EXISTS idx_budgets_user_month ON budgets (user_id, month)',
        'CREATE TABLE IF NOT EXISTS user_settings (
            user_id                  INTEGER PRIMARY KEY,
            fiscal_start_day         INTEGER NOT NULL DEFAULT 1,
            budget_enabled           INTEGER NOT NULL DEFAULT 0,
            vehicle_enabled          INTEGER NOT NULL DEFAULT 0,
            transaction_time_enabled INTEGER NOT NULL DEFAULT 0,
            language                 TEXT NOT NULL DEFAULT \'id\',
            add_button_position      TEXT NOT NULL DEFAULT \'right\',
            quick_amounts            TEXT NOT NULL DEFAULT \'[25000,50000,100000,250000]\',
            settings_order           TEXT NOT NULL DEFAULT \'\',
            settings_order_enabled   INTEGER NOT NULL DEFAULT 0,
            updated_at               TEXT NOT NULL DEFAULT (datetime(\'now\'))
        )',
    ];
    foreach ($statements as $sql) {
        $pdo->exec($sql);
    }

    $settingsColumns = $pdo->query('PRAGMA table_info(user_settings)')->fetchAll();
    $settingsNames = array_map(static fn (array $col): string => (string) $col['name'], $settingsColumns);
    $settingsAdd = [
        'budget_enabled' => 'INTEGER NOT NULL DEFAULT 0',
        'vehicle_enabled' => 'INTEGER NOT NULL DEFAULT 0',
        'transaction_time_enabled' => 'INTEGER NOT NULL DEFAULT 0',
        'language' => "TEXT NOT NULL DEFAULT 'id'",
        'add_button_position' => "TEXT NOT NULL DEFAULT 'right'",
        'quick_amounts' => "TEXT NOT NULL DEFAULT '[25000,50000,100000,250000]'",
        'settings_order' => "TEXT NOT NULL DEFAULT ''",
        'settings_order_enabled' => 'INTEGER NOT NULL DEFAULT 0',
    ];
    foreach ($settingsAdd as $name => $definition) {
        if (!in_array($name, $settingsNames, true)) {
            $pdo->exec("ALTER TABLE user_settings ADD COLUMN $name $definition");
        }
    }

    $categoryColumns = $pdo->query('PRAGMA table_info(categories)')->fetchAll();
    $categoryNames = array_map(static fn (array $col): string => (string) $col['name'], $categoryColumns);
    if (!in_array('vehicle_id', $categoryNames, true)) {
        $pdo->exec('ALTER TABLE categories ADD COLUMN vehicle_id INTEGER REFERENCES vehicles(id) ON DELETE SET NULL');
    }

    $columns = $pdo->query('PRAGMA table_info(transactions)')->fetchAll();
    $names = array_map(static fn (array $col): string => (string) $col['name'], $columns);
    $txAdd = [
        'time' => "TEXT NOT NULL DEFAULT ''",
        'vehicle_id' => 'INTEGER REFERENCES vehicles(id) ON DELETE SET NULL',
        'vehicle_expense_type' => "TEXT NOT NULL DEFAULT ''",
        'odometer' => 'INTEGER',
        'liters' => 'REAL',
        'full_tank' => 'INTEGER NOT NULL DEFAULT 1',
        'fuel_level_percent' => 'REAL',
    ];
    foreach ($txAdd as $name => $definition) {
        if (!in_array($name, $names, true)) {
            $pdo->exec("ALTER TABLE transactions ADD COLUMN $name $definition");
        }
    }
}

function legacy_table_exists(PDO $pdo, string $table): bool
{
    $stmt = $pdo->prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = ?");
    $stmt->execute([$table]);
    return $stmt->fetchColumn() !== false;
}

function copy_legacy_rows(PDO $pdo, PDO $account, string $table, int $userId, array $desiredColumns): void
{
    if (!legacy_table_exists($pdo, $table)) {
        return;
    }
    $legacyColumns = array_map(
        static fn (array $col): string => (string) $col['name'],
        $pdo->query('PRAGMA table_info(' . $table . ')')->fetchAll()
    );
    $columns = array_values(array_intersect($desiredColumns, $legacyColumns));
    if ($columns === []) {
        return;
    }
    if (!in_array('user_id', $columns, true)) {
        return;
    }
    $quoted = implode(', ', array_map(static fn (string $col): string => '"' . $col . '"', $columns));
    $sql = 'INSERT OR IGNORE INTO "' . $table . '" (' . $quoted . ')
            SELECT ' . $quoted . ' FROM legacy."' . $table . '" WHERE "user_id" = ?';
    $account->exec('ATTACH DATABASE ' . $account->quote(central_db_file()) . ' AS legacy');
    try {
        $stmt = $account->prepare($sql);
        $stmt->execute([$userId]);
    } finally {
        $account->exec('DETACH DATABASE legacy');
    }
}

function migrate_legacy_accounts(PDO $pdo): void
{
    if (app_meta_get($pdo, 'accounts_split_v1') === '1') {
        return;
    }

    $users = $pdo->query('SELECT id, username FROM users ORDER BY id')->fetchAll();
    foreach ($users as $user) {
        $userId = (int) $user['id'];
        $username = (string) $user['username'];
        $account = open_account_db($userId, $username);
        $account->exec('PRAGMA foreign_keys = OFF');
        copy_legacy_rows($pdo, $account, 'vehicles', $userId, [
            'id', 'user_id', 'name', 'kind', 'plate', 'fuel_type', 'tank_size',
            'odometer_start', 'oil_interval_km', 'oil_interval_months', 'created_at',
        ]);
        copy_legacy_rows($pdo, $account, 'categories', $userId, [
            'id', 'user_id', 'name', 'icon', 'color', 'sort_order', 'vehicle_id',
        ]);
        copy_legacy_rows($pdo, $account, 'transactions', $userId, [
            'id', 'user_id', 'category_id', 'type', 'amount', 'note', 'date', 'created_at',
            'time', 'vehicle_id', 'vehicle_expense_type', 'odometer', 'liters',
            'full_tank', 'fuel_level_percent',
        ]);
        copy_legacy_rows($pdo, $account, 'budgets', $userId, [
            'id', 'user_id', 'category_id', 'month', 'amount',
        ]);
        copy_legacy_rows($pdo, $account, 'user_settings', $userId, [
            'user_id', 'fiscal_start_day', 'budget_enabled', 'vehicle_enabled',
            'transaction_time_enabled', 'language', 'add_button_position',
            'quick_amounts', 'settings_order', 'settings_order_enabled', 'updated_at',
        ]);
        $account->exec('PRAGMA foreign_keys = ON');
    }

    foreach (['categories', 'transactions', 'budgets', 'vehicles', 'user_settings'] as $table) {
        if (legacy_table_exists($pdo, $table)) {
            $pdo->exec('DELETE FROM "' . $table . '"');
        }
    }
    app_meta_set($pdo, 'accounts_split_v1', '1');
}

function seed_admin_account(PDO $pdo): void
{
    $username = trim((string) (getenv('UANGKU_ADMIN_USER') ?: 'arifnurrohim'));
    if ($username === '') {
        return;
    }

    $adminCount = (int) $pdo->query('SELECT COUNT(*) FROM users WHERE is_admin = 1')->fetchColumn();
    if ($adminCount > 0) {
        return;
    }

    $stmt = $pdo->prepare('SELECT id, username, is_admin FROM users WHERE username = ?');
    $stmt->execute([$username]);
    $existing = $stmt->fetch();
    if ($existing !== false) {
        $userId = (int) $existing['id'];
        if ((int) $existing['is_admin'] !== 1) {
            $pdo->prepare('UPDATE users SET is_admin = 1 WHERE id = ?')->execute([$userId]);
        }
        $account = open_account_db($userId, (string) $existing['username']);
        $count = $account->prepare('SELECT COUNT(*) FROM categories WHERE user_id = ?');
        $count->execute([$userId]);
        if ((int) $count->fetchColumn() === 0) {
            create_default_categories($account, $userId);
        }
        return;
    }

    $password = (string) (getenv('UANGKU_ADMIN_PASSWORD') ?: '');
    if ($password === '') {
        $password = bin2hex(random_bytes(16));
        $passwordFile = data_dir() . '/admin-initial-password.txt';
        $written = @file_put_contents(
            $passwordFile,
            "username={$username}\npassword={$password}\n",
            LOCK_EX
        );
        if ($written !== false) {
            @chmod($passwordFile, 0600);
            error_log('UangKu admin initial password written to ' . $passwordFile);
        } else {
            error_log('UangKu admin initial password generated but could not be written to ' . $passwordFile);
        }
    }

    $insert = $pdo->prepare('INSERT INTO users (username, password_hash, is_admin) VALUES (?, ?, 1)');
    $insert->execute([$username, password_hash($password, PASSWORD_DEFAULT)]);
    $userId = (int) $pdo->lastInsertId();
    create_default_categories(open_account_db($userId, $username), $userId);
}

function create_default_categories(PDO $pdo, int $userId): void
{
    $stmt = $pdo->prepare(
        'INSERT INTO categories (user_id, name, icon, color, sort_order) VALUES (?, ?, ?, ?, ?)'
    );
    foreach (DEFAULT_CATEGORIES as $i => $category) {
        $stmt->execute([$userId, $category[0], $category[1], $category[2], $i]);
    }
}

function seed_sample_data(PDO $pdo, int $userId): void
{
    create_default_categories($pdo, $userId);

    $cats = [];
    $catStmt = $pdo->prepare('SELECT id, name FROM categories WHERE user_id = ?');
    $catStmt->execute([$userId]);
    foreach ($catStmt->fetchAll() as $row) {
        $cats[$row['name']] = (int) $row['id'];
    }

    $today = today_string();
    $month = substr($today, 0, 7);
    $insertTx = $pdo->prepare(
        'INSERT INTO transactions (user_id, category_id, type, amount, note, date, time)
         VALUES (?, ?, ?, ?, ?, ?, ?)'
    );
    $insertTx->execute([$userId, null, 'income', 10300000, 'Gaji bulanan', $month . '-01', '08:00']);

    $expenses = [
        ['Transportasi', 24000, 'Gojek ke Kantor', 0, '07:35'],
        ['Makan & Minum', 28000, 'Kopi Kenangan', 0, '08:20'],
        ['Makan & Minum', 32000, 'Warteg Bahari', 1, '12:10'],
        ['Tagihan & Utilitas', 201500, 'Token Listrik PLN', 2, '19:05'],
        ['Belanja Harian', 185000, 'Superindo Mingguan', 3, '17:40'],
        ['Makan & Minum', 580000, 'Makan keluarga akhir pekan', 4, '18:30'],
        ['Belanja Harian', 155000, 'Indomaret', 5, '20:15'],
        ['Transportasi', 300000, 'Isi bensin', 5, '06:50'],
        ['Tagihan & Utilitas', 648500, 'Internet IndiHome', 6, '09:00'],
        ['Makan & Minum', 1000000, 'Belanja bahan masakan', 6, '10:25'],
        ['Transportasi', 296000, 'Servis motor', 6, '15:45'],
    ];
    foreach ($expenses as $item) {
        $catId = $cats[$item[0]] ?? null;
        $insertTx->execute([
            $userId, $catId, 'expense', $item[1], $item[2], shift_date($today, -$item[3]), $item[4],
        ]);
    }

    $budgets = [
        'Makan & Minum' => 2000000,
        'Tagihan & Utilitas' => 1200000,
        'Transportasi' => 1000000,
        'Belanja Harian' => 800000,
    ];
    $insertBudget = $pdo->prepare(
        'INSERT OR REPLACE INTO budgets (user_id, category_id, month, amount) VALUES (?, ?, ?, ?)'
    );
    foreach ($budgets as $name => $amount) {
        if (isset($cats[$name])) {
            $insertBudget->execute([$userId, $cats[$name], $month, $amount]);
        }
    }
}

function demo_ttl_seconds(): int
{
    $hours = (int) (getenv('UANGKU_DEMO_TTL_HOURS') ?: 24);
    $hours = max(1, min(168, $hours));
    return $hours * 3600;
}

function demo_max_accounts(): int
{
    $max = (int) (getenv('UANGKU_DEMO_MAX') ?: 50);
    return max(1, min(500, $max));
}

function is_demo_user(PDO $pdo, int $userId): bool
{
    $stmt = $pdo->prepare('SELECT 1 FROM demo_accounts WHERE user_id = ?');
    $stmt->execute([$userId]);
    return $stmt->fetchColumn() !== false;
}

function delete_users(PDO $pdo, array $ids): void
{
    $ids = array_values(array_unique(array_filter(
        array_map('intval', $ids),
        static fn (int $id): bool => $id > 0
    )));
    if ($ids === []) {
        return;
    }
    $placeholders = implode(',', array_fill(0, count($ids), '?'));
    $stmt = $pdo->prepare("SELECT id, username FROM users WHERE id IN ($placeholders)");
    $stmt->execute($ids);
    $users = $stmt->fetchAll();
    close_account_connections();
    foreach ($users as $user) {
        delete_account_files((int) $user['id'], (string) $user['username']);
    }
    $delete = $pdo->prepare("DELETE FROM users WHERE id IN ($placeholders)");
    $delete->execute($ids);
}

function purge_expired_demos(PDO $pdo): void
{
    $stmt = $pdo->prepare('SELECT user_id FROM demo_accounts WHERE expires_at <= ?');
    $stmt->execute([time()]);
    delete_users($pdo, $stmt->fetchAll(PDO::FETCH_COLUMN));
}

function trim_demo_accounts(PDO $pdo): void
{
    $max = demo_max_accounts();
    $count = (int) $pdo->query('SELECT COUNT(*) FROM demo_accounts')->fetchColumn();
    $excess = $count - $max + 1;
    if ($excess <= 0) {
        return;
    }
    $stmt = $pdo->prepare('SELECT user_id FROM demo_accounts ORDER BY created_at ASC, user_id ASC LIMIT ?');
    $stmt->bindValue(1, $excess, PDO::PARAM_INT);
    $stmt->execute();
    delete_users($pdo, $stmt->fetchAll(PDO::FETCH_COLUMN));
}

function create_demo_user(PDO $pdo): array
{
    $pdo->beginTransaction();
    try {
        $insert = $pdo->prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)');
        $username = '';
        for ($attempt = 0; $attempt < 5; $attempt++) {
            $candidate = 'demo_' . bin2hex(random_bytes(6));
            try {
                $insert->execute([$candidate, password_hash(bin2hex(random_bytes(16)), PASSWORD_DEFAULT)]);
                $username = $candidate;
                break;
            } catch (PDOException $e) {
                if ((string) $e->getCode() !== '23000') {
                    throw $e;
                }
            }
        }
        if ($username === '') {
            throw new RuntimeException('Gagal membuat username demo yang unik.');
        }

        $userId = (int) $pdo->lastInsertId();
        seed_sample_data(open_account_db($userId, $username), $userId);

        $now = time();
        $expiresAt = $now + demo_ttl_seconds();
        $stmt = $pdo->prepare(
            'INSERT INTO demo_accounts (user_id, created_at, expires_at) VALUES (?, ?, ?)'
        );
        $stmt->execute([$userId, $now, $expiresAt]);

        $pdo->commit();
        return [
            'id' => $userId,
            'username' => $username,
            'isDemo' => true,
            'expiresAt' => $expiresAt,
        ];
    } catch (Throwable $e) {
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }
}

function authorization_bearer_token(): ?string
{
    $header = $_SERVER['HTTP_AUTHORIZATION']
        ?? $_SERVER['REDIRECT_HTTP_AUTHORIZATION']
        ?? '';

    if ($header === '' && function_exists('getallheaders')) {
        foreach (getallheaders() as $name => $value) {
            if (strcasecmp((string) $name, 'Authorization') === 0) {
                $header = (string) $value;
                break;
            }
        }
    }

    if (preg_match('/^\s*Bearer\s+(\S{20,200})\s*$/i', $header, $matches)) {
        return $matches[1];
    }
    return null;
}

function token_hash(string $token): string
{
    return hash('sha256', $token);
}

function issue_api_token(PDO $pdo, int $userId, string $deviceName, ?int $expiresAt = null): array
{
    $deviceName = cut(trim($deviceName), 60);
    if ($deviceName === '') {
        $deviceName = 'android';
    }

    if ($expiresAt === null) {
        $ttlDays = (int) (getenv('UANGKU_TOKEN_TTL_DAYS') ?: 180);
        $ttlDays = max(1, min(3650, $ttlDays));
        $expiresAt = time() + (60 * 60 * 24 * $ttlDays);
    }
    $expiresAt = max(time() + 60, $expiresAt);

    $pdo->prepare('DELETE FROM api_tokens WHERE user_id = ? AND expires_at <= ?')
        ->execute([$userId, time()]);
    $count = $pdo->prepare('SELECT COUNT(*) FROM api_tokens WHERE user_id = ?');
    $count->execute([$userId]);
    if ((int) $count->fetchColumn() >= 20) {
        $pdo->prepare(
            'DELETE FROM api_tokens WHERE id IN (
                SELECT id FROM api_tokens WHERE user_id = ? ORDER BY id ASC LIMIT 1
             )'
        )->execute([$userId]);
    }

    $token = bin2hex(random_bytes(32));
    $insert = $pdo->prepare(
        'INSERT INTO api_tokens (user_id, name, token_hash, expires_at)
         VALUES (?, ?, ?, ?)'
    );
    $insert->execute([$userId, $deviceName, token_hash($token), $expiresAt]);

    return ['token' => $token, 'expiresAt' => $expiresAt];
}

function user_from_token(PDO $pdo, string $token): ?array
{
    $stmt = $pdo->prepare(
        'SELECT u.id, u.username, t.id AS token_id, t.expires_at,
                d.expires_at AS demo_expires_at
           FROM api_tokens t
           JOIN users u ON u.id = t.user_id
           LEFT JOIN demo_accounts d ON d.user_id = u.id
          WHERE t.token_hash = ?'
    );
    $stmt->execute([token_hash($token)]);
    $row = $stmt->fetch();

    if (!$row) {
        return null;
    }

    if ((int) $row['expires_at'] <= time()) {
        $revoke = $pdo->prepare('DELETE FROM api_tokens WHERE id = ?');
        $revoke->execute([(int) $row['token_id']]);
        return null;
    }

    if ($row['demo_expires_at'] !== null && (int) $row['demo_expires_at'] <= time()) {
        delete_users($pdo, [(int) $row['id']]);
        return null;
    }

    $touch = $pdo->prepare('UPDATE api_tokens SET last_used_at = datetime(\'now\') WHERE id = ?');
    $touch->execute([(int) $row['token_id']]);

    return [
        'id' => (int) $row['id'],
        'username' => $row['username'],
        'isDemo' => $row['demo_expires_at'] !== null,
        'demoExpiresAt' => $row['demo_expires_at'] !== null
            ? date('c', (int) $row['demo_expires_at'])
            : null,
    ];
}

function current_user(): ?array
{
    $bearer = authorization_bearer_token();
    if ($bearer !== null) {
        return user_from_token(db(), $bearer);
    }

    if (empty($_SESSION['uid'])) {
        return null;
    }

    $pdo = db();
    $stmt = $pdo->prepare(
        'SELECT u.id, u.username, d.expires_at
           FROM users u
           LEFT JOIN demo_accounts d ON d.user_id = u.id
          WHERE u.id = ?'
    );
    $stmt->execute([(int) $_SESSION['uid']]);
    $user = $stmt->fetch();

    if (!$user) {
        unset($_SESSION['uid']);
        return null;
    }

    if ($user['expires_at'] !== null && (int) $user['expires_at'] <= time()) {
        delete_users($pdo, [(int) $user['id']]);
        unset($_SESSION['uid']);
        return null;
    }

    return [
        'id' => (int) $user['id'],
        'username' => $user['username'],
        'isDemo' => $user['expires_at'] !== null,
        'demoExpiresAt' => $user['expires_at'] !== null
            ? date('c', (int) $user['expires_at'])
            : null,
    ];
}

function require_auth(): array
{
    $user = current_user();
    if (!$user) {
        respond(['error' => 'Silakan masuk terlebih dahulu.'], 401);
    }
    return $user;
}

function category_progress(PDO $pdo, int $userId, string $month, int $startDay): array
{
    $bounds = period_bounds($month, $startDay);
    $stmt = $pdo->prepare(
        "SELECT c.id, c.name, c.icon, c.color,
                COALESCE(SUM(t.amount), 0) AS spent,
                COALESCE(MAX(b.amount), 0) AS budget
           FROM categories c
           LEFT JOIN transactions t
             ON t.category_id = c.id AND t.user_id = c.user_id
            AND t.type = 'expense' AND t.date BETWEEN ? AND ?
           LEFT JOIN budgets b
             ON b.category_id = c.id AND b.user_id = c.user_id AND b.month = ?
          WHERE c.user_id = ?
          GROUP BY c.id
          ORDER BY c.sort_order ASC, c.id ASC"
    );
    $stmt->execute([$bounds['start'], $bounds['end'], $month, $userId]);

    $out = [];
    foreach ($stmt->fetchAll() as $row) {
        $spent = (int) $row['spent'];
        $budget = (int) $row['budget'];
        $ratio = $budget > 0 ? $spent / $budget : ($spent > 0 ? 1 : 0);
        $status = $ratio > 1 ? 'over' : ($ratio >= 0.8 ? 'warning' : 'safe');
        $out[] = [
            'id' => (int) $row['id'],
            'name' => $row['name'],
            'icon' => $row['icon'],
            'color' => $row['color'],
            'spent' => $spent,
            'budget' => $budget,
            'remaining' => $budget - $spent,
            'percent' => (int) round($ratio * 100),
            'status' => $status,
        ];
    }
    return $out;
}

function budget_totals(array $progress): array
{
    $budget = 0;
    $spent = 0;
    foreach ($progress as $cat) {
        $budget += $cat['budget'];
        $spent += $cat['spent'];
    }
    return [
        'budget' => $budget,
        'spent' => $spent,
        'remaining' => $budget - $spent,
        'percent' => $budget > 0 ? (int) round(($spent / $budget) * 100) : 0,
    ];
}

function transaction_row(array $row): array
{
    $type = $row['type'];
    return [
        'id' => (int) $row['id'],
        'type' => $type,
        'amount' => (int) $row['amount'],
        'note' => $row['note'] ?? '',
        'date' => $row['date'],
        'time' => $row['time'] ?? '',
        'categoryId' => ($row['category_id'] ?? null) === null ? null : (int) $row['category_id'],
        'categoryName' => $row['category_name'] ?? ($type === 'income' ? 'Pemasukan' : 'Tanpa kategori'),
        'icon' => $row['icon'] ?? ($type === 'income' ? 'payments' : 'category'),
        'color' => $row['color'] ?? ($type === 'income' ? 'success' : 'primary'),
        'vehicleId' => ($row['vehicle_id'] ?? null) === null ? null : (int) $row['vehicle_id'],
        'vehicleName' => $row['vehicle_name'] ?? '',
        'vehicleExpenseType' => $row['vehicle_expense_type'] ?? '',
        'odometer' => ($row['odometer'] ?? null) === null ? null : (int) $row['odometer'],
        'liters' => ($row['liters'] ?? null) === null ? null : (float) $row['liters'],
        'fullTank' => !isset($row['full_tank']) || (int) $row['full_tank'] === 1,
        'fuelLevelPercent' => ($row['fuel_level_percent'] ?? null) === null ? null : (float) $row['fuel_level_percent'],
    ];
}

function fetch_transaction(PDO $pdo, int $userId, int $id): ?array
{
    $stmt = $pdo->prepare(
        'SELECT t.id, t.type, t.amount, t.note, t.date, t.time, t.category_id,
                t.vehicle_id, t.vehicle_expense_type, t.odometer, t.liters, t.full_tank, t.fuel_level_percent,
                v.name AS vehicle_name, c.name AS category_name, c.icon, c.color
           FROM transactions t
           LEFT JOIN categories c ON c.id = t.category_id
           LEFT JOIN vehicles v ON v.id = t.vehicle_id
          WHERE t.id = ? AND t.user_id = ?'
    );
    $stmt->execute([$id, $userId]);
    $row = $stmt->fetch();
    return $row ? transaction_row($row) : null;
}

function vehicle_row(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'name' => $row['name'],
        'kind' => $row['kind'],
        'plate' => $row['plate'] ?? '',
        'fuelType' => $row['fuel_type'] ?? 'gasoline',
        'tankSize' => (float) ($row['tank_size'] ?? 0),
        'odometerStart' => (int) ($row['odometer_start'] ?? 0),
        'oilIntervalKm' => (int) ($row['oil_interval_km'] ?? 5000),
        'oilIntervalMonths' => (int) ($row['oil_interval_months'] ?? 6),
        'createdAt' => $row['created_at'] ?? '',
    ];
}

function vehicle_find(PDO $pdo, int $userId, int $id): ?array
{
    $stmt = $pdo->prepare('SELECT * FROM vehicles WHERE id = ? AND user_id = ?');
    $stmt->execute([$id, $userId]);
    $row = $stmt->fetch();
    return $row ? vehicle_row($row) : null;
}

function vehicle_stats(PDO $pdo, int $userId, array $vehicle): array
{
    $vehicleId = (int) $vehicle['id'];
    $stmt = $pdo->prepare(
        'SELECT t.id, t.type, t.amount, t.note, t.date, t.time, t.category_id,
                t.vehicle_id, t.vehicle_expense_type, t.odometer, t.liters, t.full_tank, t.fuel_level_percent,
                v.name AS vehicle_name, c.name AS category_name, c.icon, c.color
           FROM transactions t
           LEFT JOIN categories c ON c.id = t.category_id
           LEFT JOIN vehicles v ON v.id = t.vehicle_id
          WHERE t.user_id = ? AND t.vehicle_id = ?
          ORDER BY t.date ASC, t.time ASC, t.id ASC'
    );
    $stmt->execute([$userId, $vehicleId]);
    $expenses = array_map('transaction_row', $stmt->fetchAll());

    $totalSpent = 0;
    $totalLiters = 0.0;
    $lastOdometer = (int) $vehicle['odometerStart'];
    $lastOil = null;
    $byType = [];

    foreach ($expenses as $expense) {
        $totalSpent += (int) $expense['amount'];
        if ($expense['odometer'] !== null) {
            $lastOdometer = max($lastOdometer, (int) $expense['odometer']);
        }
        $type = (string) $expense['vehicleExpenseType'];
        if ($type === '') {
            $type = 'other';
        }
        if (!isset($byType[$type])) {
            $byType[$type] = ['type' => $type, 'amount' => 0, 'count' => 0];
        }
        $byType[$type]['amount'] += (int) $expense['amount'];
        $byType[$type]['count']++;
        if ($type === 'oil') {
            $lastOil = $expense;
        }
    }

    $fuel = array_values(array_filter(
        $expenses,
        static fn (array $expense): bool => $expense['vehicleExpenseType'] === 'fuel'
    ));
    $consume = [];
    $averageConsumption = null;
    $lastConsumption = null;
    $totalBurned = null;
    $distanceTracked = null;
    $hasFuelLevel = false;
    foreach ($fuel as $entry) {
        $totalLiters += $entry['liters'] === null ? 0.0 : (float) $entry['liters'];
        if ($entry['fuelLevelPercent'] !== null) {
            $hasFuelLevel = true;
        }
    }

    if ($hasFuelLevel && (float) $vehicle['tankSize'] > 0) {
        $baselineIndex = null;
        foreach ($fuel as $index => $entry) {
            if ($entry['fuelLevelPercent'] !== null
                && (float) $entry['fuelLevelPercent'] >= 100
                && $entry['odometer'] !== null) {
                $baselineIndex = $index;
                break;
            }
        }
        if ($baselineIndex !== null) {
            $baselineOdometer = (int) $fuel[$baselineIndex]['odometer'];
            $fuelAdded = 0.0;
            $latest = null;
            for ($index = $baselineIndex + 1; $index < count($fuel); $index++) {
                $entry = $fuel[$index];
                $fuelAdded += $entry['liters'] === null ? 0.0 : (float) $entry['liters'];
                if ($entry['odometer'] !== null
                    && ($latest === null || (int) $entry['odometer'] >= (int) $latest['odometer'])) {
                    $latest = $entry;
                }
            }
            if ($latest !== null) {
                $level = $latest['fuelLevelPercent'];
                if ($level === null) {
                    $level = $latest['fullTank'] ? 100.0 : 0.0;
                }
                $fuelInTank = (float) $vehicle['tankSize'] * ((float) $level / 100);
                $burned = (float) $vehicle['tankSize'] + $fuelAdded - $fuelInTank;
                $distance = (int) $latest['odometer'] - $baselineOdometer;
                if ($burned > 0 && $distance > 0) {
                    $averageConsumption = round(($burned / $distance) * 100, 2);
                    $totalBurned = round($burned, 2);
                    $tracked = (int) $latest['odometer'] - (int) $vehicle['odometerStart'];
                    $distanceTracked = $tracked > 0 ? $tracked : null;
                }
            }
        }
    }

    if ($averageConsumption === null) {
        $lastFullOdometer = null;
        $segmentLiters = 0.0;
        foreach ($fuel as $index => $entry) {
            $liters = $entry['liters'] === null ? 0.0 : (float) $entry['liters'];
            $odometer = $entry['odometer'];
            if ($odometer === null || $liters <= 0) {
                continue;
            }
            if ($lastFullOdometer === null) {
                if ($entry['fullTank']) {
                    $lastFullOdometer = (int) $odometer;
                    $segmentLiters = 0.0;
                }
                continue;
            }
            $segmentLiters += $liters;
            if ($entry['fullTank']) {
                $distance = (int) $odometer - $lastFullOdometer;
                if ($distance > 0 && $segmentLiters > 0) {
                    $value = ($segmentLiters / $distance) * 100;
                    $consume[] = $value;
                    $fuel[$index]['consumption'] = round($value, 2);
                }
                $lastFullOdometer = (int) $odometer;
                $segmentLiters = 0.0;
            }
        }
        $averageConsumption = $consume
            ? round(array_sum($consume) / count($consume), 2)
            : null;
        $lastConsumption = $consume ? round($consume[count($consume) - 1], 2) : null;
    }

    $fuelHistory = [];
    foreach ($fuel as $entry) {
        $entry['consumption'] = $entry['consumption'] ?? null;
        $fuelHistory[] = $entry;
    }

    $oilIntervalKm = max(0, (int) $vehicle['oilIntervalKm']);
    $oilIntervalMonths = max(0, (int) $vehicle['oilIntervalMonths']);
    $oilBaseOdometer = $lastOil && $lastOil['odometer'] !== null
        ? (int) $lastOil['odometer']
        : (int) $vehicle['odometerStart'];
    $oilNextOdometer = $oilIntervalKm > 0 ? $oilBaseOdometer + $oilIntervalKm : null;
    $oilRemainingKm = $oilNextOdometer === null ? null : $oilNextOdometer - $lastOdometer;

    $oilBaseDate = $lastOil && $lastOil['date']
        ? $lastOil['date']
        : substr((string) $vehicle['createdAt'], 0, 10);
    if ($oilBaseDate === '') {
        $oilBaseDate = today_string();
    }
    $oilNextDate = null;
    $oilDaysRemaining = null;
    if ($oilIntervalMonths > 0) {
        $base = DateTimeImmutable::createFromFormat('!Y-m-d', $oilBaseDate);
        if ($base) {
            $next = $base->modify('+' . $oilIntervalMonths . ' months');
            $oilNextDate = $next->format('Y-m-d');
            $oilDaysRemaining = (int) (new DateTimeImmutable(today_string()))->diff($next)->format('%r%a');
        }
    }
    $oilStatus = 'ok';
    if (($oilRemainingKm !== null && $oilRemainingKm <= 0)
        || ($oilDaysRemaining !== null && $oilDaysRemaining <= 0)) {
        $oilStatus = 'critical';
    } elseif (($oilRemainingKm !== null && $oilRemainingKm <= 500)
        || ($oilDaysRemaining !== null && $oilDaysRemaining <= 30)) {
        $oilStatus = 'warning';
    }
    if ($oilRemainingKm === null && $oilDaysRemaining === null) {
        $oilStatus = 'none';
    }

    $weekly = [];
    $weekStart = new DateTimeImmutable('monday this week');
    for ($i = 7; $i >= 0; $i--) {
        $start = $weekStart->modify('-' . $i . ' weeks');
        $end = $start->modify('+6 days');
        $total = 0;
        foreach ($expenses as $expense) {
            if ($expense['date'] >= $start->format('Y-m-d')
                && $expense['date'] <= $end->format('Y-m-d')) {
                $total += (int) $expense['amount'];
            }
        }
        $weekly[] = [
            'label' => $start->format('d/m'),
            'start' => $start->format('Y-m-d'),
            'end' => $end->format('Y-m-d'),
            'total' => $total,
        ];
    }

    return [
        'expenses' => array_reverse($expenses),
        'fuelHistory' => array_reverse($fuelHistory),
        'totalSpent' => $totalSpent,
        'lastOdometer' => $lastOdometer,
        'totalLiters' => round($totalLiters, 2),
        'totalBurned' => $totalBurned,
        'distanceTracked' => $distanceTracked,
        'fuelCount' => count($fuel),
        'averageConsumption' => $averageConsumption,
        'lastConsumption' => $lastConsumption,
        'byType' => array_values($byType),
        'weekly' => $weekly,
        'oil' => [
            'lastOdometer' => $lastOil && $lastOil['odometer'] !== null ? (int) $lastOil['odometer'] : null,
            'lastDate' => $lastOil['date'] ?? '',
            'nextOdometer' => $oilNextOdometer,
            'remainingKm' => $oilRemainingKm,
            'nextDate' => $oilNextDate,
            'daysRemaining' => $oilDaysRemaining,
            'status' => $oilStatus,
        ],
    ];
}

function vehicle_payload(PDO $pdo, int $userId, array $vehicle): array
{
    return array_merge($vehicle, ['stats' => vehicle_stats($pdo, $userId, $vehicle)]);
}

function vehicle_payload_from_input(array $body, ?array $existing = null): array
{
    $name = array_key_exists('name', $body)
        ? trim((string) $body['name'])
        : (string) ($existing['name'] ?? '');
    if ($name === '' || text_length($name) > 60) {
        return ['error' => 'Nama kendaraan wajib diisi maksimal 60 karakter.'];
    }

    $kind = array_key_exists('kind', $body)
        ? (string) $body['kind']
        : (string) ($existing['kind'] ?? 'car');
    if (!in_array($kind, ['car', 'motorcycle', 'other'], true)) {
        return ['error' => 'Jenis kendaraan tidak valid.'];
    }

    $fuelType = array_key_exists('fuelType', $body)
        ? (string) $body['fuelType']
        : (string) ($existing['fuelType'] ?? 'gasoline');
    if (!in_array($fuelType, ['gasoline', 'diesel', 'electric', 'hybrid', 'other'], true)) {
        return ['error' => 'Jenis bahan bakar tidak valid.'];
    }

    $plate = array_key_exists('plate', $body)
        ? cut(trim((string) $body['plate']), 30)
        : (string) ($existing['plate'] ?? '');

    $tankSize = (float) ($existing['tankSize'] ?? 0);
    if (array_key_exists('tankSize', $body)) {
        if (!is_numeric($body['tankSize']) || (float) $body['tankSize'] < 0 || (float) $body['tankSize'] > 1000) {
            return ['error' => 'Kapasitas tangki harus antara 0 dan 1000 liter.'];
        }
        $tankSize = round((float) $body['tankSize'], 2);
    }

    $odometerStart = (int) ($existing['odometerStart'] ?? 0);
    if (array_key_exists('odometerStart', $body)) {
        $odometerStart = require_int($body['odometerStart'], 0, 100000000);
        if ($odometerStart === null) {
            return ['error' => 'Odometer awal tidak valid.'];
        }
    }

    $oilIntervalKm = (int) ($existing['oilIntervalKm'] ?? 5000);
    if (array_key_exists('oilIntervalKm', $body)) {
        $oilIntervalKm = require_int($body['oilIntervalKm'], 0, 1000000);
        if ($oilIntervalKm === null) {
            return ['error' => 'Interval oli (km) tidak valid.'];
        }
    }

    $oilIntervalMonths = (int) ($existing['oilIntervalMonths'] ?? 6);
    if (array_key_exists('oilIntervalMonths', $body)) {
        $oilIntervalMonths = require_int($body['oilIntervalMonths'], 0, 120);
        if ($oilIntervalMonths === null) {
            return ['error' => 'Interval oli (bulan) tidak valid.'];
        }
    }

    return [
        'data' => [
            'name' => $name,
            'kind' => $kind,
            'plate' => $plate,
            'fuelType' => $fuelType,
            'tankSize' => $tankSize,
            'odometerStart' => $odometerStart,
            'oilIntervalKm' => $oilIntervalKm,
            'oilIntervalMonths' => $oilIntervalMonths,
        ],
    ];
}


function vehicle_expense_type_from_category_name(string $name): string
{
    $key = strtolower(preg_replace('/[^a-z0-9]+/', '', $name) ?? '');
    if (str_contains($key, 'fuel')) return 'fuel';
    if (str_contains($key, 'oil') || str_contains($key, 'oli')) return 'oil';
    if (str_contains($key, 'insurance') || str_contains($key, 'asuransi')) return 'insurance';
    if (str_contains($key, 'tax') || str_contains($key, 'pajak')) return 'tax';
    if (str_contains($key, 'service') || str_contains($key, 'servis')) return 'service';
    if (str_contains($key, 'accessor') || str_contains($key, 'aksesori')) return 'accessories';
    if (str_contains($key, 'purchase') || str_contains($key, 'pembelian')) return 'purchase';
    return 'other';
}

function vehicle_expense_payload_from_input(PDO $pdo, int $userId, array $body): array
{
    $amount = require_int($body['amount'] ?? null, 1, 999999999999);
    if ($amount === null) {
        return ['error' => 'Nominal biaya kendaraan tidak valid.'];
    }
    $expenseType = isset($body['expenseType']) && is_string($body['expenseType'])
        ? $body['expenseType']
        : 'other';
    if (!in_array($expenseType, ['fuel', 'service', 'oil', 'insurance', 'tax', 'purchase', 'accessories', 'other'], true)) {
        return ['error' => 'Jenis biaya kendaraan tidak valid.'];
    }
    $date = valid_date_string($body['date'] ?? today_string());
    if ($date === null) {
        return ['error' => 'Tanggal biaya kendaraan tidak valid.'];
    }
    $time = normalize_time($body['time'] ?? '');
    if ($time === null) {
        return ['error' => 'Waktu biaya kendaraan tidak valid.'];
    }
    $categoryId = null;
    if (isset($body['categoryId']) && $body['categoryId'] !== '' && $body['categoryId'] !== null) {
        $categoryId = require_int($body['categoryId'], 1, PHP_INT_MAX);
        $check = $pdo->prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?');
        $check->execute([$categoryId, $userId]);
        if ($check->fetchColumn() === false) {
            return ['error' => 'Kategori tidak ditemukan.'];
        }
    }

    $odometer = null;
    if (isset($body['odometer']) && $body['odometer'] !== '' && $body['odometer'] !== null) {
        $odometer = require_int($body['odometer'], 0, 100000000);
        if ($odometer === null) {
            return ['error' => 'Odometer tidak valid.'];
        }
    }
    $liters = null;
    if (isset($body['liters']) && $body['liters'] !== '' && $body['liters'] !== null) {
        if (!is_numeric($body['liters']) || (float) $body['liters'] < 0 || (float) $body['liters'] > 10000) {
            return ['error' => 'Jumlah liter tidak valid.'];
        }
        $liters = round((float) $body['liters'], 2);
    }
    $fuelLevelPercent = null;
    if (isset($body['fuelLevelPercent']) && $body['fuelLevelPercent'] !== '' && $body['fuelLevelPercent'] !== null) {
        if (!is_numeric($body['fuelLevelPercent'])
            || (float) $body['fuelLevelPercent'] < 0
            || (float) $body['fuelLevelPercent'] > 100) {
            return ['error' => 'Level tangki harus antara 0 dan 100 persen.'];
        }
        $fuelLevelPercent = round((float) $body['fuelLevelPercent'], 2);
    }
    if ($expenseType === 'fuel') {
        if ($liters === null || $liters <= 0) {
            return ['error' => 'Jumlah liter wajib diisi untuk bahan bakar.'];
        }
        if ($fuelLevelPercent === null) {
            $fuelLevelPercent = 100.0;
        }
    }
    $fullTank = bool_value($body['fullTank'] ?? ($fuelLevelPercent !== null && $fuelLevelPercent >= 100));
    if ($fullTank === null) {
        $fullTank = $fuelLevelPercent !== null && $fuelLevelPercent >= 100;
    }
    if ($expenseType === 'fuel' && $fullTank) {
        $fuelLevelPercent = 100.0;
    }
    if ($expenseType === 'fuel' && $fuelLevelPercent !== null && $fuelLevelPercent < 100) {
        $fullTank = false;
    }
    if ($expenseType !== 'fuel') {
        $fuelLevelPercent = null;
        $fullTank = true;
    }

    return [
        'data' => [
            'amount' => $amount,
            'expenseType' => $expenseType,
            'date' => $date,
            'time' => $time,
            'categoryId' => $categoryId,
            'odometer' => $odometer,
            'liters' => $liters,
            'fullTank' => $fullTank,
            'fuelLevelPercent' => $fuelLevelPercent,
            'note' => cut(trim((string) ($body['note'] ?? '')), 200),
        ],
    ];
}

function csv_export_data(PDO $pdo, int $userId): array
{
    $stmt = $pdo->prepare(
        'SELECT t.date, t.time, t.type, t.amount, t.note, c.name AS category_name,
                t.vehicle_id, t.vehicle_expense_type, t.odometer, t.liters, t.full_tank,
                t.fuel_level_percent, v.name AS vehicle_name, v.kind AS vehicle_kind,
                v.tank_size, v.odometer_start, v.oil_interval_km, v.oil_interval_months
           FROM transactions t
           LEFT JOIN categories c ON c.id = t.category_id
           LEFT JOIN vehicles v ON v.id = t.vehicle_id
          WHERE t.user_id = ?
          ORDER BY t.date ASC, t.time ASC, t.id ASC'
    );
    $stmt->execute([$userId]);

    $fh = fopen('php://temp', 'r+');
    if ($fh === false) {
        throw new RuntimeException('Gagal membuat file CSV.');
    }
    fputcsv($fh, [
        'Tanggal', 'Waktu', 'Jenis', 'Kategori', 'Catatan', 'Nominal',
        'Kendaraan', 'JenisKendaraan', 'TipeBiaya', 'Odometer', 'Liter',
        'LevelTangki', 'FullTank', 'Tangki', 'OdometerAwal', 'IntervalOliKm',
        'IntervalOliBulan',
    ], ',', '"', '');

    $count = 0;
    foreach ($stmt->fetchAll() as $row) {
        $isVehicle = $row['vehicle_id'] !== null;
        fputcsv($fh, [
            $row['date'],
            $row['time'] ?? '',
            $row['type'] === 'income' ? 'Pemasukan' : 'Pengeluaran',
            $row['category_name'] ?? '',
            str_replace(["\r\n", "\r", "\n"], ' ', (string) $row['note']),
            (string) (int) $row['amount'],
            $isVehicle ? (string) $row['vehicle_name'] : '',
            $isVehicle ? (string) $row['vehicle_kind'] : '',
            $isVehicle ? (string) $row['vehicle_expense_type'] : '',
            $isVehicle && $row['odometer'] !== null ? (string) (int) $row['odometer'] : '',
            $isVehicle && $row['liters'] !== null ? (string) (float) $row['liters'] : '',
            $isVehicle && $row['fuel_level_percent'] !== null ? (string) (float) $row['fuel_level_percent'] : '',
            $isVehicle ? (string) (int) $row['full_tank'] : '',
            $isVehicle ? (string) (float) $row['tank_size'] : '',
            $isVehicle ? (string) (int) $row['odometer_start'] : '',
            $isVehicle ? (string) (int) $row['oil_interval_km'] : '',
            $isVehicle ? (string) (int) $row['oil_interval_months'] : '',
        ], ',', '"', '');
        $count++;
    }

    rewind($fh);
    $csv = stream_get_contents($fh);
    fclose($fh);
    if ($csv === false) {
        throw new RuntimeException('Gagal membaca file CSV.');
    }

    return [
        'csv' => "\xEF\xBB\xBF" . $csv,
        'count' => $count,
        'filename' => 'uangku-transaksi-' . date('Ymd-His') . '.csv',
    ];
}

function csv_header_key(string $header): string
{
    $header = strtolower(trim($header));
    $header = preg_replace('/^\xEF\xBB\xBF/', '', $header) ?? $header;
    $key = preg_replace('/[^a-z0-9]/', '', $header) ?? $header;
    $aliases = [
        'tanggal' => 'date',
        'date' => 'date',
        'waktu' => 'time',
        'jam' => 'time',
        'time' => 'time',
        'jenis' => 'type',
        'tipe' => 'type',
        'type' => 'type',
        'kategori' => 'category',
        'category' => 'category',
        'catatan' => 'note',
        'keterangan' => 'note',
        'note' => 'note',
        'nominal' => 'amount',
        'jumlah' => 'amount',
        'amount' => 'amount',
        'kendaraan' => 'vehicle',
        'vehicle' => 'vehicle',
        'jeniskendaraan' => 'vehicleKind',
        'vehiclekind' => 'vehicleKind',
        'tipebiaya' => 'vehicleExpenseType',
        'expensetype' => 'vehicleExpenseType',
        'vehicleexpensetype' => 'vehicleExpenseType',
        'odometer' => 'odometer',
        'kilometer' => 'odometer',
        'liter' => 'liters',
        'liters' => 'liters',
        'leveltangki' => 'fuelLevelPercent',
        'fuellevelpercent' => 'fuelLevelPercent',
        'fulltank' => 'fullTank',
        'tangki' => 'tankSize',
        'tanksize' => 'tankSize',
        'odometerawal' => 'odometerStart',
        'odometerstart' => 'odometerStart',
        'intervalolikm' => 'oilIntervalKm',
        'olichangeintervalkm' => 'oilIntervalKm',
        'intervalolibulan' => 'oilIntervalMonths',
        'olichangeintervalmonths' => 'oilIntervalMonths',
        'asuransi' => 'insuranceExpiry',
        'insurance' => 'insuranceExpiry',
        'insuranceexpiry' => 'insuranceExpiry',
        'pajak' => 'taxExpiry',
        'tax' => 'taxExpiry',
        'taxexpiry' => 'taxExpiry',
    ];
    return $aliases[$key] ?? $key;
}

function csv_type_value(string $value): ?string
{
    $value = strtolower(trim($value));
    if (in_array($value, ['pemasukan', 'masuk', 'income'], true)) {
        return 'income';
    }
    if (in_array($value, ['pengeluaran', 'keluar', 'expense'], true)) {
        return 'expense';
    }
    return null;
}

function csv_amount_value(string $value): ?int
{
    $value = trim($value);
    $value = preg_replace('/^rp\.?\s*/i', '', $value) ?? $value;
    $value = str_replace([' ', '.'], '', $value);
    if (!preg_match('/^\d+$/', $value)) {
        return null;
    }
    $amount = (int) $value;
    return ($amount >= 1 && $amount <= 999999999999) ? $amount : null;
}

function csv_number_value(string $value, float $min, float $max, bool $integer = false): array
{
    if ($value === '') {
        return ['value' => null];
    }
    if (!is_numeric($value)) {
        return ['error' => true];
    }
    $number = (float) $value;
    if ($number < $min || $number > $max) {
        return ['error' => true];
    }
    return ['value' => $integer ? (int) $number : round($number, 2)];
}

function csv_vehicle_kind_value(string $value): ?string
{
    $key = preg_replace('/[^a-z0-9]/', '', strtolower(trim($value))) ?? '';
    if ($key === '') {
        return '';
    }
    if (in_array($key, ['car', 'mobil'], true)) {
        return 'car';
    }
    if (in_array($key, ['motorcycle', 'motor', 'sepedamotor'], true)) {
        return 'motorcycle';
    }
    if (in_array($key, ['other', 'lainnya'], true)) {
        return 'other';
    }
    return null;
}

function csv_vehicle_expense_type_value(string $value): ?string
{
    $key = preg_replace('/[^a-z0-9]/', '', strtolower(trim($value))) ?? '';
    if ($key === '') {
        return '';
    }
    $map = [
        'fuel' => 'fuel',
        'bbm' => 'fuel',
        'bensin' => 'fuel',
        'service' => 'service',
        'servis' => 'service',
        'oil' => 'oil',
        'oli' => 'oil',
        'oilchange' => 'oil',
        'gantioli' => 'oil',
        'insurance' => 'insurance',
        'asuransi' => 'insurance',
        'tax' => 'tax',
        'pajak' => 'tax',
        'purchase' => 'purchase',
        'pembelian' => 'purchase',
        'accessories' => 'accessories',
        'aksesoris' => 'accessories',
        'other' => 'other',
        'lainnya' => 'other',
    ];
    return $map[$key] ?? null;
}

function parse_csv_transactions(string $csv): array
{
    if (strlen($csv) > 5 * 1024 * 1024) {
        throw new InvalidArgumentException('Ukuran file CSV maksimal 5 MB.');
    }
    $csv = preg_replace('/^\xEF\xBB\xBF/', '', $csv) ?? $csv;
    if (trim($csv) === '') {
        throw new InvalidArgumentException('File CSV kosong.');
    }

    $fh = fopen('php://temp', 'r+');
    if ($fh === false) {
        throw new RuntimeException('Gagal membuat file CSV.');
    }
    fwrite($fh, $csv);
    rewind($fh);

    $header = fgetcsv($fh, 0, ',', '"', '');
    if (!is_array($header)) {
        fclose($fh);
        throw new InvalidArgumentException('Header CSV tidak ditemukan.');
    }

    $allowed = [
        'date', 'time', 'type', 'category', 'note', 'amount',
        'vehicle', 'vehicleKind', 'vehicleExpenseType', 'odometer', 'liters',
        'fuelLevelPercent', 'fullTank', 'tankSize', 'odometerStart',
        'oilIntervalKm', 'oilIntervalMonths', 'insuranceExpiry', 'taxExpiry',
    ];
    $index = [];
    foreach ($header as $position => $name) {
        $key = csv_header_key((string) $name);
        if ($key === '') {
            continue;
        }
        if (!in_array($key, $allowed, true)) {
            fclose($fh);
            throw new InvalidArgumentException('Kolom CSV tidak dikenal: ' . $name . '.');
        }
        if (!isset($index[$key])) {
            $index[$key] = $position;
        }
    }
    foreach (['date', 'type', 'amount'] as $required) {
        if (!isset($index[$required])) {
            fclose($fh);
            throw new InvalidArgumentException('Kolom wajib tidak ditemukan: ' . $required . '.');
        }
    }

    $rows = [];
    $line = 1;
    while (($row = fgetcsv($fh, 0, ',', '"', '')) !== false) {
        $line++;
        if ($row === [null] || (count($row) === 1 && trim((string) $row[0]) === '')) {
            continue;
        }

        $cell = static function (string $key) use ($row, $index): string {
            if (!isset($index[$key])) {
                return '';
            }
            return trim((string) ($row[$index[$key]] ?? ''));
        };

        $date = $cell('date');
        if (!preg_match(DATE_RE, $date)) {
            fclose($fh);
            throw new InvalidArgumentException("Baris $line: tanggal harus berformat YYYY-MM-DD.");
        }
        [$y, $m, $d] = array_map('intval', explode('-', $date));
        if (!checkdate($m, $d, $y)) {
            fclose($fh);
            throw new InvalidArgumentException("Baris $line: tanggal tidak valid.");
        }

        $time = normalize_time($cell('time'));
        if ($time === null) {
            fclose($fh);
            throw new InvalidArgumentException("Baris $line: waktu harus berformat HH:MM.");
        }

        $type = csv_type_value($cell('type'));
        if ($type === null) {
            fclose($fh);
            throw new InvalidArgumentException("Baris $line: jenis harus Pemasukan atau Pengeluaran.");
        }

        $amount = csv_amount_value($cell('amount'));
        if ($amount === null) {
            fclose($fh);
            throw new InvalidArgumentException("Baris $line: nominal tidak valid.");
        }

        $category = $cell('category');
        if (text_length($category) > 40) {
            fclose($fh);
            throw new InvalidArgumentException("Baris $line: nama kategori maksimal 40 karakter.");
        }

        $note = cut(str_replace(["\r\n", "\r", "\n"], ' ', $cell('note')), 200);
        $vehicle = $cell('vehicle');
        if (text_length($vehicle) > 60) {
            fclose($fh);
            throw new InvalidArgumentException("Baris $line: nama kendaraan maksimal 60 karakter.");
        }

        $vehicleKind = '';
        $vehicleExpenseType = '';
        $odometer = null;
        $liters = null;
        $fuelLevelPercent = null;
        $fullTank = null;
        $tankSize = null;
        $odometerStart = null;
        $oilIntervalKm = null;
        $oilIntervalMonths = null;

        if ($vehicle !== '') {
            $vehicleKind = csv_vehicle_kind_value($cell('vehicleKind'));
            if ($vehicleKind === null) {
                fclose($fh);
                throw new InvalidArgumentException("Baris $line: jenis kendaraan tidak valid.");
            }
            if ($vehicleKind === '') {
                $vehicleKind = 'car';
            }

            $vehicleExpenseType = csv_vehicle_expense_type_value($cell('vehicleExpenseType'));
            if ($vehicleExpenseType === null) {
                fclose($fh);
                throw new InvalidArgumentException("Baris $line: tipe biaya kendaraan tidak valid.");
            }
            if ($vehicleExpenseType === '') {
                $vehicleExpenseType = 'other';
            }

            $odometerValue = csv_number_value($cell('odometer'), 0, 100000000, true);
            if (isset($odometerValue['error'])) {
                fclose($fh);
                throw new InvalidArgumentException("Baris $line: odometer tidak valid.");
            }
            $odometer = $odometerValue['value'];

            $litersValue = csv_number_value($cell('liters'), 0, 10000);
            if (isset($litersValue['error'])) {
                fclose($fh);
                throw new InvalidArgumentException("Baris $line: jumlah liter tidak valid.");
            }
            $liters = $litersValue['value'];

            $levelValue = csv_number_value($cell('fuelLevelPercent'), 0, 100);
            if (isset($levelValue['error'])) {
                fclose($fh);
                throw new InvalidArgumentException("Baris $line: level tangki tidak valid.");
            }
            $fuelLevelPercent = $levelValue['value'];

            $fullTankCell = $cell('fullTank');
            if ($fullTankCell !== '') {
                $fullTank = bool_value($fullTankCell);
                if ($fullTank === null) {
                    fclose($fh);
                    throw new InvalidArgumentException("Baris $line: nilai tangki penuh tidak valid.");
                }
            }

            if ($vehicleExpenseType === 'fuel') {
                if ($odometer === null || $liters === null || $liters <= 0) {
                    fclose($fh);
                    throw new InvalidArgumentException("Baris $line: odometer dan liter wajib untuk bahan bakar.");
                }
                if ($fuelLevelPercent === null) {
                    $fuelLevelPercent = 100.0;
                }
                if ($fullTank === null) {
                    $fullTank = $fuelLevelPercent >= 100;
                }
                if ($fullTank) {
                    $fuelLevelPercent = 100.0;
                }
                if ($fuelLevelPercent < 100) {
                    $fullTank = false;
                }
            } else {
                $liters = null;
                $fuelLevelPercent = null;
                $fullTank = true;
            }

            $tankValue = csv_number_value($cell('tankSize'), 0, 1000);
            if (isset($tankValue['error'])) {
                fclose($fh);
                throw new InvalidArgumentException("Baris $line: kapasitas tangki tidak valid.");
            }
            $tankSize = $tankValue['value'];

            $startValue = csv_number_value($cell('odometerStart'), 0, 100000000, true);
            if (isset($startValue['error'])) {
                fclose($fh);
                throw new InvalidArgumentException("Baris $line: odometer awal tidak valid.");
            }
            $odometerStart = $startValue['value'];

            $oilKmValue = csv_number_value($cell('oilIntervalKm'), 0, 1000000, true);
            if (isset($oilKmValue['error'])) {
                fclose($fh);
                throw new InvalidArgumentException("Baris $line: interval oli km tidak valid.");
            }
            $oilIntervalKm = $oilKmValue['value'];

            $oilMonthValue = csv_number_value($cell('oilIntervalMonths'), 0, 120, true);
            if (isset($oilMonthValue['error'])) {
                fclose($fh);
                throw new InvalidArgumentException("Baris $line: interval oli bulan tidak valid.");
            }
            $oilIntervalMonths = $oilMonthValue['value'];

        }

        $rows[] = [
            'date' => $date,
            'time' => $time,
            'type' => $type,
            'amount' => $amount,
            'category' => $category,
            'note' => $note,
            'vehicle' => $vehicle,
            'vehicleKind' => $vehicleKind,
            'vehicleExpenseType' => $vehicleExpenseType,
            'odometer' => $odometer,
            'liters' => $liters,
            'fuelLevelPercent' => $fuelLevelPercent,
            'fullTank' => $fullTank,
            'tankSize' => $tankSize,
            'odometerStart' => $odometerStart,
            'oilIntervalKm' => $oilIntervalKm,
            'oilIntervalMonths' => $oilIntervalMonths,
        ];

        if (count($rows) > 50000) {
            fclose($fh);
            throw new InvalidArgumentException('Maksimal 50.000 transaksi per impor.');
        }
    }
    fclose($fh);

    if ($rows === []) {
        throw new InvalidArgumentException('File CSV tidak berisi transaksi.');
    }
    return $rows;
}

function resolve_import_category(PDO $pdo, int $userId, string $name, array &$created): ?int
{
    if ($name === '') {
        return null;
    }
    $stmt = $pdo->prepare(
        'SELECT id FROM categories WHERE user_id = ? AND lower(name) = lower(?) ORDER BY id LIMIT 1'
    );
    $stmt->execute([$userId, $name]);
    $id = $stmt->fetchColumn();
    if ($id !== false) {
        return (int) $id;
    }

    $count = $pdo->prepare('SELECT COUNT(*) FROM categories WHERE user_id = ?');
    $count->execute([$userId]);
    $sort = (int) $count->fetchColumn();
    $insert = $pdo->prepare(
        'INSERT INTO categories (user_id, name, icon, color, sort_order) VALUES (?, ?, ?, ?, ?)'
    );
    $insert->execute([$userId, $name, 'category', 'primary', $sort]);
    $created[] = $name;
    return (int) $pdo->lastInsertId();
}

function resolve_import_vehicle(PDO $pdo, int $userId, array $row, array &$created): ?int
{
    $name = (string) $row['vehicle'];
    if ($name === '') {
        return null;
    }
    $stmt = $pdo->prepare(
        'SELECT id FROM vehicles WHERE user_id = ? AND lower(name) = lower(?) ORDER BY id LIMIT 1'
    );
    $stmt->execute([$userId, $name]);
    $id = $stmt->fetchColumn();
    if ($id !== false) {
        return (int) $id;
    }

    $insert = $pdo->prepare(
        'INSERT INTO vehicles
            (user_id, name, kind, plate, fuel_type, tank_size, odometer_start,
             oil_interval_km, oil_interval_months)
         VALUES (?, ?, ?, \'\', \'gasoline\', ?, ?, ?, ?)'
    );
    $insert->execute([
        $userId,
        $name,
        $row['vehicleKind'] !== '' ? $row['vehicleKind'] : 'car',
        $row['tankSize'] ?? 0,
        $row['odometerStart'] ?? 0,
        $row['oilIntervalKm'] ?? 5000,
        $row['oilIntervalMonths'] ?? 6,
    ]);
    $created[] = $name;
    return (int) $pdo->lastInsertId();
}

/* --------------------------------- Router -------------------------------- */

require __DIR__ . '/admin_api.php';

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
$route = isset($_GET['r']) ? trim((string) $_GET['r'], '/') : '';

try {
    if (strpos($route, 'admin/') === 0) {
        admin_dispatch($method, $route);
    }

    if ($route === '' || $route === 'health') {
        respond(['ok' => true, 'service' => 'uangku-php']);
    }

    if ($route === 'auth/me' && $method === 'GET') {
        $user = current_user();
        if (!$user) {
            respond(['user' => null], 401);
        }
        respond(['user' => $user]);
    }

    if ($route === 'auth/demo' && $method === 'POST') {
        if (getenv('DISABLE_DEMO') === '1') {
            respond(['error' => 'Akun demo sedang dinonaktifkan.'], 403);
        }

        $pdo = db();
        $current = current_user();
        if ($current) {
            if (is_demo_user($pdo, $current['id'])) {
                respond(['user' => $current]);
            }
            respond(['error' => 'Anda sudah masuk. Keluar dulu untuk mencoba akun demo.'], 409);
        }

        purge_expired_demos($pdo);
        trim_demo_accounts($pdo);
        $demo = create_demo_user($pdo);

        session_regenerate_id(true);
        $_SESSION['uid'] = $demo['id'];
        respond(['user' => $demo]);
    }

    if ($route === 'auth/demo-token' && $method === 'POST') {
        if (getenv('DISABLE_DEMO') === '1') {
            respond(['error' => 'Akun demo sedang dinonaktifkan.'], 403);
        }

        $pdo = db();
        purge_expired_demos($pdo);
        trim_demo_accounts($pdo);
        $demo = create_demo_user($pdo);
        $issued = issue_api_token($pdo, (int) $demo['id'], 'android', (int) $demo['expiresAt']);

        respond([
            'token' => $issued['token'],
            'expiresAt' => date('c', (int) $issued['expiresAt']),
            'user' => [
                'id' => (int) $demo['id'],
                'username' => $demo['username'],
                'isDemo' => true,
                'demoExpiresAt' => date('c', (int) $demo['expiresAt']),
            ],
            'settings' => settings_payload((int) $demo['id']),
        ], 201);
    }

    if ($route === 'auth/token' && $method === 'POST') {
        $body = json_body();
        $username = trim((string) ($body['username'] ?? ''));
        $password = (string) ($body['password'] ?? '');

        $pdo = db();
        $stmt = $pdo->prepare('SELECT id, username, password_hash FROM users WHERE username = ?');
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            respond(['error' => 'Username atau kata sandi salah.'], 401);
        }

        $demo = $pdo->prepare('SELECT 1 FROM demo_accounts WHERE user_id = ?');
        $demo->execute([(int) $user['id']]);
        if ($demo->fetchColumn() !== false) {
            respond(['error' => 'Akun demo tidak dapat digunakan untuk aplikasi.'], 403);
        }

        $deviceName = (string) ($body['deviceName'] ?? 'android');
        $issued = issue_api_token($pdo, (int) $user['id'], $deviceName);

        respond([
            'token' => $issued['token'],
            'expiresAt' => date('c', (int) $issued['expiresAt']),
            'user' => [
                'id' => (int) $user['id'],
                'username' => $user['username'],
                'isDemo' => false,
            ],
            'settings' => settings_payload((int) $user['id']),
        ]);
    }

    if ($route === 'auth/register' && $method === 'POST') {
        $body = json_body();
        $username = trim((string) ($body['username'] ?? ''));
        $password = (string) ($body['password'] ?? '');

        if (!preg_match('/^[a-zA-Z0-9._-]{3,30}$/', $username)) {
            respond(['error' => 'Username 3–30 karakter, hanya huruf, angka, titik, garis bawah, atau strip.'], 400);
        }
        if (strlen($password) < 6) {
            respond(['error' => 'Kata sandi minimal 6 karakter.'], 400);
        }

        $pdo = db();
        $check = $pdo->prepare('SELECT id FROM users WHERE username = ?');
        $check->execute([$username]);
        if ($check->fetchColumn() !== false) {
            respond(['error' => 'Username sudah dipakai. Coba username lain.'], 409);
        }

        $insert = $pdo->prepare('INSERT INTO users (username, password_hash) VALUES (?, ?)');
        $insert->execute([$username, password_hash($password, PASSWORD_DEFAULT)]);
        $userId = (int) $pdo->lastInsertId();
        try {
            create_default_categories(open_account_db($userId, $username), $userId);
        } catch (Throwable $e) {
            delete_users($pdo, [$userId]);
            throw $e;
        }

        session_regenerate_id(true);
        $_SESSION['uid'] = $userId;
        respond(['user' => ['id' => $userId, 'username' => $username, 'isDemo' => false]], 201);
    }

    if ($route === 'auth/login' && $method === 'POST') {
        $body = json_body();
        $username = trim((string) ($body['username'] ?? ''));
        $password = (string) ($body['password'] ?? '');

        $pdo = db();
        $stmt = $pdo->prepare('SELECT id, username, password_hash FROM users WHERE username = ?');
        $stmt->execute([$username]);
        $user = $stmt->fetch();

        if (!$user || !password_verify($password, $user['password_hash'])) {
            respond(['error' => 'Username atau kata sandi salah.'], 401);
        }

        session_regenerate_id(true);
        $_SESSION['uid'] = (int) $user['id'];
        respond(['user' => [
            'id' => (int) $user['id'],
            'username' => $user['username'],
            'isDemo' => false,
        ]]);
    }

    if ($route === 'auth/logout' && $method === 'POST') {
        $bearer = authorization_bearer_token();
        if ($bearer !== null) {
            $pdo = db();
            $user = user_from_token($pdo, $bearer);
            if ($user !== null && is_demo_user($pdo, (int) $user['id'])) {
                delete_users($pdo, [(int) $user['id']]);
            } else {
                $pdo->prepare('DELETE FROM api_tokens WHERE token_hash = ?')
                    ->execute([token_hash($bearer)]);
            }
            respond(['ok' => true]);
        }

        $current = current_user();
        if ($current) {
            $pdo = db();
            if (is_demo_user($pdo, $current['id'])) {
                delete_users($pdo, [$current['id']]);
            }
        }

        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'] ?? '', $isHttps, true);
        }
        session_destroy();
        respond(['ok' => true]);
    }

    if ($route === 'settings' && $method === 'GET') {
        $user = require_auth();
        respond(settings_payload($user['id']));
    }

    if ($route === 'settings' && $method === 'PUT') {
        $user = require_auth();
        $body = json_body();
        $current = feature_settings($user['id']);
        $startDay = $current['fiscalStartDay'];
        $budgetEnabled = $current['budgetEnabled'];
        $vehicleEnabled = $current['vehicleEnabled'];
        $transactionTimeEnabled = $current['transactionTimeEnabled'];
        $language = $current['language'];
        $addButtonPosition = $current['addButtonPosition'];
        $quickAmounts = $current['quickAmounts'];
        $settingsOrder = $current['settingsOrderRaw'];

        if (array_key_exists('fiscalStartDay', $body)) {
            $startDay = valid_fiscal_day($body['fiscalStartDay']);
            if ($startDay === null) {
                respond(['error' => 'Tanggal mulai periode harus antara 1 dan 31.'], 400);
            }
        }
        if (array_key_exists('budgetEnabled', $body)) {
            $budgetEnabled = bool_value($body['budgetEnabled']);
            if ($budgetEnabled === null) {
                respond(['error' => 'Nilai fitur anggaran tidak valid.'], 400);
            }
        }
        if (array_key_exists('vehicleEnabled', $body)) {
            $vehicleEnabled = bool_value($body['vehicleEnabled']);
            if ($vehicleEnabled === null) {
                respond(['error' => 'Nilai fitur kendaraan tidak valid.'], 400);
            }
        }
        if (array_key_exists('transactionTimeEnabled', $body)) {
            $transactionTimeEnabled = bool_value($body['transactionTimeEnabled']);
            if ($transactionTimeEnabled === null) {
                respond(['error' => 'Nilai fitur waktu transaksi tidak valid.'], 400);
            }
        }
        if (array_key_exists('language', $body)) {
            $language = normalize_language($body['language']);
            if ($language === null) {
                respond(['error' => 'Bahasa tidak valid.'], 400);
            }
        }
        if (array_key_exists('addButtonPosition', $body)) {
            $addButtonPosition = normalize_add_button_position($body['addButtonPosition']);
            if ($addButtonPosition === null) {
                respond(['error' => 'Posisi tombol tambah tidak valid.'], 400);
            }
        }
        if (array_key_exists('quickAmounts', $body)) {
            $quickAmounts = normalize_quick_amounts($body['quickAmounts']);
            if ($quickAmounts === null) {
                respond(['error' => 'Nominal cepat tidak valid. Maksimal 12 nominal positif tanpa duplikat.'], 400);
            }
        }
        if (array_key_exists('settingsOrder', $body) && !$current['settingsOrderEnabled']) {
            respond(['error' => 'Fitur urutan menu belum diaktifkan admin.'], 403);
        }
        if (array_key_exists('settingsOrder', $body)) {
            if (!is_array($body['settingsOrder']) || array_values($body['settingsOrder']) !== $body['settingsOrder']) {
                respond(['error' => 'Urutan menu pengaturan tidak valid.'], 400);
            }
            $settingsOrder = $body['settingsOrder'] === []
                ? []
                : (normalize_settings_order($body['settingsOrder']) ?? []);
            if ($body['settingsOrder'] !== [] && $settingsOrder === []) {
                respond(['error' => 'Urutan menu pengaturan tidak valid.'], 400);
            }
        }

        $pdo = account_db((int) $user['id']);
        $stmt = $pdo->prepare(
            'INSERT INTO user_settings
                (user_id, fiscal_start_day, budget_enabled, vehicle_enabled,
                 transaction_time_enabled, language, add_button_position,
                 quick_amounts, settings_order, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime(\'now\'))
             ON CONFLICT (user_id) DO UPDATE SET
               fiscal_start_day = excluded.fiscal_start_day,
               budget_enabled = excluded.budget_enabled,
               vehicle_enabled = excluded.vehicle_enabled,
               transaction_time_enabled = excluded.transaction_time_enabled,
               language = excluded.language,
               add_button_position = excluded.add_button_position,
               quick_amounts = excluded.quick_amounts,
               settings_order = excluded.settings_order,
               updated_at = excluded.updated_at'
        );
        $stmt->execute([
            $user['id'], $startDay, $budgetEnabled ? 1 : 0, $vehicleEnabled ? 1 : 0,
            $transactionTimeEnabled ? 1 : 0, $language, $addButtonPosition,
            json_encode($quickAmounts, JSON_UNESCAPED_SLASHES),
            $settingsOrder === [] ? '' : json_encode($settingsOrder, JSON_UNESCAPED_SLASHES),
        ]);

        respond(settings_payload($user['id']));
    }

    if ($route === 'sync' && $method === 'GET') {
        $user = require_auth();
        $pdo = account_db((int) $user['id']);
        $userId = (int) $user['id'];

        $catStmt = $pdo->prepare(
            'SELECT c.id, c.name, c.icon, c.color, c.sort_order, c.vehicle_id,
                    v.name AS vehicle_name
               FROM categories c
               LEFT JOIN vehicles v ON v.id = c.vehicle_id
              WHERE c.user_id = ?
              ORDER BY c.sort_order, c.id'
        );
        $catStmt->execute([$userId]);
        $categories = array_map(static fn (array $row): array => [
            'id' => (int) $row['id'],
            'name' => $row['name'],
            'icon' => $row['icon'],
            'color' => $row['color'],
            'sortOrder' => (int) $row['sort_order'],
            'vehicleId' => $row['vehicle_id'] === null ? null : (int) $row['vehicle_id'],
            'vehicleName' => $row['vehicle_name'] ?? '',
        ], $catStmt->fetchAll());

        $txStmt = $pdo->prepare(
            'SELECT t.id, t.type, t.amount, t.note, t.date, t.time, t.category_id,
                    t.vehicle_id, t.vehicle_expense_type, t.odometer, t.liters, t.full_tank, t.fuel_level_percent,
                    v.name AS vehicle_name, c.name AS category_name, c.icon, c.color
               FROM transactions t
               LEFT JOIN categories c ON c.id = t.category_id
               LEFT JOIN vehicles v ON v.id = t.vehicle_id
              WHERE t.user_id = ?
              ORDER BY t.date ASC, t.id ASC'
        );
        $txStmt->execute([$userId]);
        $transactions = array_map('transaction_row', $txStmt->fetchAll());

        $budgetStmt = $pdo->prepare(
            'SELECT id, category_id, month, amount
               FROM budgets
              WHERE user_id = ?
              ORDER BY month, category_id'
        );
        $budgetStmt->execute([$userId]);
        $budgets = array_map(static fn (array $row): array => [
            'id' => (int) $row['id'],
            'categoryId' => (int) $row['category_id'],
            'month' => $row['month'],
            'amount' => (int) $row['amount'],
        ], $budgetStmt->fetchAll());

        respond([
            'serverTime' => date('c'),
            'settings' => settings_payload($userId),
            'categories' => $categories,
            'transactions' => $transactions,
            'budgets' => $budgets,
        ]);
    }

    if ($route === 'summary' && $method === 'GET') {
        $user = require_auth();
        $userId = $user['id'];
        $startDay = fiscal_start_day($userId);
        $month = isset($_GET['month']) && is_string($_GET['month']) && preg_match(MONTH_RE, $_GET['month'])
            ? $_GET['month']
            : current_period_for_user($userId);
        $bounds = period_bounds($month, $startDay);
        $pdo = account_db((int) $user['id']);

        $stmt = $pdo->prepare(
            "SELECT
               COALESCE(SUM(CASE WHEN type = 'income' THEN amount END), 0) AS income,
               COALESCE(SUM(CASE WHEN type = 'expense' THEN amount END), 0) AS expense
             FROM transactions WHERE user_id = ?"
        );
        $stmt->execute([$userId]);
        $allTime = $stmt->fetch();

        $stmt = $pdo->prepare(
            "SELECT
               COALESCE(SUM(CASE WHEN type = 'income' THEN amount END), 0) AS income,
               COALESCE(SUM(CASE WHEN type = 'expense' THEN amount END), 0) AS expense
             FROM transactions WHERE user_id = ? AND date BETWEEN ? AND ?"
        );
        $stmt->execute([$userId, $bounds['start'], $bounds['end']]);
        $monthTotals = $stmt->fetch();

        $today = today_string();
        $weekStart = shift_date($today, -6);
        $stmt = $pdo->prepare(
            "SELECT date, COALESCE(SUM(amount), 0) AS total
               FROM transactions
              WHERE user_id = ? AND type = 'expense' AND date BETWEEN ? AND ?
              GROUP BY date"
        );
        $stmt->execute([$userId, $weekStart, $today]);
        $byDate = [];
        foreach ($stmt->fetchAll() as $row) {
            $byDate[$row['date']] = (int) $row['total'];
        }
        $week = [];
        $weekTotal = 0;
        for ($i = 0; $i < 7; $i++) {
            $date = shift_date($weekStart, $i);
            $total = $byDate[$date] ?? 0;
            $weekTotal += $total;
            $week[] = [
                'date' => $date,
                'label' => DAY_LABELS[(int) date('w', strtotime($date))],
                'total' => $total,
            ];
        }

        $progress = category_progress($pdo, $userId, $month, $startDay);
        $budgetTotals = budget_totals($progress);
        $progress = array_values(array_filter($progress, function ($cat) {
            return $cat['budget'] > 0 || $cat['spent'] > 0;
        }));

        $stmt = $pdo->prepare(
            'SELECT t.id, t.type, t.amount, t.note, t.date, t.time, t.category_id,
                    t.vehicle_id, t.vehicle_expense_type, t.odometer, t.liters, t.full_tank, t.fuel_level_percent,
                    v.name AS vehicle_name, c.name AS category_name, c.icon, c.color
               FROM transactions t
               LEFT JOIN categories c ON c.id = t.category_id
               LEFT JOIN vehicles v ON v.id = t.vehicle_id
              WHERE t.user_id = ?
              ORDER BY t.date DESC, t.id DESC
              LIMIT 5'
        );
        $stmt->execute([$userId]);
        $recent = array_map('transaction_row', $stmt->fetchAll());

        respond([
            'month' => $month,
            'monthLabel' => month_label($month),
            'periodStart' => $bounds['start'],
            'periodEnd' => $bounds['end'],
            'periodRange' => period_range_label($month, $startDay),
            'fiscalStartDay' => $startDay,
            'balance' => (int) $allTime['income'] - (int) $allTime['expense'],
            'monthIncome' => (int) $monthTotals['income'],
            'monthExpense' => (int) $monthTotals['expense'],
            'budget' => $budgetTotals,
            'week' => [
                'days' => $week,
                'total' => $weekTotal,
                'average' => (int) round($weekTotal / 7),
            ],
            'categories' => $progress,
            'recent' => $recent,
        ]);
    }

    if ($route === 'transactions/export' && $method === 'GET') {
        $user = require_auth();
        respond(csv_export_data(account_db((int) $user['id']), $user['id']));
    }

    if ($route === 'transactions/import' && $method === 'POST') {
        $user = require_auth();
        $body = json_body();
        $csv = $body['csv'] ?? null;
        if (!is_string($csv) || trim($csv) === '') {
            respond(['error' => 'File CSV belum dipilih.'], 400);
        }

        try {
            $rows = parse_csv_transactions($csv);
        } catch (InvalidArgumentException $e) {
            respond(['error' => $e->getMessage()], 400);
        }

        $pdo = account_db((int) $user['id']);
        $pdo->beginTransaction();
        try {
            $stmt = $pdo->prepare('DELETE FROM transactions WHERE user_id = ?');
            $stmt->execute([$user['id']]);

            $insert = $pdo->prepare(
                'INSERT INTO transactions
                    (user_id, category_id, type, amount, note, date, time,
                     vehicle_id, vehicle_expense_type, odometer, liters, full_tank, fuel_level_percent)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
            );
            $linkCategory = $pdo->prepare(
                'UPDATE categories SET vehicle_id = ? WHERE id = ? AND user_id = ? AND vehicle_id IS NULL'
            );
            $created = [];
            $vehiclesCreated = [];
            $categoryCache = [];
            $vehicleCache = [];
            foreach ($rows as $row) {
                $categoryId = null;
                if ($row['type'] === 'expense' && $row['category'] !== '') {
                    $key = strtolower($row['category']);
                    if (!array_key_exists($key, $categoryCache)) {
                        $categoryCache[$key] = resolve_import_category($pdo, $user['id'], $row['category'], $created);
                    }
                    $categoryId = $categoryCache[$key];
                }

                $vehicleId = null;
                if ($row['vehicle'] !== '') {
                    $vehicleKey = strtolower($row['vehicle']);
                    if (!array_key_exists($vehicleKey, $vehicleCache)) {
                        $vehicleCache[$vehicleKey] = resolve_import_vehicle($pdo, $user['id'], $row, $vehiclesCreated);
                    }
                    $vehicleId = $vehicleCache[$vehicleKey];
                }

                if ($categoryId !== null && $vehicleId !== null) {
                    $linkCategory->execute([$vehicleId, $categoryId, $user['id']]);
                }

                $insert->execute([
                    $user['id'],
                    $categoryId,
                    $row['type'],
                    $row['amount'],
                    $row['note'],
                    $row['date'],
                    $row['time'],
                    $vehicleId,
                    $vehicleId !== null ? $row['vehicleExpenseType'] : '',
                    $row['odometer'],
                    $row['liters'],
                    $row['fullTank'] === false ? 0 : 1,
                    $row['fuelLevelPercent'],
                ]);
            }
            $pdo->commit();
        } catch (Throwable $e) {
            if ($pdo->inTransaction()) {
                $pdo->rollBack();
            }
            throw $e;
        }

        respond([
            'ok' => true,
            'imported' => count($rows),
            'categoriesCreated' => $created,
            'vehiclesCreated' => $vehiclesCreated,
        ]);
    }

    if ($route === 'transactions' && $method === 'GET') {
        $user = require_auth();
        $pdo = account_db((int) $user['id']);
        $where = ['t.user_id = ?'];
        $params = [$user['id']];

        $q = isset($_GET['q']) && is_string($_GET['q']) ? trim($_GET['q']) : '';
        if ($q !== '') {
            $where[] = '(t.note LIKE ? OR c.name LIKE ?)';
            $like = '%' . cut($q, 60) . '%';
            $params[] = $like;
            $params[] = $like;
        }
        $startDay = fiscal_start_day($user['id']);
        $month = isset($_GET['month']) && is_string($_GET['month']) ? $_GET['month'] : '';
        $bounds = null;
        if (preg_match(MONTH_RE, $month)) {
            $bounds = period_bounds($month, $startDay);
            $where[] = 't.date BETWEEN ? AND ?';
            $params[] = $bounds['start'];
            $params[] = $bounds['end'];
        } else {
            $month = '';
        }
        $categoryId = $_GET['categoryId'] ?? null;
        if ($categoryId !== null && $categoryId !== '' && $categoryId !== 'semua') {
            $id = require_int($categoryId, 1, PHP_INT_MAX);
            if ($id === null) {
                respond(['error' => 'Kategori tidak valid.'], 400);
            }
            $where[] = 't.category_id = ?';
            $params[] = $id;
        }
        $type = $_GET['type'] ?? '';
        if ($type === 'expense' || $type === 'income') {
            $where[] = 't.type = ?';
            $params[] = $type;
        }

        $sql = 'SELECT t.id, t.type, t.amount, t.note, t.date, t.time, t.category_id,
                       t.vehicle_id, t.vehicle_expense_type, t.odometer, t.liters, t.full_tank, t.fuel_level_percent,
                       v.name AS vehicle_name, c.name AS category_name, c.icon, c.color
                  FROM transactions t
                  LEFT JOIN categories c ON c.id = t.category_id
                  LEFT JOIN vehicles v ON v.id = t.vehicle_id
                 WHERE ' . implode(' AND ', $where) . '
                 ORDER BY t.date DESC, t.id DESC';
        $stmt = $pdo->prepare($sql);
        $stmt->execute($params);
        $rows = array_map('transaction_row', $stmt->fetchAll());

        $income = 0;
        $expense = 0;
        foreach ($rows as $row) {
            if ($row['type'] === 'income') {
                $income += $row['amount'];
            } else {
                $expense += $row['amount'];
            }
        }

        respond([
            'transactions' => $rows,
            'totals' => ['income' => $income, 'expense' => $expense],
            'month' => $month ?: null,
            'monthLabel' => $month ? month_label($month) : null,
            'periodStart' => $bounds ? $bounds['start'] : null,
            'periodEnd' => $bounds ? $bounds['end'] : null,
            'periodRange' => $month ? period_range_label($month, $startDay) : null,
            'fiscalStartDay' => $startDay,
        ]);
    }

    if ($route === 'transactions' && $method === 'POST') {
        $user = require_auth();
        $body = json_body();
        $type = $body['type'] ?? '';
        if ($type !== 'expense' && $type !== 'income') {
            respond(['error' => 'Jenis transaksi tidak valid.'], 400);
        }
        $amount = require_int($body['amount'] ?? null, 1, 999999999999);
        if ($amount === null) {
            respond(['error' => 'Nominal tidak valid.'], 400);
        }
        $date = isset($body['date']) && is_string($body['date']) && preg_match(DATE_RE, $body['date'])
            ? $body['date']
            : today_string();
        $time = normalize_time($body['time'] ?? null);
        if ($time === null) {
            respond(['error' => 'Waktu transaksi tidak valid.'], 400);
        }
        if ($time === '') {
            $time = date('H:i');
        }
        $note = cut(trim((string) ($body['note'] ?? '')), 200);

        $pdo = account_db((int) $user['id']);
        $categoryId = null;
        $category = null;
        $categoryVehicleId = null;
        if ($type === 'expense') {
            $categoryId = require_int($body['categoryId'] ?? null, 1, PHP_INT_MAX);
            if ($categoryId === null) {
                respond(['error' => 'Pilih kategori pengeluaran.'], 400);
            }
            $check = $pdo->prepare('SELECT id, name, vehicle_id FROM categories WHERE id = ? AND user_id = ?');
            $check->execute([$categoryId, $user['id']]);
            $category = $check->fetch();
            if ($category === false) {
                respond(['error' => 'Kategori tidak ditemukan.'], 400);
            }
            if ($category['vehicle_id'] !== null && feature_settings((int) $user['id'])['vehicleEnabled']) {
                $categoryVehicleId = (int) $category['vehicle_id'];
            }
        }

        $vehicleId = $categoryVehicleId;
        $vehicleExpenseType = '';
        $vehicleOdometer = null;
        $vehicleLiters = null;
        $vehicleFullTank = 1;
        $vehicleFuelLevelPercent = null;
        if ($vehicleId !== null) {
            $vehicleExpenseType = isset($body['vehicleExpenseType']) && is_string($body['vehicleExpenseType'])
                ? $body['vehicleExpenseType']
                : vehicle_expense_type_from_category_name((string) $category['name']);
            if (!in_array($vehicleExpenseType, ['fuel', 'service', 'oil', 'insurance', 'tax', 'purchase', 'accessories', 'other'], true)) {
                respond(['error' => 'Jenis biaya kendaraan tidak valid.'], 400);
            }
            if (array_key_exists('odometer', $body) && $body['odometer'] !== null && $body['odometer'] !== '') {
                $vehicleOdometer = require_int($body['odometer'], 0, 100000000);
                if ($vehicleOdometer === null) {
                    respond(['error' => 'Odometer kendaraan tidak valid.'], 400);
                }
            }
            if ($vehicleExpenseType === 'fuel') {
                $vehicleLiters = is_numeric($body['liters'] ?? null) ? (float) $body['liters'] : null;
                if ($vehicleLiters === null || $vehicleLiters <= 0 || $vehicleLiters > 10000) {
                    respond(['error' => 'Jumlah liter wajib diisi untuk bahan bakar.'], 400);
                }
                $vehicleFuelLevelPercent = 100.0;
                if (array_key_exists('fuelLevelPercent', $body) && $body['fuelLevelPercent'] !== null && $body['fuelLevelPercent'] !== '') {
                    if (!is_numeric($body['fuelLevelPercent']) || (float) $body['fuelLevelPercent'] < 0 || (float) $body['fuelLevelPercent'] > 100) {
                        respond(['error' => 'Level tangki harus antara 0 dan 100 persen.'], 400);
                    }
                    $vehicleFuelLevelPercent = (float) $body['fuelLevelPercent'];
                }
                $vehicleFullTank = bool_value($body['fullTank'] ?? ($vehicleFuelLevelPercent >= 100));
                if ($vehicleFullTank === null) {
                    $vehicleFullTank = $vehicleFuelLevelPercent >= 100;
                }
                if ($vehicleFuelLevelPercent >= 100) {
                    $vehicleFullTank = true;
                }
                if ($vehicleFuelLevelPercent < 100) {
                    $vehicleFullTank = false;
                }
            } else {
                $vehicleLiters = null;
                $vehicleFuelLevelPercent = null;
                $vehicleFullTank = true;
            }
        }

        $insert = $pdo->prepare(
            'INSERT INTO transactions
                (user_id, category_id, type, amount, note, date, time,
                 vehicle_id, vehicle_expense_type, odometer, liters, full_tank, fuel_level_percent)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $insert->execute([
            $user['id'], $categoryId, $type, $amount, $note, $date, $time,
            $vehicleId, $vehicleExpenseType, $vehicleOdometer, $vehicleLiters,
            $vehicleFullTank ? 1 : 0, $vehicleFuelLevelPercent,
        ]);
        $id = (int) $pdo->lastInsertId();

        respond(['transaction' => fetch_transaction($pdo, $user['id'], $id)], 201);
    }

    if (preg_match('#^transactions/(\d+)$#', $route, $matches) && $method === 'PUT') {
        $user = require_auth();
        $id = require_int($matches[1], 1, PHP_INT_MAX);
        if ($id === null) {
            respond(['error' => 'ID tidak valid.'], 400);
        }

        $body = json_body();
        $type = $body['type'] ?? '';
        if ($type !== 'expense' && $type !== 'income') {
            respond(['error' => 'Jenis transaksi tidak valid.'], 400);
        }
        $amount = require_int($body['amount'] ?? null, 1, 999999999999);
        if ($amount === null) {
            respond(['error' => 'Nominal tidak valid.'], 400);
        }
        $date = isset($body['date']) && is_string($body['date']) && preg_match(DATE_RE, $body['date'])
            ? $body['date']
            : today_string();
        $time = normalize_time($body['time'] ?? null);
        if ($time === null) {
            respond(['error' => 'Waktu transaksi tidak valid.'], 400);
        }
        $note = cut(trim((string) ($body['note'] ?? '')), 200);

        $pdo = account_db((int) $user['id']);
        $existing = $pdo->prepare('SELECT vehicle_id FROM transactions WHERE id = ? AND user_id = ?');
        $existing->execute([$id, $user['id']]);
        $existingRow = $existing->fetch();
        if ($existingRow === false) {
            respond(['error' => 'Transaksi tidak ditemukan.'], 404);
        }
        if ($existingRow['vehicle_id'] !== null && $type !== 'expense') {
            respond(['error' => 'Biaya kendaraan harus berupa pengeluaran.'], 400);
        }

        $categoryId = null;
        if ($type === 'expense') {
            $categoryId = require_int($body['categoryId'] ?? null, 1, PHP_INT_MAX);
            if ($categoryId === null) {
                respond(['error' => 'Pilih kategori pengeluaran.'], 400);
            }
            $check = $pdo->prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?');
            $check->execute([$categoryId, $user['id']]);
            if ($check->fetchColumn() === false) {
                respond(['error' => 'Kategori tidak ditemukan.'], 400);
            }
        }

        $stmt = $pdo->prepare(
            'UPDATE transactions
                SET category_id = ?, type = ?, amount = ?, note = ?, date = ?, time = ?
              WHERE id = ? AND user_id = ?'
        );
        $stmt->execute([$categoryId, $type, $amount, $note, $date, $time, $id, $user['id']]);

        respond(['transaction' => fetch_transaction($pdo, $user['id'], $id)]);
    }

    if (preg_match('#^transactions/(\d+)$#', $route, $matches) && $method === 'DELETE') {
        $user = require_auth();
        $id = require_int($matches[1], 1, PHP_INT_MAX);
        if ($id === null) {
            respond(['error' => 'ID tidak valid.'], 400);
        }
        $stmt = account_db((int) $user['id'])->prepare('DELETE FROM transactions WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $user['id']]);
        if ($stmt->rowCount() === 0) {
            respond(['error' => 'Transaksi tidak ditemukan.'], 404);
        }
        respond(['ok' => true]);
    }

    if ($route === 'vehicles' && $method === 'GET') {
        $user = require_auth();
        $pdo = account_db((int) $user['id']);
        $stmt = $pdo->prepare('SELECT * FROM vehicles WHERE user_id = ? ORDER BY created_at, id');
        $stmt->execute([$user['id']]);
        $vehicles = array_map(
            static fn (array $row): array => vehicle_payload($pdo, (int) $user['id'], vehicle_row($row)),
            $stmt->fetchAll()
        );
        respond(['vehicles' => $vehicles]);
    }

    if ($route === 'vehicles' && $method === 'POST') {
        $user = require_auth();
        $body = json_body();
        $input = vehicle_payload_from_input($body);
        if (isset($input['error'])) {
            respond(['error' => $input['error']], 400);
        }
        $data = $input['data'];
        $pdo = account_db((int) $user['id']);
        $stmt = $pdo->prepare(
            'INSERT INTO vehicles
                (user_id, name, kind, plate, fuel_type, tank_size, odometer_start,
                 oil_interval_km, oil_interval_months)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $user['id'],
            $data['name'],
            $data['kind'],
            $data['plate'],
            $data['fuelType'],
            $data['tankSize'],
            $data['odometerStart'],
            $data['oilIntervalKm'],
            $data['oilIntervalMonths'],
        ]);
        $vehicle = vehicle_find($pdo, (int) $user['id'], (int) $pdo->lastInsertId());
        respond(['vehicle' => vehicle_payload($pdo, (int) $user['id'], $vehicle)], 201);
    }

    if (preg_match('#^vehicles/(\d+)$#', $route, $matches)) {
        $user = require_auth();
        $pdo = account_db((int) $user['id']);
        $vehicleId = (int) $matches[1];
        $vehicle = vehicle_find($pdo, (int) $user['id'], $vehicleId);
        if ($vehicle === null) {
            respond(['error' => 'Kendaraan tidak ditemukan.'], 404);
        }

        if ($method === 'GET') {
            respond(['vehicle' => vehicle_payload($pdo, (int) $user['id'], $vehicle)]);
        }

        if ($method === 'PUT') {
            $body = json_body();
            $input = vehicle_payload_from_input($body, $vehicle);
            if (isset($input['error'])) {
                respond(['error' => $input['error']], 400);
            }
            $data = $input['data'];
            $stmt = $pdo->prepare(
                'UPDATE vehicles
                    SET name = ?, kind = ?, plate = ?, fuel_type = ?, tank_size = ?,
                        odometer_start = ?, oil_interval_km = ?, oil_interval_months = ?
                  WHERE id = ? AND user_id = ?'
            );
            $stmt->execute([
                $data['name'],
                $data['kind'],
                $data['plate'],
                $data['fuelType'],
                $data['tankSize'],
                $data['odometerStart'],
                $data['oilIntervalKm'],
                $data['oilIntervalMonths'],
                $vehicleId,
                $user['id'],
            ]);
            $vehicle = vehicle_find($pdo, (int) $user['id'], $vehicleId);
            respond(['vehicle' => vehicle_payload($pdo, (int) $user['id'], $vehicle)]);
        }

        if ($method === 'DELETE') {
            $pdo->beginTransaction();
            try {
                $stmt = $pdo->prepare('UPDATE categories SET vehicle_id = NULL WHERE vehicle_id = ? AND user_id = ?');
                $stmt->execute([$vehicleId, $user['id']]);
                $stmt = $pdo->prepare('DELETE FROM transactions WHERE vehicle_id = ? AND user_id = ?');
                $stmt->execute([$vehicleId, $user['id']]);
                $stmt = $pdo->prepare('DELETE FROM vehicles WHERE id = ? AND user_id = ?');
                $stmt->execute([$vehicleId, $user['id']]);
                $pdo->commit();
            } catch (Throwable $err) {
                $pdo->rollBack();
                throw $err;
            }
            respond(['ok' => true]);
        }
    }

    if (preg_match('#^vehicles/(\d+)/expenses$#', $route, $matches) && $method === 'POST') {
        $user = require_auth();
        $pdo = account_db((int) $user['id']);
        $vehicleId = (int) $matches[1];
        $vehicle = vehicle_find($pdo, (int) $user['id'], $vehicleId);
        if ($vehicle === null) {
            respond(['error' => 'Kendaraan tidak ditemukan.'], 404);
        }

        $body = json_body();
        $input = vehicle_expense_payload_from_input($pdo, (int) $user['id'], $body);
        if (isset($input['error'])) {
            respond(['error' => $input['error']], 400);
        }
        $data = $input['data'];

        $stmt = $pdo->prepare(
            'INSERT INTO transactions
                (user_id, category_id, type, amount, note, date, time,
                 vehicle_id, vehicle_expense_type, odometer, liters, full_tank, fuel_level_percent)
             VALUES (?, ?, \'expense\', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $user['id'],
            $data['categoryId'],
            $data['amount'],
            $data['note'],
            $data['date'],
            $data['time'],
            $vehicleId,
            $data['expenseType'],
            $data['odometer'],
            $data['liters'],
            $data['fullTank'] ? 1 : 0,
            $data['fuelLevelPercent'],
        ]);
        $expense = fetch_transaction($pdo, (int) $user['id'], (int) $pdo->lastInsertId());
        respond([
            'expense' => $expense,
            'vehicle' => vehicle_payload($pdo, (int) $user['id'], $vehicle),
        ], 201);
    }

    if (preg_match('#^vehicles/(\d+)/expenses/(\d+)$#', $route, $matches) && $method === 'PUT') {
        $user = require_auth();
        $pdo = account_db((int) $user['id']);
        $vehicleId = (int) $matches[1];
        $expenseId = (int) $matches[2];
        $vehicle = vehicle_find($pdo, (int) $user['id'], $vehicleId);
        if ($vehicle === null) {
            respond(['error' => 'Kendaraan tidak ditemukan.'], 404);
        }
        $check = $pdo->prepare(
            'SELECT id FROM transactions WHERE id = ? AND user_id = ? AND vehicle_id = ?'
        );
        $check->execute([$expenseId, $user['id'], $vehicleId]);
        if ($check->fetchColumn() === false) {
            respond(['error' => 'Biaya kendaraan tidak ditemukan.'], 404);
        }

        $body = json_body();
        $input = vehicle_expense_payload_from_input($pdo, (int) $user['id'], $body);
        if (isset($input['error'])) {
            respond(['error' => $input['error']], 400);
        }
        $data = $input['data'];
        $stmt = $pdo->prepare(
            'UPDATE transactions
                SET category_id = ?, amount = ?, note = ?, date = ?, time = ?,
                    vehicle_expense_type = ?, odometer = ?, liters = ?, full_tank = ?, fuel_level_percent = ?
              WHERE id = ? AND user_id = ? AND vehicle_id = ?'
        );
        $stmt->execute([
            $data['categoryId'],
            $data['amount'],
            $data['note'],
            $data['date'],
            $data['time'],
            $data['expenseType'],
            $data['odometer'],
            $data['liters'],
            $data['fullTank'] ? 1 : 0,
            $data['fuelLevelPercent'],
            $expenseId,
            $user['id'],
            $vehicleId,
        ]);
        $expense = fetch_transaction($pdo, (int) $user['id'], $expenseId);
        respond([
            'expense' => $expense,
            'vehicle' => vehicle_payload($pdo, (int) $user['id'], $vehicle),
        ]);
    }

    if ($route === 'categories' && $method === 'GET') {
        $user = require_auth();
        $stmt = account_db((int) $user['id'])->prepare(
            'SELECT c.id, c.name, c.icon, c.color, c.sort_order, c.vehicle_id,
                    v.name AS vehicle_name, v.kind AS vehicle_kind,
                    v.tank_size AS vehicle_tank_size, v.fuel_type AS vehicle_fuel_type
               FROM categories c
               LEFT JOIN vehicles v ON v.id = c.vehicle_id
              WHERE c.user_id = ?
              ORDER BY c.sort_order, c.id'
        );
        $stmt->execute([$user['id']]);
        $categories = [];
        foreach ($stmt->fetchAll() as $row) {
            $categories[] = [
                'id' => (int) $row['id'],
                'name' => $row['name'],
                'icon' => $row['icon'],
                'color' => $row['color'],
                'vehicleId' => $row['vehicle_id'] === null ? null : (int) $row['vehicle_id'],
                'vehicleName' => $row['vehicle_name'] ?? '',
                'vehicleKind' => $row['vehicle_kind'] ?? '',
                'vehicleTankSize' => (float) ($row['vehicle_tank_size'] ?? 0),
                'vehicleFuelType' => $row['vehicle_fuel_type'] ?? '',
            ];
        }
        respond(['categories' => $categories]);
    }

    if ($route === 'categories' && $method === 'POST') {
        $user = require_auth();
        $body = json_body();
        $name = trim((string) ($body['name'] ?? ''));
        $icon = trim((string) ($body['icon'] ?? 'category'));
        $icon = $icon === '' ? 'category' : cut($icon, 40);
        $color = (string) ($body['color'] ?? 'primary');
        if (!in_array($color, ['primary', 'secondary', 'success', 'warning'], true)) {
            $color = 'primary';
        }
        if ($name === '' || text_length($name) > 40) {
            respond(['error' => 'Nama kategori harus 1–40 karakter.'], 400);
        }

        $vehicleId = null;
        if (array_key_exists('vehicleId', $body) && $body['vehicleId'] !== null && $body['vehicleId'] !== '' && (int) $body['vehicleId'] !== 0) {
            $vehicleId = require_int($body['vehicleId'], 1, PHP_INT_MAX);
            if ($vehicleId === null) {
                respond(['error' => 'Kendaraan tidak valid.'], 400);
            }
            $pdo = account_db((int) $user['id']);
            $vehicleCheck = $pdo->prepare('SELECT id FROM vehicles WHERE id = ? AND user_id = ?');
            $vehicleCheck->execute([$vehicleId, $user['id']]);
            if ($vehicleCheck->fetchColumn() === false) {
                respond(['error' => 'Kendaraan tidak ditemukan.'], 400);
            }
        }

        $pdo = account_db((int) $user['id']);
        $check = $pdo->prepare('SELECT id FROM categories WHERE user_id = ? AND name = ?');
        $check->execute([$user['id'], $name]);
        if ($check->fetchColumn() !== false) {
            respond(['error' => 'Kategori dengan nama itu sudah ada.'], 409);
        }

        $count = $pdo->prepare('SELECT COUNT(*) FROM categories WHERE user_id = ?');
        $count->execute([$user['id']]);
        $sort = (int) $count->fetchColumn();

        $insert = $pdo->prepare(
            'INSERT INTO categories (user_id, name, icon, color, sort_order, vehicle_id) VALUES (?, ?, ?, ?, ?, ?)'
        );
        $insert->execute([$user['id'], $name, $icon, $color, $sort, $vehicleId]);
        $id = (int) $pdo->lastInsertId();

        respond(['category' => ['id' => $id, 'name' => $name, 'icon' => $icon, 'color' => $color, 'vehicleId' => $vehicleId]], 201);
    }

    if (preg_match('#^categories/(\d+)$#', $route, $matches) && $method === 'PUT') {
        $user = require_auth();
        $id = require_int($matches[1], 1, PHP_INT_MAX);
        if ($id === null) {
            respond(['error' => 'ID tidak valid.'], 400);
        }

        $body = json_body();
        $name = trim((string) ($body['name'] ?? ''));
        $icon = trim((string) ($body['icon'] ?? 'category'));
        $icon = $icon === '' ? 'category' : cut($icon, 40);
        $color = (string) ($body['color'] ?? 'primary');
        if (!in_array($color, ['primary', 'secondary', 'success', 'warning'], true)) {
            $color = 'primary';
        }
        if ($name === '' || text_length($name) > 40) {
            respond(['error' => 'Nama kategori harus 1–40 karakter.'], 400);
        }

        $pdo = account_db((int) $user['id']);
        $check = $pdo->prepare('SELECT id, vehicle_id FROM categories WHERE id = ? AND user_id = ?');
        $check->execute([$id, $user['id']]);
        $existingCategory = $check->fetch();
        if ($existingCategory === false) {
            respond(['error' => 'Kategori tidak ditemukan.'], 404);
        }

        $vehicleId = $existingCategory['vehicle_id'] === null ? null : (int) $existingCategory['vehicle_id'];
        if (array_key_exists('vehicleId', $body)) {
            $vehicleValue = $body['vehicleId'];
            if ($vehicleValue === null || $vehicleValue === '' || (int) $vehicleValue === 0) {
                $vehicleId = null;
            } else {
                $vehicleId = require_int($vehicleValue, 1, PHP_INT_MAX);
                if ($vehicleId === null) {
                    respond(['error' => 'Kendaraan tidak valid.'], 400);
                }
                $vehicleCheck = $pdo->prepare('SELECT id FROM vehicles WHERE id = ? AND user_id = ?');
                $vehicleCheck->execute([$vehicleId, $user['id']]);
                if ($vehicleCheck->fetchColumn() === false) {
                    respond(['error' => 'Kendaraan tidak ditemukan.'], 400);
                }
            }
        }

        $dupe = $pdo->prepare('SELECT id FROM categories WHERE user_id = ? AND name = ? AND id <> ?');
        $dupe->execute([$user['id'], $name, $id]);
        if ($dupe->fetchColumn() !== false) {
            respond(['error' => 'Kategori dengan nama itu sudah ada.'], 409);
        }

        $stmt = $pdo->prepare(
            'UPDATE categories SET name = ?, icon = ?, color = ?, vehicle_id = ? WHERE id = ? AND user_id = ?'
        );
        $stmt->execute([$name, $icon, $color, $vehicleId, $id, $user['id']]);

        respond(['category' => ['id' => $id, 'name' => $name, 'icon' => $icon, 'color' => $color, 'vehicleId' => $vehicleId]]);
    }

    if (preg_match('#^categories/(\d+)$#', $route, $matches) && $method === 'DELETE') {
        $user = require_auth();
        $id = require_int($matches[1], 1, PHP_INT_MAX);
        if ($id === null) {
            respond(['error' => 'ID tidak valid.'], 400);
        }

        $pdo = account_db((int) $user['id']);
        $pdo->beginTransaction();
        $stmt = $pdo->prepare('DELETE FROM categories WHERE id = ? AND user_id = ?');
        $stmt->execute([$id, $user['id']]);
        if ($stmt->rowCount() === 0) {
            $pdo->rollBack();
            respond(['error' => 'Kategori tidak ditemukan.'], 404);
        }
        $pdo->commit();

        respond(['ok' => true]);
    }

    if ($route === 'stats/monthly' && $method === 'GET') {
        $user = require_auth();
        $userId = $user['id'];
        $startDay = fiscal_start_day($userId);
        $month = isset($_GET['month']) && is_string($_GET['month']) && preg_match(MONTH_RE, $_GET['month'])
            ? $_GET['month']
            : current_period_for_user($userId);
        $count = isset($_GET['months']) ? (int) $_GET['months'] : 6;
        $count = max(1, min(24, $count));

        $cursor = DateTimeImmutable::createFromFormat('!Y-m', $month);
        if (!$cursor) {
            respond(['error' => 'Periode tidak valid.'], 400);
        }
        $periods = [];
        for ($i = $count - 1; $i >= 0; $i--) {
            $key = $cursor->modify("-$i months")->format('Y-m');
            $periods[$key] = [
                'month' => $key,
                'label' => month_label($key),
                'shortLabel' => MONTH_SHORT[(int) substr($key, 5, 2) - 1],
                'income' => 0,
                'expense' => 0,
                'net' => 0,
            ];
        }

        $firstKey = array_key_first($periods);
        $lastKey = array_key_last($periods);
        $firstBounds = period_bounds($firstKey, $startDay);
        $lastBounds = period_bounds($lastKey, $startDay);

        $pdo = account_db((int) $user['id']);
        $stmt = $pdo->prepare(
            'SELECT type, amount, date FROM transactions
              WHERE user_id = ? AND date BETWEEN ? AND ?'
        );
        $stmt->execute([$userId, $firstBounds['start'], $lastBounds['end']]);
        foreach ($stmt->fetchAll() as $row) {
            $key = period_key_for_date($row['date'], $startDay);
            if (!isset($periods[$key])) {
                continue;
            }
            if ($row['type'] === 'income') {
                $periods[$key]['income'] += (int) $row['amount'];
            } else {
                $periods[$key]['expense'] += (int) $row['amount'];
            }
        }
        foreach ($periods as $key => $row) {
            $periods[$key]['net'] = $row['income'] - $row['expense'];
        }

        $totalIncome = 0;
        $totalExpense = 0;
        foreach ($periods as $row) {
            $totalIncome += $row['income'];
            $totalExpense += $row['expense'];
        }

        $progress = category_progress($pdo, $userId, $month, $startDay);
        $categories = array_values(array_filter($progress, static fn (array $cat): bool => $cat['spent'] > 0));

        $bounds = period_bounds($month, $startDay);
        respond([
            'month' => $month,
            'monthLabel' => month_label($month),
            'periodRange' => period_range_label($month, $startDay),
            'periodStart' => $bounds['start'],
            'periodEnd' => $bounds['end'],
            'fiscalStartDay' => $startDay,
            'months' => array_values($periods),
            'totals' => [
                'income' => $totalIncome,
                'expense' => $totalExpense,
                'net' => $totalIncome - $totalExpense,
                'averageExpense' => (int) round($totalExpense / $count),
            ],
            'categories' => $categories,
        ]);
    }

    if ($route === 'budgets' && $method === 'GET') {
        $user = require_auth();
        $startDay = fiscal_start_day($user['id']);
        $month = isset($_GET['month']) && is_string($_GET['month']) && preg_match(MONTH_RE, $_GET['month'])
            ? $_GET['month']
            : current_period_for_user($user['id']);
        $progress = category_progress(account_db((int) $user['id']), $user['id'], $month, $startDay);
        respond([
            'month' => $month,
            'monthLabel' => month_label($month),
            'periodRange' => period_range_label($month, $startDay),
            'fiscalStartDay' => $startDay,
            'categories' => $progress,
            'totals' => budget_totals($progress),
        ]);
    }

    if ($route === 'budgets' && $method === 'PUT') {
        $user = require_auth();
        $body = json_body();
        $startDay = fiscal_start_day($user['id']);
        $month = isset($body['month']) && is_string($body['month']) && preg_match(MONTH_RE, $body['month'])
            ? $body['month']
            : current_period_for_user($user['id']);
        $categoryId = require_int($body['categoryId'] ?? null, 1, PHP_INT_MAX);
        $amount = require_int($body['amount'] ?? null, 0, 999999999999);
        if ($categoryId === null) {
            respond(['error' => 'Kategori tidak valid.'], 400);
        }
        if ($amount === null) {
            respond(['error' => 'Nominal anggaran tidak valid.'], 400);
        }

        $pdo = account_db((int) $user['id']);
        $check = $pdo->prepare('SELECT id FROM categories WHERE id = ? AND user_id = ?');
        $check->execute([$categoryId, $user['id']]);
        if ($check->fetchColumn() === false) {
            respond(['error' => 'Kategori tidak ditemukan.'], 404);
        }

        if ($amount === 0) {
            $stmt = $pdo->prepare('DELETE FROM budgets WHERE user_id = ? AND category_id = ? AND month = ?');
            $stmt->execute([$user['id'], $categoryId, $month]);
        } else {
            $stmt = $pdo->prepare(
                'INSERT INTO budgets (user_id, category_id, month, amount) VALUES (?, ?, ?, ?)
                 ON CONFLICT (user_id, category_id, month) DO UPDATE SET amount = excluded.amount'
            );
            $stmt->execute([$user['id'], $categoryId, $month, $amount]);
        }

        $progress = category_progress($pdo, $user['id'], $month, $startDay);
        respond([
            'month' => $month,
            'monthLabel' => month_label($month),
            'periodRange' => period_range_label($month, $startDay),
            'fiscalStartDay' => $startDay,
            'categories' => $progress,
            'totals' => budget_totals($progress),
        ]);
    }

    respond(['error' => 'Endpoint tidak ditemukan.'], 404);
} catch (Throwable $e) {
    error_log('UangKu API error: ' . $e->getMessage());
    respond(['error' => 'Terjadi kesalahan pada server.'], 500);
}
