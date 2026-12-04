<?php
declare(strict_types=1);

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');
header('Cache-Control: no-store');

$isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off');
$isHttps = $isHttps || strtolower((string)(getenv('APP_FORCE_HTTPS') ?: 'false')) === 'true';
date_default_timezone_set('UTC');
ini_set('session.use_strict_mode', '1');
ini_set('session.use_only_cookies', '1');
ini_set('session.use_trans_sid', '0');
session_set_cookie_params([
    'lifetime' => 0,
    'path' => '/',
    'secure' => $isHttps,
    'httponly' => true,
    'samesite' => 'Strict',
]);
session_start();

function respond(array $body, int $status = 200): never {
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function fail(string $message, int $status = 400): never {
    respond(['ok' => false, 'error' => $message], $status);
}

function input(): array {
    $raw = file_get_contents('php://input');
    $data = json_decode($raw ?: '{}', true);
    return is_array($data) ? $data : [];
}

function utf8Length(string $value): int {
    $result = preg_match_all('/./us', $value, $matches);
    return $result === false ? PHP_INT_MAX : $result;
}

function clientIp(): string {
    $ip = (string)($_SERVER['HTTP_X_REAL_IP'] ?? $_SERVER['REMOTE_ADDR'] ?? '');
    return filter_var($ip, FILTER_VALIDATE_IP) ? $ip : '0.0.0.0';
}

function db(): PDO {
    static $pdo = null;
    if ($pdo instanceof PDO) return $pdo;
    $host = getenv('DB_HOST') ?: '127.0.0.1';
    $port = getenv('DB_PORT') ?: '3306';
    $name = getenv('DB_NAME') ?: 'linksight';
    $user = getenv('DB_USER') ?: 'linksight_app';
    $pass = getenv('DB_PASSWORD') ?: '';
    if ($pass === '') fail('Falta configurar DB_PASSWORD en el entorno.', 503);
    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];
    // TLS hacia MariaDB (opcional): con DB_SSL_CA se cifra la conexión y se verifica el certificado del servidor.
    $sslCa = getenv('DB_SSL_CA') ?: '';
    if ($sslCa !== '') {
        if (!is_readable($sslCa)) {
            error_log('LinkSight database TLS: DB_SSL_CA no es legible: ' . $sslCa);
            fail('No se pudo conectar con la base de datos. Revisa la configuración del servidor.', 503);
        }
        $options[PDO::MYSQL_ATTR_SSL_CA] = $sslCa;
        $options[PDO::MYSQL_ATTR_SSL_VERIFY_SERVER_CERT] = strtolower((string)(getenv('DB_SSL_VERIFY') ?: 'true')) !== 'false';
    }
    try {
        $pdo = new PDO("mysql:host={$host};port={$port};dbname={$name};charset=utf8mb4", $user, $pass, $options);
        return $pdo;
    } catch (PDOException $e) {
        error_log('LinkSight database connection failed: ' . $e->getMessage());
        fail('No se pudo conectar con la base de datos. Revisa la configuración del servidor.', 503);
    }
}

function requireUser(): int {
    if (empty($_SESSION['user_id'])) fail('Inicia sesión para continuar.', 401);
    return (int)$_SESSION['user_id'];
}

function requireCsrf(): void {
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!isset($_SESSION['csrf']) || !is_string($token) || !hash_equals($_SESSION['csrf'], $token)) {
        fail('La sesión ha caducado. Recarga la página e inténtalo de nuevo.', 419);
    }
}

function csrf(): string {
    if (empty($_SESSION['csrf'])) $_SESSION['csrf'] = bin2hex(random_bytes(32));
    return $_SESSION['csrf'];
}

function throttle(string $key, int $limit, int $window, bool $increment = false, bool $clear = false): void {
    $directory = '/var/lib/linksight/throttle';
    if (!is_dir($directory) && !mkdir($directory, 0700, true) && !is_dir($directory)) {
        fail('No se pudo comprobar el límite de intentos. Inténtalo más tarde.', 503);
    }
    if (random_int(1, 64) === 1) {
        foreach (glob($directory . '/*.json') ?: [] as $oldFile) {
            $cleanupFile = fopen($oldFile, 'c+');
            if (!$cleanupFile || !flock($cleanupFile, LOCK_EX)) { if ($cleanupFile) fclose($cleanupFile); continue; }
            clearstatcache(true, $oldFile);
            if (filemtime($oldFile) !== false && filemtime($oldFile) < time() - 3600) unlink($oldFile);
            flock($cleanupFile, LOCK_UN); fclose($cleanupFile);
        }
    }
    $path = $directory . '/' . hash('sha256', $key) . '.json';
    $oldMask = umask(0077);
    $file = fopen($path, 'c+');
    umask($oldMask);
    if (!$file || !flock($file, LOCK_EX)) fail('No se pudo comprobar el límite de intentos.', 503);
    $raw = stream_get_contents($file);
    $times = json_decode($raw ?: '[]', true);
    if (!is_array($times)) $times = [];
    $cutoff = time() - $window;
    $times = array_values(array_filter($times, static fn($at) => is_int($at) && $at > $cutoff));
    if (!$clear && count($times) >= $limit) {
        flock($file, LOCK_UN); fclose($file);
        fail('Demasiados intentos. Espera un rato antes de volver a probar.', 429);
    }
    if ($clear) $times = [];
    elseif ($increment) $times[] = time();
    ftruncate($file, 0); rewind($file);
    fwrite($file, json_encode($times)); fflush($file);
    flock($file, LOCK_UN); fclose($file);
}

function loginThrottle(string $email, string $mode = 'check'): void {
    $ip = clientIp();
    $increment = $mode === 'failure'; $clear = $mode === 'success';
    throttle('login-ip:' . $ip, 30, 900, $increment, $clear);
    throttle('login-account:' . $ip . ':' . strtolower($email), 8, 900, $increment, $clear);
}

function audit(PDO $pdo, int $userId, string $action, ?int $analysisId = null): void {
    $stmt = $pdo->prepare('INSERT INTO auditoria (id_usuario,id_analisis,accion,ip) VALUES (?,?,?,?)');
    $stmt->execute([$userId, $analysisId, $action, substr(clientIp(), 0, 45)]);
}

