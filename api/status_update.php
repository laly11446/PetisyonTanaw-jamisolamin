
<?php

header("Content-Type: application/json");

require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_auth.php';

requireLogin();

$method = $_SERVER['REQUEST_METHOD'];


/* =========================================
   GET — VIEW STATUS UPDATES
========================================= */

if ($method === 'GET') {

    $petitionId = filter_input(
        INPUT_GET,
        'petition_id',
        FILTER_VALIDATE_INT
    );

    if ($petitionId !== null && $petitionId !== false) {

        if ($petitionId < 1) {
            http_response_code(400);

            echo json_encode([
                "success" => false,
                "message" => "Invalid petition ID."
            ]);

            exit;
        }

        $stmt = $pdo->prepare("
            SELECT
                su.id,
                su.petition_id,
                su.secretary_id,
                u.full_name AS secretary_name,
                su.status,
                su.message,
                su.created_at
            FROM status_updates su
            JOIN users u ON su.secretary_id = u.id
            WHERE su.petition_id = ?
            ORDER BY su.created_at DESC
        ");

        $stmt->execute([$petitionId]);

    } else {

        $stmt = $pdo->query("
            SELECT
                su.id,
                su.petition_id,
                su.secretary_id,
                u.full_name AS secretary_name,
                su.status,
                su.message,
                su.created_at
            FROM status_updates su
            JOIN users u ON su.secretary_id = u.id
            ORDER BY su.created_at DESC
        ");
    }

    echo json_encode([
        "success" => true,
        "updates" => $stmt->fetchAll(PDO::FETCH_ASSOC)
    ]);

    exit;
}


/* =========================================
   POST — CREATE STATUS UPDATE
========================================= */

if ($method === 'POST') {

    requireRole('secretary');

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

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

    // Check if petition exists

    $stmt = $pdo->prepare("
        SELECT id
        FROM petitions
        WHERE id = ?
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

        // Update petition status

        $stmt = $pdo->prepare("
            UPDATE petitions
            SET status = ?
            WHERE id = ?
        ");

        $stmt->execute([
            $status,
            $petitionId
        ]);

        // Save status update history

        $stmt = $pdo->prepare("
            INSERT INTO status_updates (
                petition_id,
                secretary_id,
                status,
                message
            )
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


/* =========================================
   PUT — EDIT OWN STATUS UPDATE
========================================= */

if ($method === 'PUT') {

    requireRole('secretary');

    $id = filter_var(
        $_GET['id'] ?? null,
        FILTER_VALIDATE_INT
    );

    if (!$id || $id < 1) {

        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Missing status update ID."
        ]);

        exit;
    }

    $data = json_decode(
        file_get_contents("php://input"),
        true
    );

    if (!is_array($data)) {

        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Invalid JSON data."
        ]);

        exit;
    }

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
        !in_array($status, $allowedStatuses, true) ||
        $message === ''
    ) {

        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Valid status and message required."
        ]);

        exit;
    }

    // Find status update owner and petition

    $stmt = $pdo->prepare("
        SELECT secretary_id, petition_id
        FROM status_updates
        WHERE id = ?
    ");

    $stmt->execute([$id]);

    $update = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$update) {

        http_response_code(404);

        echo json_encode([
            "success" => false,
            "message" => "Status update not found."
        ]);

        exit;
    }

    if ((int)$update['secretary_id'] !== (int)getUserId()) {

        http_response_code(403);

        echo json_encode([
            "success" => false,
            "message" => "You can only update your own status updates."
        ]);

        exit;
    }

    try {

        $pdo->beginTransaction();

        // Update status history

        $stmt = $pdo->prepare("
            UPDATE status_updates
            SET status = ?, message = ?
            WHERE id = ?
        ");

        $stmt->execute([
            $status,
            $message,
            $id
        ]);

        // Update petition status

        $stmt = $pdo->prepare("
            UPDATE petitions
            SET status = ?
            WHERE id = ?
        ");

        $stmt->execute([
            $status,
            $update['petition_id']
        ]);

        $pdo->commit();

        echo json_encode([
            "success" => true,
            "message" => "Status update updated successfully."
        ]);

        exit;

    } catch (PDOException $e) {

        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }

        http_response_code(500);

        echo json_encode([
            "success" => false,
            "message" => "Unable to update status update."
        ]);

        exit;
    }
}


/* =========================================
   DELETE — DELETE OWN STATUS UPDATE
========================================= */

if ($method === 'DELETE') {

    requireRole('secretary');

    $id = filter_var(
        $_GET['id'] ?? null,
        FILTER_VALIDATE_INT
    );

    if (!$id || $id < 1) {

        http_response_code(400);

        echo json_encode([
            "success" => false,
            "message" => "Missing status update ID."
        ]);

        exit;
    }

    $stmt = $pdo->prepare("
        SELECT secretary_id
        FROM status_updates
        WHERE id = ?
    ");

    $stmt->execute([$id]);

    $update = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$update) {

        http_response_code(404);

        echo json_encode([
            "success" => false,
            "message" => "Status update not found."
        ]);

        exit;
    }

    if ((int)$update['secretary_id'] !== (int)getUserId()) {

        http_response_code(403);

        echo json_encode([
            "success" => false,
            "message" => "You can only delete your own status updates."
        ]);

        exit;
    }

    $stmt = $pdo->prepare("
        DELETE FROM status_updates
        WHERE id = ?
    ");

    $stmt->execute([$id]);

    echo json_encode([
        "success" => true,
        "message" => "Status update deleted successfully."
    ]);

    exit;
}


/* =========================================
   INVALID METHOD
========================================= */

http_response_code(405);

echo json_encode([
    "success" => false,
    "message" => "Method not allowed. Use GET, POST, PUT, DELETE."
]);

exit;

