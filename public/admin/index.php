<?php
declare(strict_types=1);

date_default_timezone_set(getenv('UANGKU_TZ') ?: 'Asia/Jakarta');

$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
    || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');

$dataDir = getenv('UANGKU_DATA_DIR') ?: dirname(__DIR__, 2) . '/data';
$sessionDir = getenv('UANGKU_SESSION_DIR') ?: $dataDir . '/sessions';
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

header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Referrer-Policy: no-referrer');
header('Cache-Control: no-store');
header('X-Robots-Tag: noindex, nofollow, noarchive');

$scriptName = str_replace('\\', '/', (string) ($_SERVER['SCRIPT_NAME'] ?? '/admin/index.php'));
$adminBase = rtrim(str_replace('/index.php', '', $scriptName), '/');
if ($adminBase === '' || $adminBase === '.') {
    $adminBase = '/admin';
}
$appRoot = rtrim(str_replace('\\', '/', dirname($adminBase)), '/');
if ($appRoot === '/' || $appRoot === '.') {
    $appRoot = '';
}
$assetRoot = $appRoot;
$apiBase = $assetRoot . '/api/index.php';
$adminUrl = $adminBase . '/';
$loginUrl = $adminBase . '/login';

$requestPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';
$relative = $requestPath;
if (strpos($requestPath, $adminBase) === 0) {
    $relative = substr($requestPath, strlen($adminBase));
}
$relative = '/' . trim($relative, '/');
$isLoginPath = ($relative === '/login');

function admin_page_user(string $dataDir): ?array
{
    if (empty($_SESSION['uid'])) {
        return null;
    }
    try {
        $pdo = new PDO('sqlite:' . $dataDir . '/uangku.db');
        $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        $pdo->setAttribute(PDO::ATTR_DEFAULT_FETCH_MODE, PDO::FETCH_ASSOC);
        $stmt = $pdo->prepare('SELECT id, username, is_admin, created_at FROM users WHERE id = ?');
        $stmt->execute([(int) $_SESSION['uid']]);
        $row = $stmt->fetch();
        return $row === false ? null : $row;
    } catch (Throwable $e) {
        return null;
    }
}

$sessionUser = admin_page_user($dataDir);
if (empty($_SESSION['uid']) || $sessionUser === null) {
    unset($_SESSION['uid']);
    $sessionUser = null;
}
$isAdmin = $sessionUser !== null && (int) $sessionUser['is_admin'] === 1;

