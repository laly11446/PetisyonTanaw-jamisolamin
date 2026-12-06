<?php
header("Content-Type: application/json");
require_once __DIR__ . '/_db.php';
require_once __DIR__ . '/_rules.php';

$method = $_SERVER['REQUEST_METHOD'];
requireLogin();

if ($method === 'GET') {
    $stmt = $pdo->query("
        SELECT p.*, u.full_name AS creator, COUNT(s.id) AS total_signatures,
               (SELECT status FROM status_updates su
                WHERE su.petition_id = p.id
                ORDER BY su.created_at DESC LIMIT 1) AS latest_status,
               (SELECT message FROM status_updates su
                WHERE su.petition_id = p.id
                ORDER BY su.created_at DESC LIMIT 1) AS latest_message,
               (SELECT secretary_id FROM status_updates su
                WHERE su.petition_id = p.id
                ORDER BY su.created_at DESC LIMIT 1) AS latest_secretary_id
        FROM petitions p
        JOIN users u ON p.resident_id = u.id
        LEFT JOIN signatures s ON p.id = s.petition_id
        GROUP BY p.id
        ORDER BY p.created_at DESC
    ");
    echo json_encode(["success" => true, "petitions" => $stmt->fetchAll()]);
    exit;
}

if ($method === 'POST') {
    require_verified_resident(requireLogin());
    $data = body();
    $title = trim($data['title'] ?? '');
    $description = trim($data['description'] ?? '');
    $location = trim($data['location'] ?? '');
    $threshold = filter_var($data['signature_threshold'] ?? null, FILTER_VALIDATE_INT);

    if ($title === '' || $description === '' || $location === '' || !$threshold || $threshold < 1) {
        fail('Invalid petition details.', 400);
    }

    $stmt = $pdo->prepare("INSERT INTO petitions (resident_id, title, description, location, signature_threshold, status) VALUES (?, ?, ?, ?, ?, 'open')");
    $stmt->execute([getUserId(), $title, $description, $location, $threshold]);
    respond(["message" => "Petition created.", "id" => $pdo->lastInsertId()], 201);
}

if ($method === 'DELETE') {
    $id = (int)($_GET['id'] ?? 0);
    $p = get_petition($id);
    if ((int)$p['resident_id'] !== getUserId()) fail('Not allowed.', 403);
    if ($p['status'] !== 'open') fail('Already forwarded; cannot delete.', 409);
    $pdo->prepare('DELETE FROM petitions WHERE id = ?')->execute([$id]);
    respond(['message' => 'Deleted.']);
}
// Add this to petitions.php after the DELETE section
if ($method === 'PUT') {
    require_verified_resident(requireLogin());
    $data = body();
    $id = (int)($_GET['id'] ?? 0);
    $p = get_petition($id);
    
    if ((int)$p['resident_id'] !== getUserId()) 
        fail('Not allowed.', 403);
    if ($p['status'] !== 'open') 
        fail('Cannot edit forwarded petition.', 409);
    
    // Validate input data
    $title = trim($data['title'] ?? '');
    $description = trim($data['description'] ?? '');
    $location = trim($data['location'] ?? '');
    $threshold = filter_var($data['signature_threshold'] ?? null, FILTER_VALIDATE_INT);
    
    if ($title === '' || $description === '' || $location === '' || !$threshold || $threshold < 1) {
        fail('Invalid petition details.', 400);
    }
    
    // Update the petition
    $stmt = $pdo->prepare("UPDATE petitions SET 
        title = ?, 
        description = ?, 
        location = ?, 
        signature_threshold = ? 
        WHERE id = ?");
    $stmt->execute([$title, $description, $location, $threshold, $id]);
    
    respond(['message' => 'Petition updated.', 'id' => $id], 200);
}

if ($method === 'PUT') {
    require_verified_resident(requireLogin());
    $data = body();
    $id = (int)($_GET['id'] ?? 0);
    $p = get_petition($id);
    if ((int)$p['resident_id'] !== getUserId()) fail('Not allowed.', 403);
    if ($p['status'] !== 'open') fail('Cannot edit forwarded petition.', 409);
    $title = trim($data['title'] ?? '');
    $description = trim($data['description'] ?? '');
    $location = trim($data['location'] ?? '');
    $threshold = filter_var($data['signature_threshold'] ?? null, FILTER_VALIDATE_INT);
    if ($title === '' || $description === '' || $location === '' || !$threshold || $threshold < 1) {
        fail('Invalid petition details.', 400);
    }
    $stmt = $pdo->prepare("UPDATE petitions SET title = ?, description = ?, location = ?, signature_threshold = ? WHERE id = ?");
    $stmt->execute([$title, $description, $location, $threshold, $id]);
    respond(['message' => 'Petition updated.', 'id' => $id], 200);
}

if ($method === 'PUT') {
    require_verified_resident(requireLogin());
    $data = body();
    $id = (int)($_GET['id'] ?? 0);
    $p = get_petition($id);
    if ((int)$p['resident_id'] !== getUserId()) fail('Not allowed.', 403);
    if ($p['status'] !== 'open') fail('Cannot edit forwarded petition.', 409);
    // validate + UPDATE petitions SET ...
}