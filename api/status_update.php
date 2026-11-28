<?php
header("Content-Type: application/json");

require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';

requireLogin();

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {

    $petitionId = filter_input(
        INPUT_GET,
        'petition_id',
        FILTER_VALIDATE_INT
    );

    if ($petitionId !== null && $petitionId !== false) {
        $stmt = $pdo->prepare("
            SELECT su.id, su.petition_id, su.secretary_id,
                   u.full_name AS secretary_name,
                   su.status, su.message, su.created_at
            FROM status_updates su
            JOIN users u ON su.secretary_id = u.id
            WHERE su.petition_id = ?
            ORDER BY su.created_at DESC
        ");

        $stmt->execute([$petitionId]);

    } else {
        $stmt = $pdo->query("
            SELECT su.id, su.petition_id, su.secretary_id,
                   u.full_name AS secretary_name,
                   su.status, su.message, su.created_at
            FROM status_updates su
            JOIN users u ON su.secretary_id = u.id
            ORDER BY su.created_at DESC
        ");
    }

    echo json_encode([
        "success" => true,
        "updates" => $stmt->fetchAll()
    ]);
    exit;
}

if ($method === 'POST') {

    requireRole('secretary');

    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Invalid JSON data."
        ]);
        exit;
    }

    $petitionId = filter_var(
        $data['petition_id'] ?? null,
        FILTER_VALIDATE_INT
    );

    $status = $data['status'] ?? '';
    $message = trim($data['message'] ?? '');

    $allowedStatuses = [
        'forwarded',
        'under_review',
        'approved',
        'rejected',
        'completed'
    ];

    if (
        !$petitionId ||
        $petitionId < 1 ||
        !in_array($status, $allowedStatuses, true) ||
        $message === ''
    ) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Please provide a valid petition ID, status, and message."
        ]);
        exit;
    }

    $stmt = $pdo->prepare("
        SELECT id FROM petitions WHERE id = ?
    ");

    $stmt->execute([$petitionId]);

    if (!$stmt->fetch()) {
        http_response_code(404);
        echo json_encode([
            "success" => false,
            "message" => "Petition not found."
        ]);
        exit;
    }

    try {
        $pdo->beginTransaction();

        $stmt = $pdo->prepare("
            UPDATE petitions
            SET status = ?
            WHERE id = ?
        ");

        $stmt->execute([$status, $petitionId]);

        $stmt = $pdo->prepare("
            INSERT INTO status_updates
            (petition_id, secretary_id, status, message)
            VALUES (?, ?, ?, ?)
        ");

        $stmt->execute([
            $petitionId,
            getUserId(),
            $status,
            $message
        ]);

        $pdo->commit();

        http_response_code(201);

        echo json_encode([
            "success" => true,
            "message" => "Petition status updated successfully."
        ]);
        exit;

    } catch (PDOException $e) {

        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        http_response_code(500);

        echo json_encode([
            "success" => false,
            "message" => "Unable to save petition status update."
        ]);
        exit;
    }
}

http_response_code(405);

echo json_encode([
    "success" => false,
    "message" => "Method not allowed. Use GET or POST."
]);