function admin_page_escape(string $value): string
{
    return htmlspecialchars($value, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

function admin_page_assets(string $assetRoot, string $adminBase, string $version): array
{
    return [
        'tailwind' => $assetRoot . '/css/tailwind.css?v=' . $version,
        'adminCss' => $adminBase . '/admin.css?v=' . $version,
        'adminJs' => $adminBase . '/admin.js?v=' . $version,
    ];
}

$assets = admin_page_assets($assetRoot, $adminBase, '20261212c');

if ($sessionUser !== null && !$isAdmin) {
    http_response_code(403);
    ?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow,noarchive">
  <title>Akses ditolak — UangKu Admin</title>
  <link rel="stylesheet" href="<?= admin_page_escape($assets['tailwind']) ?>">
  <link rel="stylesheet" href="<?= admin_page_escape($assets['adminCss']) ?>">
</head>
<body class="admin-body">
  <main class="admin-login">
    <section class="login-card">
      <div class="login-brand">
        <span class="brand-mark">U</span>
        <div>
          <h1>Akses ditolak</h1>
          <p>UangKu Admin</p>
        </div>
      </div>
      <p class="login-hint">Akun ini tidak memiliki akses admin. Hubungi administrator jika ini sebuah kesalahan.</p>
      <a class="btn btn-primary" href="<?= admin_page_escape($assetRoot . '/') ?>">Kembali ke UangKu</a>
    </section>
  </main>
</body>
</html>
    <?php
    exit;
}

if (!$isAdmin && !$isLoginPath) {
    header('Location: ' . $loginUrl, true, 302);
    exit;
}

if ($isAdmin && $isLoginPath) {
    header('Location: ' . $adminUrl, true, 302);
    exit;
}

if (!$isAdmin && $isLoginPath) {
    ?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow,noarchive">
  <title>Admin Login — UangKu</title>
  <link rel="stylesheet" href="<?= admin_page_escape($assets['tailwind']) ?>">
  <link rel="stylesheet" href="<?= admin_page_escape($assets['adminCss']) ?>">
</head>
<body class="admin-body" data-page="login" data-api="<?= admin_page_escape($apiBase) ?>" data-login-url="<?= admin_page_escape($loginUrl) ?>" data-admin-url="<?= admin_page_escape($adminUrl) ?>">
  <main class="admin-login">
    <section class="login-card">
      <div class="login-brand">
        <span class="brand-mark">U</span>
        <div>
          <h1>UangKu Admin</h1>
          <p>Area terbatas</p>
        </div>
      </div>
      <p class="login-hint">Masuk dengan akun yang memiliki akses administrator.</p>
      <form id="admin-login-form" novalidate>
        <p id="admin-login-error" class="login-error" role="alert"></p>
        <div class="field" style="margin-bottom:12px">
          <label for="admin-username">Username</label>
          <input id="admin-username" name="username" class="input" type="text" autocomplete="username" required autofocus>
        </div>
        <div class="field" style="margin-bottom:18px">
          <label for="admin-password">Kata sandi</label>
          <input id="admin-password" name="password" class="input" type="password" autocomplete="current-password" required>
        </div>
        <button id="admin-login-submit" class="btn btn-primary" type="submit" style="width:100%">Masuk sebagai admin</button>
      </form>
    </section>
  </main>
  <div id="toast-root" class="toast-root"></div>
  <script src="<?= admin_page_escape($assets['adminJs']) ?>"></script>
</body>
</html>
    <?php
    exit;
}

if (empty($_SESSION['admin_csrf']) || !is_string($_SESSION['admin_csrf']) || strlen($_SESSION['admin_csrf']) < 32) {
    $_SESSION['admin_csrf'] = bin2hex(random_bytes(32));
}
$csrfToken = $_SESSION['admin_csrf'];
$boot = [
    'user' => [
        'id' => (int) $sessionUser['id'],
        'username' => (string) $sessionUser['username'],
        'isAdmin' => true,
    ],
    'csrfToken' => $csrfToken,
    'apiBase' => $apiBase,
    'adminBase' => $adminBase,
    'adminUrl' => $adminUrl,
    'loginUrl' => $loginUrl,
];
$navItems = [
    ['page' => 'dashboard', 'label' => 'Ringkasan', 'href' => $adminBase . '/dashboard'],
    ['page' => 'accounts', 'label' => 'Akun', 'href' => $adminBase . '/accounts'],
    ['page' => 'categories', 'label' => 'Kategori', 'href' => $adminBase . '/categories'],
    ['page' => 'transactions', 'label' => 'Transaksi', 'href' => $adminBase . '/transactions'],
    ['page' => 'vehicles', 'label' => 'Kendaraan', 'href' => $adminBase . '/vehicles'],
    ['page' => 'budgets', 'label' => 'Anggaran', 'href' => $adminBase . '/budgets'],
];
?>
<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow,noarchive">
  <title>Admin — UangKu</title>
  <link rel="stylesheet" href="<?= admin_page_escape($assets['tailwind']) ?>">
  <link rel="stylesheet" href="<?= admin_page_escape($assets['adminCss']) ?>">
</head>
<body class="admin-body" data-page="app" data-api="<?= admin_page_escape($apiBase) ?>" data-login-url="<?= admin_page_escape($loginUrl) ?>" data-admin-base="<?= admin_page_escape($adminBase) ?>" data-admin-url="<?= admin_page_escape($adminUrl) ?>">
  <div class="admin-shell">
    <aside id="admin-sidebar" class="admin-sidebar">
      <div class="login-brand">
        <span class="brand-mark">U</span>
        <div>
          <h1>UangKu</h1>
          <p>Admin panel</p>
        </div>
      </div>
      <nav class="admin-nav" aria-label="Navigasi admin">
        <?php foreach ($navItems as $item): ?>
          <a class="nav-link" href="<?= admin_page_escape($item['href']) ?>" data-nav="<?= admin_page_escape($item['page']) ?>"><?= admin_page_escape($item['label']) ?></a>
        <?php endforeach; ?>
      </nav>
      <div class="sidebar-foot">
        Hanya untuk administrator.<br>
        Akses tercatat di audit log.
      </div>
    </aside>
    <div id="mobile-backdrop" class="mobile-backdrop"></div>
    <div class="admin-main">
      <header class="admin-topbar">
        <div class="topbar-left">
          <button id="menu-toggle" class="btn btn-ghost icon-btn menu-toggle" type="button" aria-label="Buka menu">≡</button>
          <h1 id="admin-page-title" class="admin-page-title">Ringkasan</h1>
        </div>
        <div class="topbar-right">
          <div class="admin-user">
            <strong><?= admin_page_escape((string) $sessionUser['username']) ?></strong>
            <span>Administrator</span>
          </div>
          <button id="admin-logout" class="btn btn-ghost btn-sm" type="button">Keluar</button>
        </div>
      </header>
      <main id="admin-view" class="admin-content">
        <div class="loading-state">Memuat data admin…</div>
      </main>
    </div>
  </div>
  <div id="toast-root" class="toast-root"></div>
  <div id="modal-root"></div>
  <script>
    window.ADMIN_BOOT = <?= json_encode($boot, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT) ?>;
  </script>
  <script src="<?= admin_page_escape($assets['adminJs']) ?>"></script>
</body>
</html>
