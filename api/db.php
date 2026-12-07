<?php
// Helper: database connection, session, CORS and JSON helpers. Never called directly.

session_start();

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: http://localhost:5173');
header('Access-Control-Allow-Credentials: true');
header('Access-Control-Allow-Headers: Content-Type');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Load config file:
// 1. ../../config.php (created automatically on staging/production server)
// 2. config.local.php (local XAMPP development)
// 3. config.php or environment variables (fallback)
$serverConfig = __DIR__ . '/../../config.php';
$localConfig = __DIR__ . '/config.local.php';
$apiConfig = __DIR__ . '/config.php';

if (is_file($serverConfig)) {
    $config = require $serverConfig;
} elseif (is_file($localConfig)) {
    $config = require $localConfig;
} elseif (is_file($apiConfig)) {
    $config = require $apiConfig;
} else {
    $config = [];
    $environmentKeys = [
        'db_host' => 'DB_HOST',
        'db_name' => 'DB_NAME',
        'db_user' => 'DB_USER',
        'db_pass' => 'DB_PASS',
    ];
    $missingEnvironmentKeys = [];

    foreach ($environmentKeys as $configKey => $environmentKey) {
        $value = getenv($environmentKey);
        if ($value === false) {
            $missingEnvironmentKeys[] = $environmentKey;
        } else {
            $config[$configKey] = $value;
        }
    }

    if ($missingEnvironmentKeys) {
        respond([
            'success' => false,
            'message' => 'Database configuration is missing. Provide ../../config.php, api/config.php, or set DB_HOST, DB_NAME, DB_USER, and DB_PASS on the server.',
        ], 500);
    }
}

if (!is_array($config)) {
    respond(['success' => false, 'message' => 'Database configuration is invalid.'], 500);
}

foreach (['db_host', 'db_name', 'db_user', 'db_pass'] as $requiredKey) {
    if (!array_key_exists($requiredKey, $config) || !is_string($config[$requiredKey])) {
        respond(['success' => false, 'message' => 'Database configuration is invalid.'], 500);
    }
}

$host = $config['db_host'];
$dbname = $config['db_name'];
$dbuser = $config['db_user'];
$dbpass = $config['db_pass'];

try {
    $pdo = new PDO(
        "mysql:host=$host;dbname=$dbname;charset=utf8mb4",
        $dbuser,
        $dbpass,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        ]
    );
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(["success" => false, "message" => "Database connection failed."]);
    exit;
}

// ---------- JSON helpers used by every endpoint ----------
function respond($data, int $code = 200): void
{
    http_response_code($code);
    echo json_encode($data);
    exit;
}

function fail(string $message, int $code): void
{
    respond(["success" => false, "message" => $message], $code);
}

function body(): array
{
    return json_decode(file_get_contents('php://input'), true) ?? [];
}