function sessionRow(PDO $pdo, int $userId): void {
    $sessionKey = hash('sha256', session_id());
    $stmt = $pdo->prepare('INSERT INTO sesiones (id_sesion,id_usuario,navegador,sistema,ciudad,ip,expira_en) VALUES (?,?,?,?,?,?,?)');
    $stmt->execute([$sessionKey, $userId, substr($_SERVER['HTTP_USER_AGENT'] ?? 'Navegador', 0, 60), 'Web', null, substr(clientIp(), 0, 45), date('Y-m-d H:i:s', time() + 60 * 60 * 24 * 14)]);
}

function currentUser(PDO $pdo, int $userId): array {
    $stmt = $pdo->prepare('SELECT u.id_usuario,u.nombre,u.apellidos,u.email,u.organizacion,u.idioma,u.zona_horaria,u.avatar_ruta,u.creado_en,u.ultimo_acceso,r.nombre rol FROM usuarios u JOIN roles r ON r.id_rol=u.id_rol WHERE u.id_usuario=? AND u.activo=1');
    $stmt->execute([$userId]);
    $user = $stmt->fetch();
    if (!$user) fail('La cuenta no está disponible.', 401);
    return $user;
}

function dashboardUrl(string $url): bool {
    if (strlen($url) > 2048 || !filter_var($url, FILTER_VALIDATE_URL)) return false;
    $parts = parse_url($url);
    return is_array($parts) && in_array(strtolower((string)($parts['scheme'] ?? '')), ['http', 'https'], true)
        && !isset($parts['user']) && !isset($parts['pass']);
}

function isAdmin(PDO $pdo, int $userId): bool {
    return currentUser($pdo, $userId)['rol'] === 'administrador';
}

function validateDraftFindings(mixed $findings): array {
    if (!is_array($findings) || count($findings) > 100) fail('La lista de hallazgos no es válida.');
    $clean = [];
    foreach ($findings as $item) {
        if (!is_array($item)) fail('Cada hallazgo debe ser un objeto.');
        $severity = (string)($item['severidad'] ?? '');
        if (!in_array($severity, ['critica','alta','media','baja'], true)) fail('La severidad del hallazgo no es válida.');
        $title = trim((string)($item['titulo'] ?? ''));
        $recommendation = trim((string)($item['recomendacion'] ?? ''));
        if ($title === '' || utf8Length($title) > 200 || utf8Length($recommendation) > 4000) fail('Revisa el título y la recomendación del hallazgo.');
        $clean[] = ['severidad'=>$severity,'titulo'=>$title,'recomendacion'=>$recommendation];
    }
    return $clean;
}

function validateModules(mixed $modules): array {
    $allowed = ['Inyección SQL','XSS (Cross-Site Scripting)','Path traversal','Open redirect','Dependencias (OSV y NVD)','Cabeceras de seguridad HTTP'];
    if (!is_array($modules) || count($modules) > count($allowed)) fail('La selección de módulos no es válida.');
    foreach ($modules as $module) if (!is_string($module) || !in_array($module, $allowed, true)) fail('La selección de módulos no es válida.');
    return array_values(array_unique($modules));
}

// Tipos y módulos que procesa el escáner (Nuclei). 'estatico' y 'Dependencias' no tienen motor.
const SCAN_TYPES = ['dinamico','completo'];
const SCAN_PROFILES = ['express','normal','profundo'];
// Nombre que envía el formulario => id_modulo que usa el escáner (5 = Dependencias, no se usa).
const SCAN_MODULE_IDS = ['Inyección SQL'=>1,'XSS (Cross-Site Scripting)'=>2,'Path traversal'=>3,'Open redirect'=>4,'Cabeceras de seguridad HTTP'=>6];
const SCAN_MODULES = ['Inyección SQL','XSS (Cross-Site Scripting)','Path traversal','Open redirect','Cabeceras de seguridad HTTP'];

function requireValidSession(PDO $pdo): int {
    $userId = requireUser();
    $q = $pdo->prepare('SELECT 1 FROM sesiones WHERE id_sesion=? AND id_usuario=? AND expira_en>NOW()');
    $q->execute([hash('sha256', session_id()), $userId]);
    if (!$q->fetchColumn()) {
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], '', (bool)$params['secure'], (bool)$params['httponly']);
        }
        session_destroy();
        fail('Tu sesión ha caducado. Inicia sesión de nuevo.', 401);
    }
    return $userId;
}

function scanModuleIds(PDO $pdo, mixed $names, string $profile): array {
    if (!is_array($names) || count($names) > count(SCAN_MODULES)) fail('La selección de módulos no es válida.');
    foreach ($names as $name) if (!is_string($name) || !in_array($name, SCAN_MODULES, true)) fail('La selección de módulos no es válida.');
    $names = array_values(array_unique($names));
    if (!$names) fail('Selecciona al menos un módulo de seguridad.');
    if ($profile === 'express' && $names === ['Cabeceras de seguridad HTTP']) fail('El perfil Express no revisa cabeceras: añade otro módulo o elige otro perfil.');
    $wanted = array_map(static fn($name) => SCAN_MODULE_IDS[$name], $names);
    $marks = implode(',', array_fill(0, count($wanted), '?'));
    $q = $pdo->prepare("SELECT id_modulo FROM modulos WHERE id_modulo IN ($marks)");
    $q->execute($wanted);
    $ids = array_map('intval', $q->fetchAll(PDO::FETCH_COLUMN));
    if (count($ids) !== count($wanted)) {
        error_log('LinkSight: faltan módulos en la tabla modulos. Pedidos: ' . implode(',', $wanted) . ' encontrados: ' . implode(',', $ids));
        fail('Faltan módulos en la base de datos (tabla modulos, ids ' . implode(',', array_diff($wanted, $ids)) . ').', 503);
    }
    return $ids;
}

// Reutiliza una autorización vigente del propio usuario para esa URL exacta; si no hay, la crea
// (el usuario acaba de confirmar que tiene permiso). valido_hasta NULL = sin caducidad.
function scanAuthorization(PDO $pdo, int $userId, string $url): int {
    $q = $pdo->prepare('SELECT au.id_autorizacion FROM autorizaciones au JOIN objetivos o ON o.id_objetivo=au.id_objetivo WHERE o.id_usuario=? AND au.id_usuario=? AND o.url=? AND (au.valido_hasta IS NULL OR au.valido_hasta>CURDATE()) ORDER BY au.id_autorizacion DESC LIMIT 1');
    $q->execute([$userId, $userId, $url]);
    $existing = $q->fetchColumn();
    if ($existing) return (int)$existing;
    $q = $pdo->prepare('SELECT id_objetivo FROM objetivos WHERE id_usuario=? AND url=? ORDER BY id_objetivo DESC LIMIT 1');
    $q->execute([$userId, $url]);
    $targetId = (int)$q->fetchColumn();
    if (!$targetId) {
        $pdo->prepare('INSERT INTO objetivos (id_usuario,url) VALUES (?,?)')->execute([$userId, $url]);
        $targetId = (int)$pdo->lastInsertId();
    }
    $pdo->prepare('INSERT INTO autorizaciones (id_objetivo,id_usuario) VALUES (?,?)')->execute([$targetId, $userId]);
    return (int)$pdo->lastInsertId();
}

