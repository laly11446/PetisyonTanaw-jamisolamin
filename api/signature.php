<?php
// Endpoint: signatures. Uses helpers from _rules.php (which loads _auth.php and _db.php).
require_once '_rules.php';

$user = require_login();                       // Rule 1
$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {

    // GET signature.php?petition_id=1  -> count and whether I signed
    case 'GET':
        $petitionId = (int) ($_GET['petition_id'] ?? 0);
        $petition = get_petition($petitionId);
        $st = $pdo->prepare('SELECT COUNT(*) FROM signatures WHERE petition_id = ?');
        $st->execute([$petitionId]);
        $count = (int) $st->fetchColumn();
        $st = $pdo->prepare('SELECT 1 FROM signatures WHERE petition_id = ? AND resident_id = ?');
        $st->execute([$petitionId, $user['id']]);
        respond([
            'petition_id' => $petitionId,
            'signatures' => $count,
            'threshold' => (int) $petition['signature_threshold'],
            'status' => $petition['status'],
            'i_signed' => (bool) $st->fetch(),
        ]);

    // POST signature.php  body: {"petition_id": 1}
    case 'POST':
        $petitionId = (int) (body()['petition_id'] ?? 0);
        require_verified_resident($user);       // Rule 4
        $petition = get_petition($petitionId);  // 404 if missing
        require_open($petition);                // 409 if already forwarded/closed
        require_not_signed($petitionId, (int) $user['id']);   // Rule 5 -> 409

        try {
            $pdo->prepare('INSERT INTO signatures (petition_id, resident_id) VALUES (?, ?)')
                ->execute([$petitionId, $user['id']]);
        } catch (PDOException $e) {
            // UNIQUE key caught a double-click / race that slipped past the check above
            if ($e->getCode() === '23000')
                fail('You already signed this petition.', 409);
            throw $e;
        }

        $forwarded = forward_if_threshold_reached($petitionId);   // Rule 8
        respond(['message' => 'Signed.', 'forwarded' => $forwarded], 201);

    // DELETE signature.php?petition_id=1  -> remove MY signature
    case 'DELETE':
        $petitionId = (int) ($_GET['petition_id'] ?? 0);
        $petition = get_petition($petitionId);

        $st = $pdo->prepare('SELECT * FROM signatures WHERE petition_id = ? AND resident_id = ?');
        $st->execute([$petitionId, $user['id']]);
        $signature = $st->fetch();
        if (!$signature)
            fail('You have no signature on this petition.', 404);

        require_can_remove($signature, $petition, $user);          // Rules 6 and 7
        $pdo->prepare('DELETE FROM signatures WHERE id = ?')->execute([$signature['id']]);
        respond(['message' => 'Signature removed.']);

    default:
        fail('Method not allowed.', 405);
}