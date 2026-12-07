<?php
header("Content-Type: application/json");

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/_auth.php';

requireLogin();
requireRole('secretary');

$method = $_SERVER['REQUEST_METHOD'];


// GET: Fetch pending and verified residents separately
if ($method === 'GET') {

    // 1. Pending residents (NOT verified)
    $stmtPending = $pdo->query("
        SELECT id, full_name, username, email, is_verified, created_at
        FROM users
        WHERE role = 'resident'
        AND is_verified = 0
        ORDER BY created_at ASC
    ");

    $pending = $stmtPending->fetchAll(PDO::FETCH_ASSOC);

    // 2. Verified residents
    $stmtVerified = $pdo->query("
        SELECT id, full_name, username, email, is_verified, created_at
        FROM users
        WHERE role = 'resident'
        AND is_verified = 1
        ORDER BY created_at ASC
    ");

    $verified = $stmtVerified->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode([
        "success" => true,
        "pending_residents" => $pending,
        "residents" => $verified,
        "total_residents" => count($verified)
    ]);

    exit;
}


// POST: Approve a resident
if ($method === 'POST') {
    $data = json_decode(file_get_contents("php://input"), true);
    $residentId = filter_var($data['resident_id'] ?? null, FILTER_VALIDATE_INT);

    if (!$residentId || $residentId < 1) {
        fail("A valid resident ID is required.", 400);
    }

    $stmt = $pdo->prepare("
        UPDATE users
        SET is_verified = 1
        WHERE id = ? AND role = 'resident'
    ");
    $stmt->execute([$residentId]);

    echo json_encode([
        "success" => true,
        "message" => "Resident account has been verified and added to the directory."
    ]);
    exit;
}