<?php
// GET /api/health.php -> is the API alive?
require_once __DIR__ . '/_db.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    fail('Method not allowed. Use GET.', 405);
}

$pdo->query('SELECT 1');   // throws if the database is not reachable
respond(['success' => true, 'status' => 'ok', 'database' => 'connected']);
