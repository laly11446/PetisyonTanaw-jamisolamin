<?php
header("Content-Type: application/json");

require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_rules.php';   // _rules.php loads _auth.php, which loads _db.php

$method = $_SERVER['REQUEST_METHOD'];

// All petition actions require login
requireLogin();

if ($method === 'GET') {

    $stmt = $pdo->query("
        SELECT
            p.id,
            p.resident_id,
            u.full_name AS creator,
            p.title,
            p.description,
            p.location,
            p.signature_threshold,
            p.status,
            p.created_at,
            COUNT(s.id) AS total_signatures
        FROM petitions p
        JOIN users u ON p.resident_id = u.id
        LEFT JOIN signatures s ON p.id = s.petition_id
        GROUP BY
            p.id, p.resident_id, u.full_name,
            p.title, p.description, p.location,
            p.signature_threshold, p.status, p.created_at
        ORDER BY p.created_at DESC
    ");

    echo json_encode([
        "success" => true,
        "petitions" => $stmt->fetchAll()
    ]);
    exit;
}

if ($method === 'POST') {

    // Rule 4: only VERIFIED residents can create petitions
    require_verified_resident(requireLogin());

    $data = json_decode(file_get_contents("php://input"), true);

    if (!is_array($data)) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Invalid JSON data."
        ]);
        exit;
    }

    $title = trim($data['title'] ?? '');
    $description = trim($data['description'] ?? '');
    $location = trim($data['location'] ?? '');
    $threshold = filter_var(
        $data['signature_threshold'] ?? null,
        FILTER_VALIDATE_INT
    );

    if (
        $title === '' ||
        $description === '' ||
        $location === '' ||
        $threshold === false ||
        $threshold === null ||
        $threshold < 1
    ) {
        http_response_code(400);
        echo json_encode([
            "success" => false,
            "message" => "Please provide valid petition details and a threshold greater than zero."
        ]);
        exit;
    }

    $stmt = $pdo->prepare("
        INSERT INTO petitions
        (resident_id, title, description, location,
         signature_threshold, status)
        VALUES (?, ?, ?, ?, ?, 'open')
    ");

    $stmt->execute([
        getUserId(),
        $title,
        $description,
        $location,
        $threshold
    ]);

    http_response_code(201);

    echo json_encode([
        "success" => true,
        "message" => "Petition created successfully.",
        "petition_id" => $pdo->lastInsertId()
    ]);
    exit;
}

http_response_code(405);

echo json_encode([
    "success" => false,
    "message" => "Method not allowed. Use GET or POST."
]);