function analysisId(): int {
    $id = filter_var($_GET['id'] ?? 0, FILTER_VALIDATE_INT);
    if (!$id || $id < 1) fail('Análisis no válido.');
    return (int)$id;
}

function decodeEvidence(string $raw): array {
    $data = json_decode($raw, true);
    return is_array($data) ? $data : ['texto' => $raw];
}

function draftPayload(array $data): array {
    $url = trim((string)($data['url'] ?? ''));
    $type = (string)($data['type'] ?? 'completo');
    $notes = trim((string)($data['notes'] ?? ''));
    $progress = filter_var($data['progress'] ?? 0, FILTER_VALIDATE_INT);
    if (!dashboardUrl($url)) fail('Introduce una URL válida con http o https.');
    if (!in_array($type, SCAN_TYPES, true)) fail('El tipo de análisis no es válido.');
    if (utf8Length($notes) > 10000 || $progress === false || $progress < 0 || $progress > 100) fail('Las notas o el progreso no son válidos.');
    return [$url, $type, validateModules($data['modules'] ?? []), validateDraftFindings($data['findings'] ?? []), $notes, $progress];
}

$action = $_GET['action'] ?? '';
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($action === 'csrf' && $method === 'GET') respond(['ok' => true, 'csrf' => csrf()]);

if ($action === 'register' && $method === 'POST') {
    requireCsrf();
    $data = input();
    $name = trim((string)($data['name'] ?? ''));
    $surname = trim((string)($data['surname'] ?? ''));
    $email = strtolower(trim((string)($data['email'] ?? '')));
    $password = (string)($data['password'] ?? '');
    if ($name === '' || $surname === '' || utf8Length($name)>60 || utf8Length($surname)>100 || !filter_var($email, FILTER_VALIDATE_EMAIL) || strlen($email)>255) fail('Completa un nombre, apellidos y correo válidos.');
    if (strlen($password) < 10 || strlen($password) > 72) fail('La contraseña debe tener entre 10 y 72 bytes.');
    throttle('register-ip:' . clientIp(), 5, 3600, true);
    $pdo = db();
    try {
        $pdo->beginTransaction();
        $role = $pdo->query("SELECT id_rol FROM roles WHERE nombre='auditor' LIMIT 1")->fetchColumn();
        if (!$role) fail('No se han cargado los roles iniciales de la base de datos.', 503);
        $stmt = $pdo->prepare('INSERT INTO usuarios (id_rol,nombre,apellidos,email,password_hash) VALUES (?,?,?,?,?)');
        $stmt->execute([(int)$role, $name, $surname, $email, password_hash($password, PASSWORD_DEFAULT)]);
        $userId = (int)$pdo->lastInsertId();
        $pdo->prepare('INSERT INTO preferencias (id_usuario) VALUES (?)')->execute([$userId]);
        $pdo->commit();
        session_regenerate_id(true);
        $_SESSION['user_id'] = $userId;
        $_SESSION['csrf'] = bin2hex(random_bytes(32));
        sessionRow($pdo, $userId);
        $pdo->prepare('UPDATE usuarios SET ultimo_acceso=NOW() WHERE id_usuario=?')->execute([$userId]);
        audit($pdo, $userId, 'registro');
        respond(['ok' => true, 'user' => currentUser($pdo, $userId), 'csrf' => csrf()], 201);
    } catch (PDOException $e) {
        if ($pdo->inTransaction()) $pdo->rollBack();
        if ($e->getCode() === '23000') fail('Ya existe una cuenta con ese correo electrónico.', 409);
        error_log('LinkSight registration failed: ' . $e->getMessage());
        fail('No se pudo crear la cuenta.', 500);
    }
}

if ($action === 'login' && $method === 'POST') {
    requireCsrf();
    $data = input();
    $email = strtolower(trim((string)($data['email'] ?? '')));
    $password = (string)($data['password'] ?? '');
    if (strlen($email)>255 || strlen($password)>72) fail('Correo o contraseña incorrectos.', 401);
    loginThrottle($email);
    $stmt = db()->prepare('SELECT id_usuario,password_hash FROM usuarios WHERE email=? AND activo=1');
    $stmt->execute([$email]);
    $row = $stmt->fetch();
    if (!$row || !password_verify($password, $row['password_hash'])) { loginThrottle($email, 'failure'); fail('Correo o contraseña incorrectos.', 401); }
    loginThrottle($email, 'success');
    session_regenerate_id(true);
    $_SESSION['user_id'] = (int)$row['id_usuario'];
    $_SESSION['csrf'] = bin2hex(random_bytes(32));
    $pdo = db();
    $pdo->prepare('UPDATE usuarios SET ultimo_acceso=NOW() WHERE id_usuario=?')->execute([$_SESSION['user_id']]);
    sessionRow($pdo, $_SESSION['user_id']);
    audit($pdo, $_SESSION['user_id'], 'login');
    respond(['ok' => true, 'user' => currentUser($pdo, $_SESSION['user_id']), 'csrf' => csrf()]);
}

if ($action === 'me' && $method === 'GET') {
    $pdo = db();
    $userId = requireValidSession($pdo);
    respond(['ok' => true, 'user' => currentUser($pdo, $userId), 'csrf' => csrf()]);
}

if ($action === 'logout' && $method === 'POST') {
    requireUser(); requireCsrf();
    $pdo = db(); $userId = (int)$_SESSION['user_id'];
    audit($pdo, $userId, 'logout');
    $pdo->prepare('DELETE FROM sesiones WHERE id_sesion=?')->execute([hash('sha256', session_id())]);
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], '', (bool)$params['secure'], (bool)$params['httponly']);
    }
    session_destroy();
    respond(['ok' => true]);
}

