<?php
header("Content-Type: application/json");

require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';

requireLogin();
requireRole('secretary');

$method = $_SERVER['REQUEST_METHOD'];

// VIEW UNVERIFIED RESIDENTS
if ($method === 'GET') {

    $stmt = $pdo->query("
        SELECT id, full_name, username, email, created_at
        FROM users
        WHERE role = 'resident'
          AND is_verified = 0
        ORDER BY created_at ASC
    ");

    echo json_encode([
        "success" => true,
        "pending_residents" => $stmt->fetchAll()
    ]);
    exit;
}

// APPROVE A RESIDENT
if ($method === 'POST') {

    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Invalid JSON data."
        ]);
        exit;
    }

    $residentId = filter_var(
        $data['resident_id'] ?? null,
        FILTER_VALIDATE_INT
    );

    if (!$residentId || $residentId < 1) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "A valid resident ID is required."
        ]);
        exit;
    }

    $stmt = $pdo->prepare("
        UPDATE users
        SET is_verified = 1
        WHERE id = ?
          AND role = 'resident'
          AND is_verified = 0
    ");

    $stmt->execute([$residentId]);

    if ($stmt->rowCount() === 0) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "message" => "Resident not found or already verified."
        ]);
        exit;
    }

    echo json_encode([
        "success" => true,
        "message" => "Resident account approved successfully."
    ]);
    exit;
}

http_response_code(405);

echo json_encode([
    "success" => false,
    "message" => "Method not allowed. Use GET or POST."
]);