$pdo = db();
$userId = requireValidSession($pdo);
$pdo->prepare('UPDATE sesiones SET ultimo_uso=NOW(),expira_en=DATE_ADD(NOW(),INTERVAL 14 DAY) WHERE id_sesion=? AND id_usuario=?')->execute([hash('sha256', session_id()), $userId]);

if ($action === 'avatar' && $method === 'GET') {
    $user = currentUser($pdo, $userId);
    $filename = (string)($user['avatar_ruta'] ?? '');
    if (!preg_match('/^avatar_' . $userId . '_[a-f0-9]{32}\.(jpg|png|webp)$/', $filename)) fail('No hay foto de perfil.', 404);
    $path = '/var/lib/linksight/uploads/' . $filename;
    if (!is_file($path)) fail('No se encontró la foto de perfil.', 404);
    $mime = ['jpg'=>'image/jpeg','png'=>'image/png','webp'=>'image/webp'][pathinfo($filename, PATHINFO_EXTENSION)];
    header_remove('Content-Type'); header('Content-Type: ' . $mime); header('Cache-Control: private, max-age=300');
    readfile($path); exit;
}

if ($action === 'avatar' && in_array($method, ['POST','DELETE'], true)) {
    requireCsrf();
    $user = currentUser($pdo, $userId);
    $old = (string)($user['avatar_ruta'] ?? '');
    if ($method === 'DELETE') {
        $pdo->prepare('UPDATE usuarios SET avatar_ruta=NULL WHERE id_usuario=?')->execute([$userId]);
        if (preg_match('/^avatar_' . $userId . '_[a-f0-9]{32}\.(jpg|png|webp)$/', $old)) @unlink('/var/lib/linksight/uploads/' . $old);
        respond(['ok'=>true]);
    }
    $file = $_FILES['photo'] ?? null;
    if (!is_array($file) || ($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK || (int)$file['size'] < 1 || (int)$file['size'] > 2 * 1024 * 1024) fail('Selecciona una imagen JPG, PNG o WebP de hasta 2 MB.');
    $finfo = new finfo(FILEINFO_MIME_TYPE); $mime = $finfo->file($file['tmp_name']);
    $formats = ['image/jpeg'=>'jpg','image/png'=>'png','image/webp'=>'webp'];
    $image = @getimagesize($file['tmp_name']);
    if (!isset($formats[$mime]) || !$image || $image['mime'] !== $mime) fail('El archivo no es una imagen JPG, PNG o WebP válida.');
    $directory = '/var/lib/linksight/uploads';
    if (!is_dir($directory) && !mkdir($directory, 0700, true) && !is_dir($directory)) fail('No se pudo preparar el almacenamiento de fotos.', 503);
    $filename = 'avatar_' . $userId . '_' . bin2hex(random_bytes(16)) . '.' . $formats[$mime];
    $path = $directory . '/' . $filename;
    if (!move_uploaded_file($file['tmp_name'], $path)) fail('No se pudo guardar la foto de perfil.', 500);
    chmod($path, 0600);
    try { $pdo->prepare('UPDATE usuarios SET avatar_ruta=? WHERE id_usuario=?')->execute([$filename,$userId]); }
    catch (Throwable $e) { @unlink($path); error_log('LinkSight avatar update failed: ' . $e->getMessage()); fail('No se pudo guardar la foto de perfil.',500); }
    if (preg_match('/^avatar_' . $userId . '_[a-f0-9]{32}\.(jpg|png|webp)$/', $old)) @unlink($directory . '/' . $old);
    respond(['ok'=>true,'avatar'=>'/api/index.php?action=avatar&v=' . rawurlencode($filename)]);
}

if ($action === 'drafts' && $method === 'GET') {
    try {
        $admin = isAdmin($pdo, $userId);
        $sql = 'SELECT d.id_borrador,d.id_usuario,d.url,d.tipo,d.notas,d.progreso,d.estado,d.id_analisis,d.creado_en,d.actualizado_en FROM borradores_analisis d' . ($admin ? '' : ' WHERE d.id_usuario=?') . ' ORDER BY d.actualizado_en DESC';
        $q = $pdo->prepare($sql); $q->execute($admin ? [] : [$userId]); respond(['ok'=>true,'items'=>$q->fetchAll()]);
    } catch (PDOException $e) {
        error_log('LinkSight drafts listing failed: ' . $e->getMessage());
        if (in_array((string)$e->getCode(), ['42S02','42S22'], true)) {
            fail('La base de datos no tiene la migración de borradores. Aplica 002_profile_drafts_demo.sql y vuelve a cargar la página.', 503);
        }
        fail('No se pudieron cargar los borradores. Revisa los registros de la API.', 500);
    }
}

if ($action === 'drafts' && $method === 'POST') {
    requireCsrf(); [$url,$type,$modules,$findings,$notes,$progress] = draftPayload(input());
    $q = $pdo->prepare('INSERT INTO borradores_analisis (id_usuario,url,tipo,modulos,hallazgos,notas,progreso) VALUES (?,?,?,?,?,?,?)');
    $q->execute([$userId,$url,$type,json_encode($modules,JSON_UNESCAPED_UNICODE),json_encode($findings,JSON_UNESCAPED_UNICODE),$notes,$progress]);
    respond(['ok'=>true,'id'=>(int)$pdo->lastInsertId()],201);
}

if ($action === 'draft' && in_array($method, ['GET','PATCH','DELETE'], true)) {
    if ($method !== 'GET') requireCsrf();
    $id = filter_var($_GET['id'] ?? 0, FILTER_VALIDATE_INT); if (!$id || $id < 1) fail('Borrador no válido.');
    $admin = isAdmin($pdo, $userId);
    $q = $pdo->prepare('SELECT * FROM borradores_analisis WHERE id_borrador=?' . ($admin ? '' : ' AND id_usuario=?'));
    $q->execute($admin ? [$id] : [$id,$userId]); $draft = $q->fetch(); if (!$draft) fail('No se encontró ese borrador.',404);
    if ($method === 'GET') { $draft['modulos']=json_decode($draft['modulos'],true) ?: []; $draft['hallazgos']=json_decode($draft['hallazgos'],true) ?: []; respond(['ok'=>true,'draft'=>$draft]); }
    if ($method === 'DELETE') { if ($draft['estado'] !== 'borrador') fail('Un borrador convertido no se puede eliminar.'); $pdo->prepare('DELETE FROM borradores_analisis WHERE id_borrador=?')->execute([$id]); respond(['ok'=>true]); }
    if ($draft['estado'] !== 'borrador') fail('Este borrador ya se convirtió en análisis.',409);
    $data = input();
    if (($data['intent'] ?? '') === 'complete') {
        if (empty($data['authorized'])) fail('Confirma que tienes autorización para analizar el sitio.');
        $type=(string)$draft['tipo']; $url=(string)$draft['url']; $notes=(string)($draft['notas'] ?? ''); $modules=json_decode($draft['modulos'],true) ?: [];
        if (!in_array($type, SCAN_TYPES, true)) fail('El escáner solo admite análisis dinámicos o completos. Abre el borrador y cambia el tipo.');
        if ((int)$draft['id_usuario'] !== $userId) fail('Solo el autor del borrador puede convertirlo en análisis.', 403);
        $moduleIds=scanModuleIds($pdo, array_values(array_filter($modules, static fn($m) => in_array($m, SCAN_MODULES, true))), 'normal');
        $pdo->beginTransaction();
        try {
            $authorization=scanAuthorization($pdo,$userId,$url);
            $code='A'.strtoupper(bin2hex(random_bytes(4)));
            $q=$pdo->prepare("INSERT INTO analisis (codigo,id_usuario,id_autorizacion,tipo,estado,perfil,notas) VALUES (?,?,?,?,'pendiente','normal',?)");$q->execute([$code,$userId,$authorization,$type,$notes]);$analysisId=(int)$pdo->lastInsertId();
            $add=$pdo->prepare('INSERT INTO analisis_modulos (id_analisis,id_modulo) VALUES (?,?)');foreach($moduleIds as $module)$add->execute([$analysisId,$module]);
            $pdo->prepare("UPDATE borradores_analisis SET estado='convertido',progreso=100,id_analisis=? WHERE id_borrador=?")->execute([$analysisId,$id]); audit($pdo,$userId,'convertir_borrador',$analysisId);$pdo->commit();respond(['ok'=>true,'analysis_id'=>$analysisId]);
        } catch(Throwable $e) {if($pdo->inTransaction())$pdo->rollBack();error_log('LinkSight draft conversion failed: '.$e->getMessage());fail('No se pudo terminar el borrador.',500);}
    }
    $existing=['url'=>$draft['url'],'type'=>$draft['tipo'],'modules'=>json_decode($draft['modulos'],true) ?: [],'findings'=>json_decode($draft['hallazgos'],true) ?: [],'notes'=>$draft['notas'],'progress'=>(int)$draft['progreso']];
    [$url,$type,$modules,$findings,$notes,$progress] = draftPayload(array_merge($existing,$data));
    $q=$pdo->prepare('UPDATE borradores_analisis SET url=?,tipo=?,modulos=?,hallazgos=?,notas=?,progreso=? WHERE id_borrador=?');$q->execute([$url,$type,json_encode($modules,JSON_UNESCAPED_UNICODE),json_encode($findings,JSON_UNESCAPED_UNICODE),$notes,$progress,$id]);respond(['ok'=>true]);
}

if ($action === 'demo-reports' && in_array($method, ['GET','POST'], true)) {
    if (!isAdmin($pdo,$userId)) fail('Solo el administrador puede gestionar informes simulados.',403);
    if ($method === 'GET') { $q=$pdo->query('SELECT d.id_informe_demo,d.url,d.fecha_analisis,d.resumen,d.creado_en,d.actualizado_en,u.nombre,u.apellidos FROM informes_demo d JOIN usuarios u ON u.id_usuario=d.id_usuario_generador ORDER BY d.creado_en DESC');$items=$q->fetchAll();foreach($items as &$item){$item['simulado']=true;}unset($item);respond(['ok'=>true,'items'=>$items]); }
    requireCsrf();$data=input();$url=trim((string)($data['url']??''));$summary=trim((string)($data['summary']??''));$date=(string)($data['date']??date('Y-m-d H:i:s'));
    if (!dashboardUrl($url)||$summary===''||utf8Length($summary)>10000||!strtotime($date)) fail('La URL, el resumen o la fecha del informe no son válidos.');
    $findings=isset($data['findings'])?validateDraftFindings($data['findings']):[
        ['severidad'=>'alta','titulo'=>'Cabecera de seguridad ausente (SIMULADO)','recomendacion'=>'Ejemplo: revisar la política de seguridad HTTP.'],
        ['severidad'=>'media','titulo'=>'Dependencia desactualizada (SIMULADO)','recomendacion'=>'Ejemplo: verificar versiones y avisos de seguridad.']
    ];
    $q=$pdo->prepare('INSERT INTO informes_demo (id_usuario_generador,url,fecha_analisis,resumen,hallazgos) VALUES (?,?,?,?,?)');$q->execute([$userId,$url,date('Y-m-d H:i:s',strtotime($date)), $summary,json_encode($findings,JSON_UNESCAPED_UNICODE)]);respond(['ok'=>true,'id'=>(int)$pdo->lastInsertId()],201);
}

if ($action === 'demo-report' && in_array($method, ['GET','PATCH','DELETE'], true)) {
    if (!isAdmin($pdo,$userId)) fail('Solo el administrador puede gestionar informes simulados.',403);
    if ($method !== 'GET') requireCsrf();$id=filter_var($_GET['id']??0,FILTER_VALIDATE_INT);if(!$id||$id<1)fail('Informe simulado no válido.');
    $q=$pdo->prepare('SELECT d.*,u.nombre generador_nombre,u.apellidos generador_apellidos FROM informes_demo d JOIN usuarios u ON u.id_usuario=d.id_usuario_generador WHERE d.id_informe_demo=?');$q->execute([$id]);$item=$q->fetch();if(!$item)fail('No se encontró ese informe simulado.',404);$item['hallazgos']=json_decode($item['hallazgos'],true)?:[];$item['simulado']=true;
    if($method==='GET')respond(['ok'=>true,'report'=>$item]);if($method==='DELETE'){$pdo->prepare('DELETE FROM informes_demo WHERE id_informe_demo=?')->execute([$id]);respond(['ok'=>true]);}
    $data=input();$url=trim((string)($data['url']??$item['url']));$summary=trim((string)($data['summary']??$item['resumen']));$date=(string)($data['date']??$item['fecha_analisis']);$findings=isset($data['findings'])?validateDraftFindings($data['findings']):$item['hallazgos'];
    if(!dashboardUrl($url)||$summary===''||utf8Length($summary)>10000||!strtotime($date))fail('Los datos del informe simulado no son válidos.');
    $q=$pdo->prepare('UPDATE informes_demo SET url=?,fecha_analisis=?,resumen=?,hallazgos=? WHERE id_informe_demo=?');$q->execute([$url,date('Y-m-d H:i:s',strtotime($date)),$summary,json_encode($findings,JSON_UNESCAPED_UNICODE),$id]);respond(['ok'=>true]);
}

if ($action === 'reports' && $method === 'GET') {
    $admin=isAdmin($pdo,$userId);$sql="SELECT a.id_analisis id,a.codigo,o.url,a.tipo,a.estado,a.creado_en fecha,COUNT(h.id_hallazgo) hallazgos,0 simulado FROM analisis a JOIN autorizaciones au ON au.id_autorizacion=a.id_autorizacion JOIN objetivos o ON o.id_objetivo=au.id_objetivo LEFT JOIN hallazgos h ON h.id_analisis=a.id_analisis WHERE " . ($admin?'1=1':'a.id_usuario=?') . ' GROUP BY a.id_analisis,a.codigo,o.url,a.tipo,a.estado,a.creado_en ORDER BY a.creado_en DESC';
    $q=$pdo->prepare($sql);$q->execute($admin?[]:[$userId]);$items=$q->fetchAll();
    if($admin){$q=$pdo->query("SELECT id_informe_demo id,CONCAT('DEMO-',id_informe_demo) codigo,url,'simulado' tipo,'demostracion' estado,fecha_analisis fecha,JSON_LENGTH(hallazgos) hallazgos,1 simulado FROM informes_demo ORDER BY fecha_analisis DESC");$items=array_merge($items,$q->fetchAll());}
    usort($items,static fn($a,$b)=>strcmp((string)$b['fecha'],(string)$a['fecha']));respond(['ok'=>true,'items'=>$items]);
}

if ($action === 'dashboard' && $method === 'GET') {
    $role = currentUser($pdo, $userId)['rol'];
    $scope = $role === 'administrador' ? '1=1' : '(a.id_usuario=? OR au.id_usuario=?)';
    $scopeParams = $role === 'administrador' ? [] : [$userId, $userId];
    $q = $pdo->prepare("SELECT COUNT(DISTINCT a.id_analisis) FROM analisis a JOIN autorizaciones au ON au.id_autorizacion=a.id_autorizacion WHERE $scope");
    $q->execute($scopeParams); $analysisCount = (int)$q->fetchColumn();
    $q = $pdo->prepare("SELECT COUNT(*) FROM hallazgos h JOIN analisis a ON a.id_analisis=h.id_analisis JOIN autorizaciones au ON au.id_autorizacion=a.id_autorizacion WHERE $scope AND h.severidad='critica'");
    $q->execute($scopeParams); $criticalCount = (int)$q->fetchColumn();
    $q = $pdo->prepare("SELECT COUNT(*) FROM dependencias d JOIN analisis a ON a.id_analisis=d.id_analisis JOIN autorizaciones au ON au.id_autorizacion=a.id_autorizacion WHERE $scope");
    $q->execute($scopeParams); $dependencyCount = (int)$q->fetchColumn();

    $q = $pdo->prepare("SELECT h.severidad,COUNT(*) total FROM hallazgos h JOIN analisis a ON a.id_analisis=h.id_analisis JOIN autorizaciones au ON au.id_autorizacion=a.id_autorizacion WHERE $scope GROUP BY h.severidad");
    $q->execute($scopeParams); $severity = $q->fetchAll();
    $q = $pdo->prepare("SELECT t.nombre,COUNT(*) total FROM hallazgos h JOIN analisis a ON a.id_analisis=h.id_analisis JOIN autorizaciones au ON au.id_autorizacion=a.id_autorizacion JOIN tipos_vulnerabilidad t ON t.id_tipo=h.id_tipo WHERE $scope GROUP BY t.id_tipo,t.nombre ORDER BY total DESC LIMIT 6");
    $q->execute($scopeParams); $types = $q->fetchAll();
    $q = $pdo->prepare("SELECT a.id_analisis,a.codigo,o.url objetivo,a.tipo,a.estado,a.creado_en fecha,COUNT(h.id_hallazgo) hallazgos,CASE MIN(FIELD(h.severidad,'critica','alta','media','baja')) WHEN 1 THEN 'critica' WHEN 2 THEN 'alta' WHEN 3 THEN 'media' WHEN 4 THEN 'baja' ELSE NULL END severidad_max FROM analisis a JOIN autorizaciones au ON au.id_autorizacion=a.id_autorizacion JOIN objetivos o ON o.id_objetivo=au.id_objetivo LEFT JOIN hallazgos h ON h.id_analisis=a.id_analisis WHERE $scope GROUP BY a.id_analisis,a.codigo,o.url,a.tipo,a.estado,a.creado_en ORDER BY a.creado_en DESC LIMIT 5");
    $q->execute($scopeParams); $recent = $q->fetchAll();
    respond(['ok'=>true,'counts'=>['analyses'=>$analysisCount,'critical'=>$criticalCount,'dependencies'=>$dependencyCount],'severity'=>$severity,'types'=>$types,'recent'=>$recent]);
}

if ($action === 'history' && $method === 'GET') {
    $sql = "SELECT a.id_analisis,a.codigo,o.url objetivo,a.tipo,a.perfil,a.estado,a.creado_en fecha,COUNT(h.id_hallazgo) hallazgos,CASE MIN(FIELD(h.severidad,'critica','alta','media','baja')) WHEN 1 THEN 'critica' WHEN 2 THEN 'alta' WHEN 3 THEN 'media' WHEN 4 THEN 'baja' ELSE NULL END severidad_max FROM analisis a JOIN autorizaciones au ON au.id_autorizacion=a.id_autorizacion JOIN objetivos o ON o.id_objetivo=au.id_objetivo LEFT JOIN hallazgos h ON h.id_analisis=a.id_analisis WHERE a.id_usuario=? GROUP BY a.id_analisis,a.codigo,o.url,a.tipo,a.perfil,a.estado,a.creado_en ORDER BY a.creado_en DESC";
    $stmt=$pdo->prepare($sql);$stmt->execute([$userId]);respond(['ok'=>true,'items'=>$stmt->fetchAll()]);
}

if ($action === 'analysis' && $method === 'POST') {
    requireCsrf(); $data=input();
    $url=trim((string)($data['url']??'')); $type=(string)($data['type']??'completo'); $profile=(string)($data['profile']??'normal');
    if (strlen($url)>2048 || !filter_var($url,FILTER_VALIDATE_URL)) fail('Introduce una URL válida con http o https.');
    try { $parts=parse_url($url); } catch (ValueError $e) { fail('Introduce una URL válida con http o https.'); }
    if (!is_array($parts) || !in_array(strtolower((string)($parts['scheme']??'')),['http','https'],true) || isset($parts['user']) || isset($parts['pass'])) fail('Introduce una URL válida con http o https.');
    if (!in_array($type,SCAN_TYPES,true)) fail('El tipo de análisis no es válido: elige dinámico o completo.');
    if (!in_array($profile,SCAN_PROFILES,true)) fail('El perfil de análisis no es válido.');
    if (empty($data['authorized'])) fail('Confirma que tienes autorización para analizar el sitio.');
    $moduleIds=scanModuleIds($pdo,$data['modules']??[],$profile);
    $pdo->beginTransaction();
    try {
        $authId=scanAuthorization($pdo,$userId,$url);
        $code='A'.str_pad(substr((string)hrtime(true),-9),9,'0',STR_PAD_LEFT);
        $stmt=$pdo->prepare("INSERT INTO analisis (codigo,id_usuario,id_autorizacion,tipo,estado,perfil,validar_con_ia) VALUES (?,?,?,?,'pendiente',?,?)");
        $stmt->execute([$code,$userId,$authId,$type,$profile,!empty($data['ai'])?1:0]);$analysisId=(int)$pdo->lastInsertId();
        $insert=$pdo->prepare('INSERT INTO analisis_modulos (id_analisis,id_modulo) VALUES (?,?)');
        foreach($moduleIds as $moduleId)$insert->execute([$analysisId,$moduleId]);
        audit($pdo,$userId,'lanzar_analisis',$analysisId);$pdo->commit();
        respond(['ok'=>true,'analysis'=>['id'=>$analysisId,'code'=>$code,'state'=>'pendiente','profile'=>$profile] ],201);
    } catch(Throwable $e) { if($pdo->inTransaction())$pdo->rollBack();error_log('LinkSight analysis creation failed: '.$e->getMessage());fail('No se pudo guardar el análisis.',500); }
}

// Consulta ligera para el polling de la pantalla de informe: solo lee la BD.
if ($action === 'analysis-status' && $method === 'GET') {
    $id=analysisId(); $admin=isAdmin($pdo,$userId);
    $stmt=$pdo->prepare('SELECT a.id_analisis,a.estado,a.perfil,a.creado_en,a.finalizado_en,a.id_usuario,(SELECT COUNT(*) FROM hallazgos h WHERE h.id_analisis=a.id_analisis) hallazgos FROM analisis a WHERE a.id_analisis=?' . ($admin?'':' AND a.id_usuario=?'));
    $stmt->execute($admin?[$id]:[$id,$userId]); $row=$stmt->fetch(); if(!$row) fail('No se encontró ese análisis.',404);
    $row['propio']=(int)$row['id_usuario']===$userId; unset($row['id_usuario']);
    respond(['ok'=>true,'status'=>$row]);
}

// Cancelar solo análisis propios que el escáner aún no ha cogido. La condición va en el UPDATE
// para que no haya carrera con el escáner cuando lo pasa a 'en_curso'.
if ($action === 'analysis-cancel' && $method === 'POST') {
    requireCsrf(); $id=analysisId();
    $pdo->beginTransaction();
    try {
        $stmt=$pdo->prepare("UPDATE analisis SET estado='fallido',finalizado_en=NOW() WHERE id_analisis=? AND id_usuario=? AND estado='pendiente'");
        $stmt->execute([$id,$userId]);
        if ($stmt->rowCount()!==1) {
            $pdo->rollBack();
            $q=$pdo->prepare('SELECT estado FROM analisis WHERE id_analisis=? AND id_usuario=?');$q->execute([$id,$userId]);$state=$q->fetchColumn();
            if ($state===false) fail('No se encontró ese análisis.',404);
            fail($state==='en_curso'?'El análisis ya está en curso y no se puede cancelar desde la web.':'Solo se pueden cancelar análisis pendientes.',409);
        }
        audit($pdo,$userId,'cancelar_analisis',$id);$pdo->commit();
        respond(['ok'=>true,'state'=>'fallido']);
    } catch(PDOException $e) { if($pdo->inTransaction())$pdo->rollBack();error_log('LinkSight analysis cancel failed: '.$e->getMessage());fail('No se pudo cancelar el análisis.',500); }
}

if ($action === 'report' && $method === 'GET') {
    if (isset($_GET['demo_id'])) {
        if (!isAdmin($pdo,$userId)) fail('Solo el administrador puede consultar informes simulados.',403);
        $demoId=filter_var($_GET['demo_id'],FILTER_VALIDATE_INT);if(!$demoId||$demoId<1)fail('Informe simulado no válido.');
        $q=$pdo->prepare('SELECT d.*,u.nombre generador_nombre,u.apellidos generador_apellidos FROM informes_demo d JOIN usuarios u ON u.id_usuario=d.id_usuario_generador WHERE d.id_informe_demo=?');$q->execute([$demoId]);$demo=$q->fetch();if(!$demo)fail('No se encontró ese informe simulado.',404);$demo['hallazgos']=json_decode($demo['hallazgos'],true)?:[];$demo['simulado']=true;respond(['ok'=>true,'demo'=>$demo]);
    }
    $id=analysisId();
    $admin=isAdmin($pdo,$userId);
    $stmt=$pdo->prepare('SELECT a.id_analisis,a.codigo,o.url objetivo,a.tipo,a.estado,a.perfil,a.validar_con_ia,a.creado_en,a.finalizado_en,a.notas,a.id_usuario FROM analisis a JOIN autorizaciones au ON au.id_autorizacion=a.id_autorizacion JOIN objetivos o ON o.id_objetivo=au.id_objetivo WHERE a.id_analisis=?' . ($admin?'':' AND a.id_usuario=?'));
    $stmt->execute($admin?[$id]:[$id,$userId]);$analysis=$stmt->fetch();if(!$analysis)fail('No se encontró ese informe.',404);
    $analysis['propio']=(int)$analysis['id_usuario']===$userId; unset($analysis['id_usuario']);
    $stmt=$pdo->prepare("SELECT h.id_hallazgo,h.severidad,h.archivo,h.linea,h.evidencia,h.estado,h.validado_ia,h.explicacion_ia,h.correccion_ia,t.nombre tipo,t.categoria FROM hallazgos h JOIN tipos_vulnerabilidad t ON t.id_tipo=h.id_tipo WHERE h.id_analisis=? ORDER BY FIELD(h.severidad,'critica','alta','media','baja'),h.id_hallazgo");$stmt->execute([$id]);$findings=$stmt->fetchAll();
    $counts=['critica'=>0,'alta'=>0,'media'=>0,'baja'=>0,'falso_positivo'=>0];
    foreach($findings as &$finding){
        $finding['evidencia']=decodeEvidence((string)$finding['evidencia']);
        $cwe=$finding['evidencia']['cwe_id']??null;
        $finding['cwe']=is_scalar($cwe)&&$cwe!==''?(string)$cwe:null;
        $finding['validado_ia']=(int)$finding['validado_ia'];
        if($finding['estado']==='falso_positivo')$counts['falso_positivo']++;else $counts[$finding['severidad']]++;
    }
    unset($finding);
    // Solo el resumen: 'ruta' apunta a un fichero del contenedor del escáner y no se expone.
    $stmt=$pdo->prepare("SELECT resumen_ejecutivo,generado_en FROM informes WHERE id_analisis=? ORDER BY formato='md' DESC LIMIT 1");$stmt->execute([$id]);$summary=$stmt->fetch()?:null;
    $stmt=$pdo->prepare('SELECT paquete,version,cve_id,cvss,fuente FROM dependencias WHERE id_analisis=? ORDER BY cvss DESC,paquete');$stmt->execute([$id]);$dependencies=$stmt->fetchAll();
    respond(['ok'=>true,'analysis'=>$analysis,'summary'=>$summary,'counts'=>$counts,'findings'=>$findings,'dependencies'=>$dependencies]);
}

if ($action === 'settings' && $method === 'GET') {
    $stmt=$pdo->prepare('SELECT u.nombre,u.apellidos,u.email,u.organizacion,u.idioma,u.zona_horaria,p.formato_informe,p.incluir_correcciones_ia,p.incluir_resumen,p.avisar_fin_analisis,p.avisar_criticas,p.resumen_semanal FROM usuarios u LEFT JOIN preferencias p ON p.id_usuario=u.id_usuario WHERE u.id_usuario=?');$stmt->execute([$userId]);respond(['ok'=>true,'settings'=>$stmt->fetch()]);
}

if ($action === 'settings' && $method === 'POST') {
    requireCsrf();$data=input();
    $name=trim((string)($data['name']??''));$surname=trim((string)($data['surname']??''));$email=strtolower(trim((string)($data['email']??'')));$timezone=(string)($data['timezone']??'Europe/Madrid');$format=(string)($data['format']??'md_pdf');
    if($name===''||$surname===''||utf8Length($name)>60||utf8Length($surname)>100)fail('Nombre y apellidos son obligatorios y deben respetar el límite de longitud.');if(!filter_var($email,FILTER_VALIDATE_EMAIL)||strlen($email)>255)fail('El correo electrónico no es válido.');if(!in_array($timezone,DateTimeZone::listIdentifiers(DateTimeZone::ALL_WITH_BC),true)&&$timezone!=='UTC')fail('La zona horaria no es válida.');if(!in_array($format,['md_pdf','md','pdf'],true))fail('Formato de informe no válido.');
    $pdo->beginTransaction();
    try{$pdo->prepare('UPDATE usuarios SET nombre=?,apellidos=?,email=?,zona_horaria=? WHERE id_usuario=?')->execute([$name,$surname,$email,$timezone,$userId]);$stmt=$pdo->prepare('INSERT INTO preferencias (id_usuario,formato_informe,incluir_correcciones_ia,incluir_resumen,avisar_fin_analisis,avisar_criticas,resumen_semanal) VALUES (?,?,?,?,?,?,?) ON DUPLICATE KEY UPDATE formato_informe=VALUES(formato_informe),incluir_correcciones_ia=VALUES(incluir_correcciones_ia),incluir_resumen=VALUES(incluir_resumen),avisar_fin_analisis=VALUES(avisar_fin_analisis),avisar_criticas=VALUES(avisar_criticas),resumen_semanal=VALUES(resumen_semanal)');$stmt->execute([$userId,$format,(int)!empty($data['ai']), (int)!empty($data['summary']),(int)!empty($data['notify']), (int)!empty($data['critical']), (int)!empty($data['weekly'])]);$pdo->commit();respond(['ok'=>true]);}catch(PDOException $e){$pdo->rollBack();if($e->getCode()==='23000')fail('Ese correo ya está asociado a otra cuenta.',409);error_log('LinkSight settings failed: '.$e->getMessage());fail('No se pudieron guardar los ajustes.',500);}catch(Throwable $e){$pdo->rollBack();error_log('LinkSight settings failed: '.$e->getMessage());fail('No se pudieron guardar los ajustes.',500);}
}

if ($action === 'profile' && $method === 'GET') {
    $user=currentUser($pdo,$userId);$stmt=$pdo->prepare('SELECT analisis_realizados,informes_generados,criticos_corregidos,ultimo_acceso FROM v_perfil_estadisticas WHERE id_usuario=?');$stmt->execute([$userId]);$stats=$stmt->fetch()?:[];$stmt=$pdo->prepare('SELECT COUNT(DISTINCT au.id_objetivo) FROM autorizaciones au JOIN analisis a ON a.id_autorizacion=au.id_autorizacion WHERE a.id_usuario=?');$stmt->execute([$userId]);$stats['proyectos']=(int)$stmt->fetchColumn();$stmt=$pdo->prepare('SELECT navegador,sistema,ciudad,creada_en,ultimo_uso,expira_en FROM sesiones WHERE id_usuario=? AND expira_en>NOW() ORDER BY ultimo_uso DESC');$stmt->execute([$userId]);respond(['ok'=>true,'user'=>$user,'stats'=>$stats,'sessions'=>$stmt->fetchAll()]);
}

fail('Acción no encontrada.',404);
